import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function POST(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { plan } = await request.json();

    // Map plans to tokens
    const planMap = {
      Basic: 10,
      Pro: 50,
      Unlimited: 500,
    };

    const tokensToAdd = planMap[plan] || 0;
    if (tokensToAdd === 0) {
      return Response.json({ error: "Invalid plan" }, { status: 400 });
    }

    const userRows =
      await sql`SELECT id FROM users WHERE email = ${session.user.email} LIMIT 1`;
    const userId = userRows[0].id;

    await sql.transaction([
      sql`UPDATE tokens SET balance = balance + ${tokensToAdd}, updated_at = NOW() WHERE user_id = ${userId}`,
      sql`INSERT INTO token_transactions (user_id, amount, type, reason) VALUES (${userId}, ${tokensToAdd}, 'credit', ${`purchase_${plan.toLowerCase()}`})`,
      sql`INSERT INTO subscriptions (user_id, plan, status, end_date) VALUES (${userId}, ${plan}, 'active', NOW() + INTERVAL '1 month')`,
    ]);

    return Response.json({ success: true, tokensAdded: tokensToAdd });
  } catch (err) {
    console.error("POST /api/tokens/purchase error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
