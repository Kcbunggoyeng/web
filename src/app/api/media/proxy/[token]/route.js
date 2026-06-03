/**
 * STREAMY — Secure Media Proxy
 * GET /api/media/proxy/:token
 *
 * Security decision: This is the ONLY way media bytes reach the client.
 * Raw storage URLs are never exposed to the browser.
 *
 * Flow:
 *   1. Verify HMAC-signed playback token (signature + TTL)
 *   2. Check one-time-use (mark used in DB)
 *   3. Look up media URL (from DB, not from client)
 *   4. Fetch from storage and stream to client with security headers
 *   5. Log access
 *
 * Security headers applied:
 *   - Cache-Control: no-store (prevent caching of protected content)
 *   - Content-Disposition: inline (prevent browser download dialog)
 *   - X-Content-Type-Options: nosniff
 *   - X-Frame-Options: DENY (prevent embedding in iframes)
 */

import sql from "@/app/api/utils/sql";
import { verifyPlaybackToken } from "@/lib/signed-url";
import { logSecurityEvent } from "@/app/api/utils/security-log";
import { generatePresignedGetUrl } from "@/lib/storage";

export async function GET(request, { params }) {
  const token = decodeURIComponent(params.token);
  const ip =
    (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
    "unknown";
  const userAgent = request.headers.get("user-agent") || "unknown";

  // ── Step 1: Verify signature + TTL ──────────────────────────────
  const verification = verifyPlaybackToken(token);
  if (!verification.valid) {
    await logSecurityEvent(
      "INVALID_PLAYBACK_TOKEN",
      null,
      null,
      ip,
      userAgent,
      {
        reason: verification.reason,
        tokenSnippet: token.slice(0, 20),
      },
      "warn",
    );
    return Response.json(
      { error: "Invalid or expired token", code: verification.reason },
      { status: 403 },
    );
  }

  const { mediaId, userId, sessionId } = verification;

  // ── Step 2: One-time-use check ───────────────────────────────────
  const [session] = await sql`
    SELECT id, revoked, used_at FROM playback_sessions
    WHERE playback_token = ${token} LIMIT 1
  `;

  if (!session) {
    await logSecurityEvent(
      "TOKEN_NOT_FOUND",
      userId,
      mediaId,
      ip,
      userAgent,
      { sessionId },
      "warn",
    );
    return Response.json(
      { error: "Token not registered", code: "TOKEN_NOT_FOUND" },
      { status: 403 },
    );
  }

  if (session.revoked) {
    await logSecurityEvent(
      "REVOKED_TOKEN_USE",
      userId,
      mediaId,
      ip,
      userAgent,
      { sessionId },
      "warn",
    );
    return Response.json(
      { error: "Token has been revoked", code: "TOKEN_REVOKED" },
      { status: 403 },
    );
  }

  if (session.used_at) {
    // Token replay attack — this is a security event
    await logSecurityEvent(
      "TOKEN_REPLAY_ATTACK",
      userId,
      mediaId,
      ip,
      userAgent,
      {
        sessionId,
        originalUse: session.used_at,
      },
      "warn",
    );
    // Revoke the token to prevent further abuse
    await sql`UPDATE playback_sessions SET revoked = true WHERE id = ${session.id}`;
    return Response.json(
      { error: "Token already used", code: "TOKEN_REPLAYED" },
      { status: 403 },
    );
  }

  // ── Step 3: Look up media from DB ────────────────────────────────
  const [media] = await sql`
    SELECT id, media_url, storage_key, type, title FROM media
    WHERE id = ${mediaId} LIMIT 1
  `;

  if (!media) {
    return Response.json({ error: "Media not found" }, { status: 404 });
  }

  // ── Step 4: Mark token as used ───────────────────────────────────
  await sql`
    UPDATE playback_sessions SET used_at = NOW() WHERE id = ${session.id}
  `;

  // ── Step 5: Resolve media source URL ────────────────────────────
  let sourceUrl = media.media_url;

  // If private storage configured, get a fresh signed URL from S3/R2
  if (media.storage_key) {
    const signedStorageUrl = await generatePresignedGetUrl(
      media.storage_key,
      30,
    );
    if (signedStorageUrl) sourceUrl = signedStorageUrl;
  }

  // ── Step 6: Proxy the stream ─────────────────────────────────────
  try {
    const rangeHeader = request.headers.get("range");
    const fetchHeaders = {
      ...(rangeHeader ? { Range: rangeHeader } : {}),
      "User-Agent": "Streamy-Proxy/1.0",
    };

    const upstream = await fetch(sourceUrl, { headers: fetchHeaders });
    if (!upstream.ok && upstream.status !== 206) {
      throw new Error(`Upstream fetch failed: ${upstream.status}`);
    }

    const contentType =
      upstream.headers.get("content-type") ||
      (media.type === "music" ? "audio/mpeg" : "video/mp4");

    await logSecurityEvent(
      "MEDIA_PROXIED",
      userId,
      mediaId,
      ip,
      userAgent,
      { sessionId, mediaType: media.type },
      "info",
    );

    // Stream response with security headers
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": contentType,
        "Content-Length": upstream.headers.get("content-length") || "",
        "Content-Range": upstream.headers.get("content-range") || "",
        "Accept-Ranges": "bytes",
        // Security headers
        "Cache-Control":
          "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "X-Frame-Options": "DENY",
        "Referrer-Policy": "no-referrer",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch (err) {
    console.error("[MediaProxy] Stream error:", err.message);
    await logSecurityEvent(
      "PROXY_STREAM_ERROR",
      userId,
      mediaId,
      ip,
      userAgent,
      { error: err.message },
      "error",
    );
    return Response.json({ error: "Stream failed" }, { status: 502 });
  }
}
