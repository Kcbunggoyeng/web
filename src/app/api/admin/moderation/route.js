import sql from "@/app/api/utils/sql";
import { auth } from "@/lib/auth";
export async function GET() {
  try {
    const session = await auth();
    if (!session || !session.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userRows =
      await sql`SELECT role FROM users WHERE email = ${session.user.email} LIMIT 1`;
    if (!userRows.length || userRows[0].role !== "admin") {
      return Response.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 },
      );
    }

    const media = await sql`
      SELECT m.*, u.name as uploader_name, u.email as uploader_email
      FROM media m
      JOIN users u ON m.uploaded_by = u.id
      WHERE m.status = 'pending'
      ORDER BY m.created_at ASC
    `;

    return Response.json({ media });
  } catch (err) {
    console.error("GET /api/admin/moderation error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const session = await auth();
    if (!session || !session.user?.email) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userRows =
      await sql`SELECT role FROM users WHERE email = ${session.user.email} LIMIT 1`;
    if (!userRows.length || userRows[0].role !== "admin") {
      return Response.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { id, status } = body;

    const result = await sql`
      UPDATE media SET status = ${status} WHERE id = ${id}
      RETURNING id, status
    `;

    return Response.json({ media: result[0] });
  } catch (err) {
    console.error("PUT /api/admin/moderation error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
