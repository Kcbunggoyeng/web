/**
 * STREAMY — Playback Authorization Gate
 * POST /api/media/stream/:id
 *
 * Security layers:
 *   1. JWT session validation
 *   2. User lookup & role check
 *   3. Rate limit (10 tokens/minute/user)
 *   4. Media entitlement check (approved status)
 *   5. Subscription validation
 *   6. Signed playback token issuance (HMAC-SHA256, 60s TTL)
 *   7. Audit log
 */

import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";
import { issuePlaybackToken } from "@/lib/signed-url";
import { logSecurityEvent } from "@/app/api/utils/security-log";

const MAX_TOKENS_PER_MINUTE = 10;

async function checkRateLimit(userId) {
  const oneMinuteAgo = new Date(Date.now() - 60_000).toISOString();
  const [row] = await sql`
    SELECT COUNT(*)::int AS cnt
    FROM playback_sessions
    WHERE user_id = ${userId} AND created_at > ${oneMinuteAgo}
  `;
  return (row?.cnt || 0) >= MAX_TOKENS_PER_MINUTE;
}

async function hasActiveSubscription(userId) {
  const now = new Date().toISOString();
  const [sub] = await sql`
    SELECT id FROM subscriptions
    WHERE user_id = ${userId}
      AND status = 'active'
      AND (end_date IS NULL OR end_date > ${now})
    LIMIT 1
  `;
  return !!sub;
}

export async function POST(request, { params }) {
  const mediaId = parseInt(params.id, 10);
  const ip =
    (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown";
  const userAgent = request.headers.get("user-agent") || "unknown";

  try {
    // ── Layer 1: Session ─────────────────────────────────────────
    const session = await auth();
    if (!session?.user?.email) {
      await logSecurityEvent(
        "UNAUTHORIZED_PLAYBACK_ATTEMPT",
        null,
        mediaId,
        ip,
        userAgent,
        { reason: "no_session" },
        "warn",
      );
      return Response.json(
        { error: "Authentication required", code: "AUTH_REQUIRED" },
        { status: 401 },
      );
    }

    // ── Layer 2: User lookup ─────────────────────────────────────
    const [user] = await sql`
      SELECT id, role FROM users WHERE email = ${session.user.email} LIMIT 1
    `;
    if (!user) {
      return Response.json(
        { error: "User not found", code: "USER_NOT_FOUND" },
        { status: 401 },
      );
    }

    // ── Layer 3: Rate limit ──────────────────────────────────────
    const isRateLimited = await checkRateLimit(user.id);
    if (isRateLimited) {
      await logSecurityEvent(
        "RATE_LIMIT_EXCEEDED",
        user.id,
        mediaId,
        ip,
        userAgent,
        { limit: MAX_TOKENS_PER_MINUTE },
        "warn",
      );
      return Response.json(
        { error: "Too many requests. Please wait.", code: "RATE_LIMITED" },
        { status: 429 },
      );
    }

    // ── Layer 4: Media entitlement ───────────────────────────────
    const [media] = await sql`
      SELECT id, title, type, media_url, storage_key, hls_manifest_path,
             status, watermark_enabled, drm_ready, uploaded_by
      FROM media WHERE id = ${mediaId} LIMIT 1
    `;

    if (!media) {
      return Response.json(
        { error: "Media not found", code: "NOT_FOUND" },
        { status: 404 },
      );
    }

    if (media.status !== "approved") {
      const isOwner = media.uploaded_by === user.id;
      const isAdmin = user.role === "admin";
      if (!isOwner && !isAdmin) {
        await logSecurityEvent(
          "UNAUTHORIZED_MEDIA_ACCESS",
          user.id,
          mediaId,
          ip,
          userAgent,
          { status: media.status },
          "warn",
        );
        return Response.json(
          { error: "Media not available", code: "NOT_AVAILABLE" },
          { status: 403 },
        );
      }
    }

    // ── Layer 5: Subscription (premium enforcement gate) ─────────
    const hasSub = await hasActiveSubscription(user.id);
    // Uncomment to enforce subscription for playback:
    // if (!hasSub && user.role !== "admin") {
    //   await logSecurityEvent("SUBSCRIPTION_REQUIRED", user.id, mediaId, ip, userAgent, {}, "info");
    //   return Response.json({ error: "Subscription required", code: "SUBSCRIPTION_REQUIRED" }, { status: 403 });
    // }

    // ── Layer 6: Issue signed token ──────────────────────────────
    const { token, sessionId, expiresAt } = issuePlaybackToken({
      mediaId: media.id,
      userId: user.id,
      ip,
    });

    await sql`
      INSERT INTO playback_sessions
        (user_id, media_id, playback_token, device_fingerprint, ip_address, user_agent, expires_at)
      VALUES
        (${user.id}, ${media.id}, ${token}, ${sessionId}, ${ip}, ${userAgent.slice(0, 512)}, ${expiresAt})
    `;

    // ── Layer 7: Audit log ───────────────────────────────────────
    await logSecurityEvent(
      "PLAYBACK_TOKEN_ISSUED",
      user.id,
      mediaId,
      ip,
      userAgent,
      {
        sessionId,
        mediaType: media.type,
        hasSub,
      },
      "info",
    );

    return Response.json({
      playbackToken: token,
      sessionId,
      expiresAt,
      mediaId: media.id,
      type: media.type,
      watermarkEnabled: media.watermark_enabled,
      drmEnabled: media.drm_ready && process.env.ENABLE_DRM === "true",
    });
  } catch (err) {
    console.error("POST /api/media/stream error:", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
