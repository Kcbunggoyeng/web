/**
 * STREAMY — Real-Time Security Event Stream (SSE)
 * GET /api/security/stream
 *
 * Implements Server-Sent Events for live security monitoring.
 * Admin only. Streams new security_logs in near-real-time
 * by polling the database every 2 seconds.
 *
 * Client usage:
 *   const es = new EventSource('/api/security/stream');
 *   es.onmessage = (e) => { const data = JSON.parse(e.data); ... }
 */

import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

const POLL_INTERVAL_MS = 2000;
const HEARTBEAT_INTERVAL_MS = 15000;
const MAX_STREAM_DURATION_MS = 5 * 60 * 1000; // 5 min auto-close

export const dynamic = "force-dynamic";

export async function GET(request) {
  // Auth check
  const session = await auth();
  if (!session?.user?.email) {
    return new Response("Unauthorized", { status: 401 });
  }

  const [user] =
    await sql`SELECT role FROM users WHERE email = ${session.user.email} LIMIT 1`;
  if (!user || user.role !== "admin") {
    return new Response("Admin access required", { status: 403 });
  }

  const startedAt = Date.now();
  let lastLogId = 0;

  // Get the latest log ID to start from (don't replay history)
  const [latestLog] =
    await sql`SELECT id FROM security_logs ORDER BY id DESC LIMIT 1`;
  if (latestLog) lastLogId = latestLog.id;

  // Also get initial stats
  async function getStats() {
    const [stats] = await sql`
      SELECT
        COUNT(*) FILTER (WHERE severity IN ('warn','error','critical')) AS threats,
        COUNT(*) FILTER (WHERE event_type = 'PLAYBACK_TOKEN_ISSUED' AND created_at > NOW() - INTERVAL '1 hour') AS active_streams,
        COUNT(*) FILTER (WHERE event_type LIKE '%UNAUTHORIZED%' AND created_at > NOW() - INTERVAL '24 hours') AS failed_auth_today,
        COUNT(*) FILTER (WHERE event_type IN ('DEVTOOLS_DETECTED','SCREEN_RECORD_DETECTED') AND created_at > NOW() - INTERVAL '1 hour') AS capture_attempts,
        COUNT(*) FILTER (WHERE event_type = 'TOKEN_REPLAY_ATTACK' AND created_at > NOW() - INTERVAL '1 hour') AS replay_attacks,
        (SELECT COUNT(*) FROM transcode_jobs WHERE status = 'failed') AS queue_failures,
        (SELECT COUNT(*) FROM blocked_devices) AS blocked_devices
      FROM security_logs
    `;
    return stats;
  }

  const encoder = new TextEncoder();

  function encode(event, data) {
    return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  }

  const stream = new ReadableStream({
    async start(controller) {
      let pollTimer = null;
      let heartbeatTimer = null;
      let closed = false;

      function close() {
        if (closed) return;
        closed = true;
        clearTimeout(pollTimer);
        clearInterval(heartbeatTimer);
        try {
          controller.close();
        } catch {}
      }

      // Send initial stats snapshot
      try {
        const stats = await getStats();
        controller.enqueue(encode("stats", stats));
        controller.enqueue(
          encode("connected", { ts: new Date().toISOString() }),
        );
      } catch (e) {
        console.error("[SSE] initial stats error:", e.message);
      }

      // Heartbeat to keep connection alive
      heartbeatTimer = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"));
        } catch {
          close();
        }
      }, HEARTBEAT_INTERVAL_MS);

      // Poll for new logs
      async function poll() {
        if (closed) return;

        // Auto-close after max duration
        if (Date.now() - startedAt > MAX_STREAM_DURATION_MS) {
          controller.enqueue(encode("close", { reason: "max_duration" }));
          close();
          return;
        }

        try {
          const newLogs = await sql`
            SELECT sl.*, u.name AS user_name, m.title AS media_title
            FROM security_logs sl
            LEFT JOIN users u ON sl.user_id = u.id
            LEFT JOIN media m ON sl.media_id = m.id
            WHERE sl.id > ${lastLogId}
            ORDER BY sl.id ASC
            LIMIT 20
          `;

          if (newLogs.length > 0) {
            lastLogId = newLogs[newLogs.length - 1].id;
            for (const log of newLogs) {
              controller.enqueue(encode("log", log));
            }
            // Refresh stats when new logs arrive
            const stats = await getStats();
            controller.enqueue(encode("stats", stats));
          }
        } catch (e) {
          if (!closed) {
            controller.enqueue(encode("error", { message: e.message }));
          }
        }

        if (!closed) {
          pollTimer = setTimeout(poll, POLL_INTERVAL_MS);
        }
      }

      // Start polling
      pollTimer = setTimeout(poll, POLL_INTERVAL_MS);

      // Handle client disconnect
      request.signal?.addEventListener("abort", close);
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no", // disable nginx buffering
    },
  });
}
