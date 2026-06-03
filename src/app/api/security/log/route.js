/**
 * STREAMY — Security Event Log API
 * GET  /api/security/log — admin audit logs
 * POST /api/security/log — client-reported events (screen recording, devtools, etc.)
 */

import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export { logSecurityEvent } from "@/app/api/utils/security-log";

// ── POST: Client-reported security events ─────────────────────────
export async function POST(request) {
  try {
    const session = await auth();
    const ip =
      (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() ||
      "unknown";
    const ua = (request.headers.get("user-agent") || "unknown").slice(0, 512);
    let userId = null;
    if (session?.user?.email) {
      const [u] =
        await sql`SELECT id FROM users WHERE email = ${session.user.email} LIMIT 1`;
      if (u) userId = u.id;
    }
    const body = await request.json();
    const { eventType, metadata = {} } = body;
    const ALLOWED = [
      "SCREEN_RECORD_DETECTED",
      "DEVTOOLS_DETECTED",
      "DEBUGGER_DETECTED",
      "SUSPICIOUS_VISIBILITY",
      "FOCUS_ABUSE",
      "RAPID_SEEK_ABUSE",
      "CAPTURE_SHORTCUT_BLOCKED",
      "CONTEXT_MENU_BLOCKED",
      "SESSION_ANOMALY",
    ];
    if (!ALLOWED.includes(eventType))
      return Response.json({ error: "Not allowed" }, { status: 400 });
    const severity = [
      "SCREEN_RECORD_DETECTED",
      "DEBUGGER_DETECTED",
      "DEVTOOLS_DETECTED",
    ].includes(eventType)
      ? "warn"
      : "info";
    await sql`
      INSERT INTO security_logs (event_type, user_id, ip_address, user_agent, metadata, severity)
      VALUES (${eventType}, ${userId}, ${ip.slice(0, 64)}, ${ua}, ${JSON.stringify(metadata)}, ${severity})
    `;
    return Response.json({ logged: true });
  } catch (err) {
    console.error("POST /api/security/log:", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function GET(request) {
  try {
    const session = await auth();
    if (!session?.user?.email)
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    const [user] =
      await sql`SELECT role FROM users WHERE email = ${session.user.email} LIMIT 1`;
    if (!user || user.role !== "admin")
      return Response.json({ error: "Admin access required" }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const severity = searchParams.get("severity");
    const eventType = searchParams.get("type");
    const limit = Math.min(parseInt(searchParams.get("limit") || "100"), 500);
    const offset = parseInt(searchParams.get("offset") || "0");
    const params = [];
    let where = "WHERE 1=1";
    if (severity) {
      params.push(severity);
      where += ` AND sl.severity = $${params.length}`;
    }
    if (eventType) {
      params.push(eventType);
      where += ` AND sl.event_type = $${params.length}`;
    }
    params.push(limit);
    params.push(offset);

    const logs = await sql(
      `SELECT sl.*, u.name as user_name, u.email as user_email, m.title as media_title
       FROM security_logs sl
       LEFT JOIN users u ON sl.user_id = u.id
       LEFT JOIN media m ON sl.media_id = m.id
       ${where}
       ORDER BY sl.created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params,
    );

    const [stats] = await sql`
      SELECT
        COUNT(*) FILTER (WHERE severity IN ('warn','error','critical')) AS threats,
        COUNT(*) FILTER (WHERE severity = 'warn') AS warnings,
        COUNT(*) FILTER (WHERE severity IN ('error','critical')) AS errors,
        COUNT(*) FILTER (WHERE event_type = 'PLAYBACK_TOKEN_ISSUED') AS playbacks,
        COUNT(*) FILTER (WHERE event_type = 'RATE_LIMIT_EXCEEDED') AS rate_limits,
        COUNT(*) FILTER (WHERE event_type = 'TOKEN_REPLAY_ATTACK') AS replay_attacks,
        COUNT(*) FILTER (WHERE event_type IN ('DEVTOOLS_DETECTED','SCREEN_RECORD_DETECTED')) AS capture_attempts,
        COUNT(*) FILTER (WHERE created_at > NOW() - INTERVAL '1 hour') AS last_hour,
        (SELECT COUNT(*) FROM blocked_devices) AS blocked_devices
      FROM security_logs
    `;

    return Response.json({ logs, stats, total: logs.length });
  } catch (err) {
    console.error("GET /api/security/log error:", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
