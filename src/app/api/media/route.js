/**
 * STREAMY — Public Media Listing API
 *
 * Security: media_url, storage_key, hls_manifest_path are NEVER returned
 * to clients. Playback requires POST /api/media/stream/:id → token → proxy.
 */

import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type");
    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";
    const limit = Math.min(parseInt(searchParams.get("limit") || "50"), 100);

    // Explicit column selection — media_url and storage_key intentionally omitted
    let queryStr = `
      SELECT m.id, m.title, m.description, m.type, m.thumbnail_url,
             m.duration, m.category, m.status, m.watermark_enabled,
             m.drm_ready, m.created_at, m.uploaded_by, m.transcode_status,
             u.name as uploader_name
      FROM media m
      LEFT JOIN users u ON m.uploaded_by = u.id
      WHERE m.status = 'approved'
    `;
    const params = [];

    if (type) {
      params.push(type);
      queryStr += ` AND m.type = $${params.length}`;
    }
    if (search) {
      params.push(`%${search.toLowerCase()}%`);
      queryStr += ` AND (LOWER(m.title) LIKE $${params.length} OR LOWER(COALESCE(m.description,'')) LIKE $${params.length} OR LOWER(COALESCE(m.category,'')) LIKE $${params.length})`;
    }
    if (category) {
      params.push(`%${category.toLowerCase()}%`);
      queryStr += ` AND LOWER(COALESCE(m.category,'')) LIKE $${params.length}`;
    }

    params.push(limit);
    queryStr += ` ORDER BY m.created_at DESC LIMIT $${params.length}`;

    const media = await sql(queryStr, params);
    return Response.json({ media });
  } catch (err) {
    console.error("GET /api/media error", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
