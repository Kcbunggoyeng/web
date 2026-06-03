import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";
import { logSecurityEvent } from "@/app/api/utils/security-log";

// Allowed media types for upload validation
const ALLOWED_TYPES = {
  music: ["audio/mpeg", "audio/wav", "audio/ogg", "audio/aac", "audio/flac"],
  video: [
    "video/mp4",
    "video/mov",
    "video/quicktime",
    "video/webm",
    "video/avi",
  ],
};

async function hasActiveCreatorSub(userId) {
  const now = new Date().toISOString();
  const [sub] = await sql`
    SELECT id FROM subscriptions
    WHERE user_id = ${userId}
      AND role_type = 'creator'
      AND status = 'active'
      AND (end_date IS NULL OR end_date > ${now})
    LIMIT 1
  `;
  return !!sub;
}

export async function POST(request) {
  const ip =
    (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown";
  const userAgent = request.headers.get("user-agent") || "unknown";

  try {
    const session = await auth();
    if (!session || !session.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userRows =
      await sql`SELECT id, role FROM users WHERE email = ${session.user.email} LIMIT 1`;
    if (
      !userRows.length ||
      (userRows[0].role !== "creator" && userRows[0].role !== "admin")
    ) {
      return Response.json(
        { error: "Forbidden: Creator access required" },
        { status: 403 },
      );
    }
    const userId = userRows[0].id;

    const hasSub = await hasActiveCreatorSub(userId);
    if (!hasSub) {
      return Response.json(
        {
          error:
            "An active Creator subscription is required to upload content.",
          code: "SUBSCRIPTION_REQUIRED",
        },
        { status: 403 },
      );
    }

    const body = await request.json();
    const {
      title,
      description,
      type,
      media_url,
      thumbnail_url,
      category,
      duration,
    } = body;

    if (!title || !type || !media_url) {
      return Response.json(
        { error: "Missing required fields: title, type, media_url" },
        { status: 400 },
      );
    }

    if (!["music", "video"].includes(type)) {
      return Response.json(
        { error: "Invalid type. Must be 'music' or 'video'." },
        { status: 400 },
      );
    }

    // Note: mode column was dropped — removed from INSERT
    const [media] = await sql`
      INSERT INTO media
        (title, description, type, media_url, thumbnail_url, uploaded_by, status, category,
         duration, watermark_enabled, drm_ready, transcode_status)
      VALUES
        (${title}, ${description || ""}, ${type}, ${media_url}, ${thumbnail_url || ""},
         ${userId}, 'pending', ${category || ""}, ${duration || null},
         TRUE, FALSE, 'legacy')
      RETURNING id, title, status, type, created_at
    `;

    await logSecurityEvent(
      "MEDIA_UPLOADED",
      userId,
      media.id,
      ip,
      userAgent,
      { type, title },
      "info",
    );

    return Response.json({ media });
  } catch (err) {
    console.error("POST /api/creator/upload error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userRows =
      await sql`SELECT id FROM users WHERE email = ${session.user.email} LIMIT 1`;
    if (!userRows.length) {
      return Response.json({ error: "User not found" }, { status: 404 });
    }
    const userId = userRows[0].id;

    // Note: media_url included here because this is the creator's own content management view
    // (authenticated, not public). Used for admin/creator preview only.
    const media = await sql`
      SELECT id, title, description, type, thumbnail_url, duration, category,
             status, watermark_enabled, drm_ready, transcode_status, created_at, media_url
      FROM media
      WHERE uploaded_by = ${userId}
      ORDER BY created_at DESC
    `;

    return Response.json({ media });
  } catch (err) {
    console.error("GET /api/creator/upload error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}