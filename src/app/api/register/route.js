import sql from "@/app/api/utils/sql";
import bcrypt from "bcryptjs";

// GET — hanya untuk test apakah route aktif
export async function GET(request) {
  return Response.json({ ok: true, method: "GET", path: "/api/register" });
}

export async function POST(request) {
  console.log("[REGISTER] POST dipanggil ✅");

  let body;
  try {
    const text = await request.text();
    console.log("[REGISTER] Raw body:", text);
    body = JSON.parse(text);
  } catch (e) {
    console.error("[REGISTER] Gagal parse JSON:", e.message);
    return Response.json({ error: "Body harus berformat JSON." }, { status: 400 });
  }

  const { name, email, password, role } = body ?? {};

  console.log("[REGISTER] Data:", { name, email, passwordLength: password?.length, role });

  if (!name || name.trim() === "") {
    return Response.json({ error: "Nama wajib diisi." }, { status: 400 });
  }
  if (!email || email.trim() === "") {
    return Response.json({ error: "Email wajib diisi." }, { status: 400 });
  }
  if (!password || password.length < 6) {
    return Response.json({ error: "Password minimal 6 karakter." }, { status: 400 });
  }

  const emailClean = email.trim().toLowerCase();
  const nameClean  = name.trim();
  const userRole   = role === "creator" ? "creator" : "listener";

  try {
    // Cek email duplikat
    const existing = await sql`
      SELECT id FROM auth_users WHERE email = ${emailClean} LIMIT 1
    `;
    if (existing.length > 0) {
      return Response.json(
        { error: "Email sudah terdaftar. Silakan login atau gunakan email lain." },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Insert auth_users
    const [newAuthUser] = await sql`
      INSERT INTO auth_users (name, email, "emailVerified")
      VALUES (${nameClean}, ${emailClean}, NULL)
      RETURNING id, name, email
    `;
    console.log("[REGISTER] auth_users OK:", newAuthUser.id);

    // Insert auth_accounts
    await sql`
      INSERT INTO auth_accounts
        ("userId", type, provider, "providerAccountId", password)
      VALUES
        (${newAuthUser.id}, 'credentials', 'credentials', ${newAuthUser.id}, ${hashedPassword})
    `;
    console.log("[REGISTER] auth_accounts OK");

    // Sinkron ke tabel users
    const [syncedUser] = await sql`
      INSERT INTO users (name, email, role)
      VALUES (${nameClean}, ${emailClean}, ${userRole})
      ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name
      RETURNING id, name, email, role
    `;
    console.log("[REGISTER] users OK:", syncedUser.id);

    // Buat token wallet
    await sql`
      INSERT INTO tokens (user_id, balance)
      VALUES (${syncedUser.id}, 0)
      ON CONFLICT (user_id) DO NOTHING
    `;

    console.log("[REGISTER] ✅ Selesai:", emailClean);

    return Response.json(
      {
        success: true,
        message: "Akun berhasil dibuat.",
        user: {
          name:  syncedUser.name,
          email: syncedUser.email,
          role:  syncedUser.role,
        },
      },
      { status: 201 }
    );

  } catch (err) {
    console.error("[REGISTER] ❌ DB Error:", err.message, "| code:", err.code);

    if (err.code === "23505") {
      return Response.json({ error: "Email sudah terdaftar." }, { status: 409 });
    }
    if (err.code === "42P01") {
      return Response.json(
        { error: "Tabel tidak ditemukan. Jalankan: npx prisma db push" },
        { status: 500 }
      );
    }

    return Response.json({ error: "Server error: " + err.message }, { status: 500 });
  }
}
