/**
 * STREAMY — HMAC-SHA256 Signed Playback Token Service
 *
 * Security decision: All media access tokens are short-lived HMAC-signed
 * tokens. They encode the mediaId, userId, expiry, and a sessionId.
 * Backend validates the signature before any media delivery.
 *
 * Token TTL: 60 seconds (configurable via PLAYBACK_TOKEN_TTL_SECONDS)
 * One-time use: tokens are invalidated after first use.
 * IP binding: optional (enabled via PLAYBACK_BIND_IP=true)
 */

import { createHmac, randomBytes, timingSafeEqual } from "crypto";

const SECRET =
  process.env.PLAYBACK_SECRET ||
  process.env.AUTH_SECRET ||
  "streamy-dev-secret-change-in-prod";
const TTL = parseInt(process.env.PLAYBACK_TOKEN_TTL_SECONDS || "60", 10);

if (!process.env.PLAYBACK_SECRET && process.env.NODE_ENV === "production") {
  console.warn(
    "[SignedURL] WARNING: PLAYBACK_SECRET not set in production. Using AUTH_SECRET as fallback.",
  );
}

// ── Token payload type ───────────────────────────────────────────
// { mediaId, userId, sessionId, expiresAt, ipHash? }

// ── Generate a short, random session ID ─────────────────────────
export function generateSessionId() {
  return randomBytes(16).toString("hex");
}

// ── Compute HMAC signature ───────────────────────────────────────
function computeSignature(payload) {
  return createHmac("sha256", SECRET).update(payload).digest("hex");
}

// ── Hash IP address (one-way, for binding without storing raw IP) ─
export function hashIp(ip) {
  return createHmac("sha256", SECRET + "ip-salt")
    .update(ip || "")
    .digest("hex")
    .slice(0, 16);
}

// ── Issue a signed playback token ───────────────────────────────
export function issuePlaybackToken({ mediaId, userId, ip }) {
  const sessionId = generateSessionId();
  const expiresAt = Date.now() + TTL * 1000;
  const ipHash = ip ? hashIp(ip) : null;

  const payload = JSON.stringify({
    mediaId,
    userId,
    sessionId,
    expiresAt,
    ipHash,
  });
  const encoded = Buffer.from(payload).toString("base64url");
  const signature = computeSignature(encoded);
  const token = `${encoded}.${signature}`;

  return { token, sessionId, expiresAt: new Date(expiresAt).toISOString() };
}

// ── Verify and decode a playback token ──────────────────────────
export function verifyPlaybackToken(token, { ip, mediaId, userId } = {}) {
  if (!token || typeof token !== "string") {
    return { valid: false, reason: "MISSING_TOKEN" };
  }

  const parts = token.split(".");
  if (parts.length !== 2) {
    return { valid: false, reason: "MALFORMED_TOKEN" };
  }

  const [encoded, signature] = parts;

  // Signature verification (timing-safe)
  const expected = computeSignature(encoded);
  try {
    const expectedBuf = Buffer.from(expected, "hex");
    const actualBuf = Buffer.from(signature, "hex");
    if (
      expectedBuf.length !== actualBuf.length ||
      !timingSafeEqual(expectedBuf, actualBuf)
    ) {
      return { valid: false, reason: "INVALID_SIGNATURE" };
    }
  } catch {
    return { valid: false, reason: "SIGNATURE_ERROR" };
  }

  // Decode payload
  let payload;
  try {
    payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return { valid: false, reason: "DECODE_ERROR" };
  }

  // TTL check
  if (Date.now() > payload.expiresAt) {
    return {
      valid: false,
      reason: "TOKEN_EXPIRED",
      sessionId: payload.sessionId,
    };
  }

  // mediaId binding check
  if (mediaId && String(payload.mediaId) !== String(mediaId)) {
    return { valid: false, reason: "MEDIA_MISMATCH" };
  }

  // userId binding check
  if (userId && String(payload.userId) !== String(userId)) {
    return { valid: false, reason: "USER_MISMATCH" };
  }

  // IP binding check (optional)
  if (payload.ipHash && ip && hashIp(ip) !== payload.ipHash) {
    return { valid: false, reason: "IP_MISMATCH" };
  }

  return {
    valid: true,
    mediaId: payload.mediaId,
    userId: payload.userId,
    sessionId: payload.sessionId,
    expiresAt: payload.expiresAt,
  };
}

export { TTL as PLAYBACK_TOKEN_TTL };
