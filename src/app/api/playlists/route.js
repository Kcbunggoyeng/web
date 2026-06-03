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
    if (!userRows.length) return Response.json({ playlists: [] });
    const userId = userRows[0].id;

    const playlists = await sql`
      SELECT p.*, COUNT(pi.id)::int as item_count
      FROM playlists p
      LEFT JOIN playlist_items pi ON p.id = pi.playlist_id
      WHERE p.user_id = ${userId}
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `;

    return Response.json({ playlists });
  } catch (err) {
    console.error("GET /api/playlists error", err);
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
    const { name, description, action, playlist_id, media_id } = body;

    const userRows =
      await sql`SELECT id FROM users WHERE email = ${session.user.email} LIMIT 1`;
    if (!userRows.length)
      return Response.json({ error: "User not found" }, { status: 404 });
    const userId = userRows[0].id;

    // Create new playlist
    if (action === "create" || (!action && name)) {
      const playlist = await sql`
        INSERT INTO playlists (user_id, name, description)
        VALUES (${userId}, ${name}, ${description || ""})
        RETURNING *
      `;
      return Response.json({ playlist: playlist[0] });
    }

    // Add item to playlist
    if (action === "add_item") {
      const existing = await sql`
        SELECT id FROM playlist_items WHERE playlist_id = ${playlist_id} AND media_id = ${media_id}
      `;
      if (existing.length > 0) {
        return Response.json({ message: "Already in playlist" });
      }
      const maxPos = await sql`
        SELECT COALESCE(MAX(position), 0) as max_pos FROM playlist_items WHERE playlist_id = ${playlist_id}
      `;
      const position = (maxPos[0]?.max_pos || 0) + 1;
      await sql`
        INSERT INTO playlist_items (playlist_id, media_id, position)
        VALUES (${playlist_id}, ${media_id}, ${position})
      `;
      return Response.json({ added: true });
    }

    // Remove item from playlist
    if (action === "remove_item") {
      await sql`
        DELETE FROM playlist_items WHERE playlist_id = ${playlist_id} AND media_id = ${media_id}
      `;
      return Response.json({ removed: true });
    }

    // Get playlist items
    if (action === "get_items") {
      const items = await sql`
        SELECT pi.*, m.title, m.type, m.media_url, m.thumbnail_url, u.name as uploader_name
        FROM playlist_items pi
        JOIN media m ON pi.media_id = m.id
        LEFT JOIN users u ON m.uploaded_by = u.id
        WHERE pi.playlist_id = ${playlist_id}
        ORDER BY pi.position ASC
      `;
      return Response.json({ items });
    }

    // Delete playlist
    if (action === "delete") {
      await sql`DELETE FROM playlists WHERE id = ${playlist_id} AND user_id = ${userId}`;
      return Response.json({ deleted: true });
    }

    return Response.json({ error: "Invalid action" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/playlists error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
