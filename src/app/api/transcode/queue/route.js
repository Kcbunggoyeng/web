/**
 * STREAMY — Transcoding Queue API
 * POST /api/transcode/queue   — enqueue a media file for transcoding
 * GET  /api/transcode/queue   — admin: view queue status
 * PATCH /api/transcode/queue  — worker: claim + update job
 *
 * Architecture note:
 *   This uses a PostgreSQL-backed job queue designed to be API-compatible
 *   with BullMQ. To upgrade to Redis/BullMQ when you have a persistent
 *   server, swap out the DB calls here — the worker interface stays the same.
 *
 *   Worker process: node workers/transcode.worker.js
 *   (must run separately on your infrastructure, not inside Next.js)
 */

import sql from "@/app/api/utils/sql";
import { auth } from "@/lib/auth";
import { logSecurityEvent } from "@/app/api/utils/security-log";

// ── Enqueue a new transcode job ──────────────────────────────────
export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.email)
      return Response.json({ error: "Unauthorized" }, { status: 401 });

    const [user] =
      await sql`SELECT id, role FROM users WHERE email = ${session.user.email} LIMIT 1`;
    if (!user || (user.role !== "creator" && user.role !== "admin")) {
      return Response.json(
        { error: "Creator access required" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { mediaId, filePath, mediaType } = body;

    if (!mediaId)
      return Response.json({ error: "mediaId required" }, { status: 400 });

    // Verify ownership
    const [media] = await sql`
      SELECT id, title, type, uploaded_by, transcode_status FROM media
      WHERE id = ${mediaId}
        AND (uploaded_by = ${user.id} OR ${user.role} = 'admin')
      LIMIT 1
    `;
    if (!media)
      return Response.json(
        { error: "Media not found or access denied" },
        { status: 404 },
      );

    // Avoid duplicate queuing
    const [existing] = await sql`
      SELECT id FROM transcode_jobs
      WHERE media_id = ${mediaId} AND status IN ('queued', 'processing')
      LIMIT 1
    `;
    if (existing)
      return Response.json(
        { error: "Already queued", jobId: existing.id },
        { status: 409 },
      );

    const [job] = await sql`
      INSERT INTO transcode_jobs (media_id, status, job_payload)
      VALUES (
        ${mediaId},
        'queued',
        ${JSON.stringify({ mediaId, filePath: filePath || null, mediaType: mediaType || media.type })}
      )
      RETURNING id, status, queued_at
    `;

    // Update media transcode_status
    await sql`UPDATE media SET transcode_status = 'queued' WHERE id = ${mediaId}`;

    await logSecurityEvent(
      "TRANSCODE_JOB_QUEUED",
      user.id,
      mediaId,
      "api",
      "system",
      { jobId: job.id },
      "info",
    );

    return Response.json({ job });
  } catch (err) {
    console.error("POST /api/transcode/queue:", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// ── Admin: view queue ───────────────────────────────────────────
export async function GET(request) {
  try {
    const session = await auth();
    if (!session?.user?.email)
      return Response.json({ error: "Unauthorized" }, { status: 401 });

    const [user] =
      await sql`SELECT role FROM users WHERE email = ${session.user.email} LIMIT 1`;
    if (!user || user.role !== "admin")
      return Response.json({ error: "Admin only" }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || null;

    let whereClause = "WHERE 1=1";
    const params = [];
    if (status) {
      params.push(status);
      whereClause += ` AND j.status = $${params.length}`;
    }

    params.push(50);
    const jobs = await sql(
      `SELECT j.*, m.title AS media_title, m.type AS media_type, u.name AS uploader_name
       FROM transcode_jobs j
       LEFT JOIN media m ON j.media_id = m.id
       LEFT JOIN users u ON m.uploaded_by = u.id
       ${whereClause}
       ORDER BY j.queued_at DESC
       LIMIT $${params.length}`,
      params,
    );

    const [stats] = await sql`
      SELECT
        COUNT(*) FILTER (WHERE status = 'queued') AS queued,
        COUNT(*) FILTER (WHERE status = 'processing') AS processing,
        COUNT(*) FILTER (WHERE status = 'completed') AS completed,
        COUNT(*) FILTER (WHERE status = 'failed') AS failed,
        COUNT(*) FILTER (WHERE status = 'dead') AS dead
      FROM transcode_jobs
    `;

    return Response.json({ jobs, stats });
  } catch (err) {
    console.error("GET /api/transcode/queue:", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// ── Worker: claim / update job ───────────────────────────────────
export async function PATCH(request) {
  try {
    // Worker uses a shared secret for auth (not user session)
    const workerSecret = request.headers.get("x-worker-secret");
    if (!workerSecret || workerSecret !== process.env.WORKER_SECRET) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { action, jobId, workerId, result, error } = body;

    if (action === "claim") {
      // Atomically claim one queued job
      const [job] = await sql`
        UPDATE transcode_jobs
        SET status = 'processing', started_at = NOW(), worker_id = ${workerId}, attempts = attempts + 1
        WHERE id = (
          SELECT id FROM transcode_jobs
          WHERE status = 'queued' AND attempts < max_attempts
          ORDER BY queued_at ASC
          FOR UPDATE SKIP LOCKED
          LIMIT 1
        )
        RETURNING *
      `;
      if (!job) return Response.json({ job: null });
      await sql`UPDATE media SET transcode_status = 'processing' WHERE id = ${job.media_id}`;
      return Response.json({ job });
    }

    if (action === "complete") {
      const { hlsManifestPath, thumbnailUrl, duration } = result || {};
      await sql`
        UPDATE transcode_jobs SET status = 'completed', completed_at = NOW(), error_message = NULL
        WHERE id = ${jobId}
      `;
      await sql`
        UPDATE media SET
          transcode_status = 'completed',
          hls_manifest_path = ${hlsManifestPath || null},
          thumbnail_url = COALESCE(${thumbnailUrl || null}, thumbnail_url),
          duration = COALESCE(${duration || null}, duration),
          transcoded_at = NOW(),
          status = 'approved'
        WHERE id = (SELECT media_id FROM transcode_jobs WHERE id = ${jobId})
      `;
      return Response.json({ success: true });
    }

    if (action === "fail") {
      const [job] =
        await sql`SELECT * FROM transcode_jobs WHERE id = ${jobId} LIMIT 1`;
      const newStatus =
        job?.attempts >= job?.max_attempts - 1 ? "dead" : "queued";
      await sql`
        UPDATE transcode_jobs SET status = ${newStatus}, error_message = ${error || "Unknown error"}
        WHERE id = ${jobId}
      `;
      await sql`
        UPDATE media SET transcode_status = ${newStatus === "dead" ? "failed" : "queued"}
        WHERE id = (SELECT media_id FROM transcode_jobs WHERE id = ${jobId})
      `;
      return Response.json({ success: true, status: newStatus });
    }

    if (action === "retry") {
      // Admin-initiated retry
      await sql`
        UPDATE transcode_jobs SET status = 'queued', error_message = NULL, attempts = 0
        WHERE id = ${jobId}
      `;
      await sql`
        UPDATE media SET transcode_status = 'queued'
        WHERE id = (SELECT media_id FROM transcode_jobs WHERE id = ${jobId})
      `;
      return Response.json({ success: true });
    }

    return Response.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    console.error("PATCH /api/transcode/queue:", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
