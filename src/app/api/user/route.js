import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

async function fetchUserWithSub(userId) {
  const now = new Date().toISOString();
  const [activeSub] = await sql`
    SELECT plan_name, billing_cycle, status, end_date
    FROM subscriptions
    WHERE user_id = ${userId}
      AND status = 'active'
      AND (end_date IS NULL OR end_date > ${now})
    ORDER BY created_at DESC
    LIMIT 1
  `;
  return activeSub || null;
}

export async function GET(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    if (searchParams.get("all") === "true") {
      const adminCheck =
        await sql`SELECT role FROM users WHERE email = ${session.user.email} LIMIT 1`;
      if (adminCheck[0]?.role !== "admin") {
        return Response.json({ error: "Forbidden" }, { status: 403 });
      }
      const users = await sql`
        SELECT u.id, u.name, u.email, u.role, u.created_at
        FROM users u
        ORDER BY u.created_at DESC
      `;
      return Response.json({ users });
    }

    let rows = await sql`
      SELECT id, name, email, role, avatar_url as image, created_at
      FROM users
      WHERE email = ${session.user.email}
      LIMIT 1
    `;

    if (rows.length === 0) {
      const syncRows = await sql`
        INSERT INTO users (name, email, role)
        VALUES (${session.user.name}, ${session.user.email}, 'listener')
        RETURNING id, name, email, role, avatar_url as image, created_at
      `;
      await sql`INSERT INTO tokens (user_id, balance) VALUES (${syncRows[0].id}, 0) ON CONFLICT DO NOTHING`;
      rows = syncRows;
    }

    const user = rows[0];

    // Fetch active subscription
    const activeSub = await fetchUserWithSub(user.id);

    return Response.json({
      user: {
        ...user,
        subscription_status: activeSub ? "active" : "none",
        plan_name: activeSub?.plan_name || null,
      },
    });
  } catch (err) {
    console.error("GET /api/user error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.id) {
      // Note: session.user.id in auth() refers to auth_users.id.
      // For simplicity, we use email as the primary key for syncing.
    }

    const body = await request.json();
    const { role } = body;

    const result = await sql`
      UPDATE users SET role = ${role} WHERE email = ${session.user.email}
      RETURNING id, name, email, role
    `;

    return Response.json({ user: result[0] });
  } catch (err) {
    console.error("PUT /api/user error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
