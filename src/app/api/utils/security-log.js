/**
 * STREAMY — Security Audit Logging Utility
 *
 * All security events are persisted to security_logs table.
 * Designed to never throw — logging failures should not block playback.
 *
 * severity levels: 'info' | 'warn' | 'error' | 'critical'
 */

import sql from "./sql";

/**
 * Log a security event asynchronously (fire-and-forget safe).
 * @param {string} eventType
 * @param {number|null} userId
 * @param {number|null} mediaId
 * @param {string} ip
 * @param {string} userAgent
 * @param {object} metadata
 * @param {string} severity
 */
export async function logSecurityEvent(
  eventType,
  userId = null,
  mediaId = null,
  ip = "unknown",
  userAgent = "unknown",
  metadata = {},
  severity = "info",
) {
  try {
    await sql`
      INSERT INTO security_logs
        (event_type, user_id, media_id, ip_address, user_agent, metadata, severity)
      VALUES (
        ${eventType},
        ${userId},
        ${mediaId},
        ${ip.slice(0, 64)},
        ${userAgent.slice(0, 512)},
        ${JSON.stringify(metadata)},
        ${severity}
      )
    `;
  } catch (err) {
    // Never throw from logging — only console.error
    console.error(
      "[SecurityLog] Failed to write audit event:",
      eventType,
      err.message,
    );
  }
}

/**
 * Determine severity based on event type.
 */
export function classifySeverity(eventType) {
  const critical = [
    "BRUTE_FORCE_DETECTED",
    "TOKEN_REPLAY_ATTACK",
    "IP_MISMATCH_ATTACK",
  ];
  const warn = [
    "RATE_LIMIT_EXCEEDED",
    "UNAUTHORIZED_PLAYBACK_ATTEMPT",
    "UNAUTHORIZED_MEDIA_ACCESS",
    "TOKEN_EXPIRED_USE",
    "INVALID_SIGNATURE",
  ];
  const error = ["PLAYBACK_GATE_ERROR", "PROXY_STREAM_ERROR"];
  if (critical.includes(eventType)) return "critical";
  if (warn.includes(eventType)) return "warn";
  if (error.includes(eventType)) return "error";
  return "info";
}
