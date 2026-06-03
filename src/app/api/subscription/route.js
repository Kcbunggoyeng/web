import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

// Plan definitions
const LISTENER_PLANS = {
  free: {
    name: "Free",
    roleType: "listener",
    billingCycle: "none",
    durationDays: null,
  },
  listener_weekly: {
    name: "Premium Weekly",
    roleType: "listener",
    billingCycle: "weekly",
    durationDays: 7,
  },
  listener_monthly: {
    name: "Premium Monthly",
    roleType: "listener",
    billingCycle: "monthly",
    durationDays: 30,
  },
  listener_yearly: {
    name: "Premium Yearly",
    roleType: "listener",
    billingCycle: "yearly",
    durationDays: 365,
  },
};

const CREATOR_PLANS = {
  creator_weekly: {
    name: "Creator Weekly",
    roleType: "creator",
    billingCycle: "weekly",
    durationDays: 7,
  },
  creator_monthly: {
    name: "Creator Monthly",
    roleType: "creator",
    billingCycle: "monthly",
    durationDays: 30,
  },
  creator_yearly: {
    name: "Creator Yearly",
    roleType: "creator",
    billingCycle: "yearly",
    durationDays: 365,
  },
};

export const ALL_PLANS = { ...LISTENER_PLANS, ...CREATOR_PLANS };

// GET /api/subscription — get current user's active subscriptions
export async function GET(request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const isAdmin = searchParams.get("all") === "true";

    const [user] =
      await sql`SELECT id, role FROM users WHERE email = ${session.user.email} LIMIT 1`;
    if (!user)
      return Response.json({ error: "User not found" }, { status: 404 });

    if (isAdmin) {
      if (user.role !== "admin")
        return Response.json({ error: "Forbidden" }, { status: 403 });
      const subs = await sql`
        SELECT s.*, u.name as user_name, u.email as user_email
        FROM subscriptions s
        JOIN users u ON s.user_id = u.id
        ORDER BY s.created_at DESC
        LIMIT 100
      `;
      return Response.json({ subscriptions: subs });
    }

    const subscriptions = await sql`
      SELECT * FROM subscriptions
      WHERE user_id = ${user.id}
      ORDER BY created_at DESC
    `;

    // Find active creator sub
    const now = new Date();
    const activeSub = subscriptions.find(
      (s) =>
        s.status === "active" && (!s.end_date || new Date(s.end_date) > now),
    );

    return Response.json({ subscriptions, activeSub: activeSub || null });
  } catch (err) {
    console.error("GET /api/subscription error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

// POST /api/subscription — purchase or activate a plan
export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { planKey } = await request.json();
    const plan = ALL_PLANS[planKey];
    if (!plan) {
      return Response.json({ error: "Invalid plan" }, { status: 400 });
    }

    const [user] =
      await sql`SELECT id FROM users WHERE email = ${session.user.email} LIMIT 1`;
    if (!user)
      return Response.json({ error: "User not found" }, { status: 404 });

    const startDate = new Date();
    const endDate = plan.durationDays
      ? new Date(Date.now() + plan.durationDays * 24 * 60 * 60 * 1000)
      : null;

    // Deactivate existing subscriptions of same roleType
    await sql`
      UPDATE subscriptions
      SET status = 'cancelled'
      WHERE user_id = ${user.id} AND role_type = ${plan.roleType} AND status = 'active'
    `;

    // Insert new subscription
    const [newSub] = await sql`
      INSERT INTO subscriptions (user_id, plan, role_type, plan_name, billing_cycle, status, start_date, end_date)
      VALUES (
        ${user.id},
        ${planKey},
        ${plan.roleType},
        ${plan.name},
        ${plan.billingCycle},
        'active',
        ${startDate.toISOString()},
        ${endDate ? endDate.toISOString() : null}
      )
      RETURNING *
    `;

    // If creator plan: update user role to creator
    if (plan.roleType === "creator") {
      await sql`UPDATE users SET role = 'creator' WHERE id = ${user.id}`;
    }

    return Response.json({ success: true, subscription: newSub });
  } catch (err) {
    console.error("POST /api/subscription error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
