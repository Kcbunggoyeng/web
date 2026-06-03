/**
 * ============================================================
 * FILE: src/app/api/auth/[...nextauth]/route.js
 * DESKRIPSI: Entry point handler NextAuth untuk semua request auth
 *
 * File ini menghubungkan Next.js App Router dengan NextAuth.
 * Semua request ke /api/auth/* (signin, signout, session, dll)
 * akan ditangani secara otomatis oleh NextAuth melalui file ini.
 *
 * UNTUK TIM: Jangan ubah file ini kecuali ada perubahan arsitektur auth.
 * Semua konfigurasi ada di src/lib/auth.ts
 * ============================================================
 */

import { handlers } from "@/lib/auth";

// Ekspor GET dan POST handler dari NextAuth
export const GET = handlers.GET;
export const POST = handlers.POST;
