import sql from "@/app/api/utils/sql";
import { auth } from "@/auth";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userRows =
      await sql`SELECT id FROM users WHERE email = ${session.user.email} LIMIT 1`;
    if (!userRows.length) return Response.json({ favorites: [] });
    const userId = userRows[0].id;

    const favorites = await sql`
      SELECT f.id as fav_id, f.media_id, f.created_at as fav_created_at,
             m.title, m.type, m.media_url, m.thumbnail_url, m.description,
             u.name as uploader_name
      FROM favorites f
      JOIN media m ON f.media_id = m.id
      LEFT JOIN users u ON m.uploaded_by = u.id
      WHERE f.user_id = ${userId} AND m.status = 'approved'
      ORDER BY f.created_at DESC
    `;

    return Response.json({ favorites });
  } catch (err) {
    console.error("GET /api/favorites error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { media_id } = body;

    const userRows =
      await sql`SELECT id FROM users WHERE email = ${session.user.email} LIMIT 1`;
    if (!userRows.length)
      return Response.json({ error: "User not found" }, { status: 404 });
    const userId = userRows[0].id;

    const existing =
      await sql`SELECT id FROM favorites WHERE user_id = ${userId} AND media_id = ${media_id}`;

    if (existing.length > 0) {
      await sql`DELETE FROM favorites WHERE user_id = ${userId} AND media_id = ${media_id}`;
      return Response.json({ favorited: false });
    } else {
      await sql`INSERT INTO favorites (user_id, media_id) VALUES (${userId}, ${media_id})`;
      return Response.json({ favorited: true });
    }
  } catch (err) {
    console.error("POST /api/favorites error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
