/**
 * ============================================================
 * FILE: src/lib/auth.ts
 * DESKRIPSI: Konfigurasi NextAuth — pusat sistem autentikasi Streamy
 *
 * CARA KERJA:
 * - Menggunakan "Credentials Provider" (email + password)
 * - Password disimpan dalam bentuk hash bcrypt di tabel auth_accounts
 * - Setelah login berhasil, data user disimpan dalam JWT token
 * - Session diambil dari JWT (bukan database) untuk performa lebih cepat
 *
 * UNTUK TIM: Jika ingin menambah provider (Google, Apple, dll),
 * tambahkan di array "providers" di bawah.
 * ============================================================
 */

import { prisma } from "./prisma";
import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";

export const { handlers, signIn, signOut, auth } = NextAuth({
  // ─── Daftar Provider Login ───────────────────────────────────────
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },

      /**
       * Fungsi authorize() dipanggil setiap kali user mencoba login.
       * Return: object user jika berhasil, null jika gagal.
       */
      async authorize(credentials: any) {
        // Validasi: pastikan email dan password ada
        if (!credentials?.email || !credentials?.password) {
          console.warn("[AUTH] Login gagal: email atau password kosong");
          return null;
        }

        try {
          // Langkah 1: Cari user berdasarkan email di tabel auth_users
          const user = await (prisma as any).auth_users.findUnique({
            where: { email: String(credentials.email) },
          });

          if (!user) {
            console.warn("[AUTH] Login gagal: user tidak ditemukan →", credentials.email);
            return null;
          }

          // Langkah 2: Cari akun credentials user di tabel auth_accounts
          const account = await (prisma as any).auth_accounts.findFirst({
            where: {
              userId: user.id,
              provider: "credentials",
            },
          });

          if (!account || !account.password) {
            console.warn("[AUTH] Login gagal: akun credentials tidak ditemukan untuk user →", user.id);
            return null;
          }

          // Langkah 3: Verifikasi password dengan bcrypt
          const isPasswordValid = await bcrypt.compare(
            String(credentials.password),
            String(account.password)
          );

          if (!isPasswordValid) {
            console.warn("[AUTH] Login gagal: password salah untuk →", credentials.email);
            return null;
          }

          // Langkah 4: Login berhasil — return data user
          console.info("[AUTH] Login berhasil →", user.email);
          return {
            id: user.id,
            email: user.email,
            name: user.name,
            image: user.image ?? null,
          };

        } catch (error) {
          console.error("[AUTH] Error saat authorize:", error);
          return null;
        }
      },
    }),
  ],

  // ─── Konfigurasi Session ─────────────────────────────────────────
  session: {
    strategy: "jwt",        // Simpan session di JWT (tidak perlu query DB tiap request)
    maxAge: 30 * 24 * 60 * 60, // Session berlaku 30 hari
  },

  // ─── Callbacks ───────────────────────────────────────────────────
  callbacks: {
    /**
     * jwt() dipanggil saat token JWT dibuat atau diperbarui.
     * Tambahkan data user ke dalam token agar bisa diakses di session.
     */
    async jwt({ token, user }: any) {
      if (user) {
        token.id    = user.id;
        token.name  = user.name;
        token.email = user.email;
        token.image = user.image;
      }
      return token;
    },

    /**
     * session() dipanggil saat client meminta data session.
     * Ambil data dari token JWT dan masukkan ke session.user.
     */
    async session({ session, token }: any) {
      if (session.user) {
        session.user.id    = token.id;
        session.user.name  = token.name;
        session.user.email = token.email;
        session.user.image = token.image;
      }
      return session;
    },

    /**
     * redirect() mengontrol ke mana user diarahkan setelah login/logout.
     */
    async redirect({ url, baseUrl }: any) {
      // Izinkan redirect ke path relatif dalam app
      if (url.startsWith("/")) return `${baseUrl}${url}`;
      // Izinkan redirect ke URL yang sama origin-nya
      if (new URL(url).origin === baseUrl) return url;
      // Default: redirect ke halaman home
      return `${baseUrl}/home`;
    },
  },

  // ─── Halaman Custom ──────────────────────────────────────────────
  pages: {
    signIn: "/account/signin",  // Halaman login custom
    error: "/account/signin",   // Error ditampilkan di halaman login
  },

  // ─── Secret ──────────────────────────────────────────────────────
  secret: process.env.NEXTAUTH_SECRET,
});
