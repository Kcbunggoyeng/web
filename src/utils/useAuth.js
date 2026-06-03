/**
 * ============================================================
 * FILE: src/utils/useAuth.js
 *
 * Custom hook untuk semua operasi auth di Streamy.
 * Menggunakan @hono/auth-js yang berjalan di __create/index.ts
 * ============================================================
 */

import { useNavigate } from "react-router";
import { useState, useEffect, useCallback } from "react";

// ── Helper: Ambil session aktif ───────────────────────────────────────────────
async function fetchCurrentSession() {
  try {
    const res = await fetch("/api/auth/session", {
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.user ? data : null;
  } catch {
    return null;
  }
}

export default function useAuth() {
  const navigate = useNavigate();

  const [session, setSession] = useState(null);
  const [status, setStatus]   = useState("loading");

  // Ambil session saat pertama load
  useEffect(() => {
    fetchCurrentSession().then((s) => {
      setSession(s);
      setStatus(s ? "authenticated" : "unauthenticated");
    });
  }, []);

  const isAuthenticated = status === "authenticated";
  const isLoading       = status === "loading";
  const user            = session?.user ?? null;

  // ── LOGIN ─────────────────────────────────────────────────────────────────
  const signInWithCredentials = useCallback(async ({
    email,
    password,
    callbackUrl = "/home",
    redirect = true,
  }) => {
    try {
      console.info("[useAuth] Mencoba login →", email);

      // Ambil CSRF token
      const csrfRes = await fetch("/api/auth/csrf", { credentials: "include" });
      if (!csrfRes.ok) {
        throw new Error("Server autentikasi tidak merespons. Coba lagi.");
      }
      const csrfData = await csrfRes.json();
      const csrfToken = csrfData?.csrfToken ?? "";

      // Kirim request login
      const loginRes = await fetch("/api/auth/callback/credentials", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          email:       email.trim(),
          password,
          csrfToken,
          callbackUrl,
        }),
        redirect: "manual",
      });

      // Cek apakah login berhasil dengan mengambil session
      const newSession = await fetchCurrentSession();

      if (!newSession) {
        throw new Error("Email atau password salah. Silakan coba lagi.");
      }

      setSession(newSession);
      setStatus("authenticated");
      console.info("[useAuth] Login berhasil →", email);

      if (redirect) navigate(callbackUrl);
      return newSession;

    } catch (error) {
      console.error("[useAuth] Error saat login:", error);
      throw error;
    }
  }, [navigate]);

  // ── REGISTER ──────────────────────────────────────────────────────────────
  const signUpWithCredentials = useCallback(async ({
    name,
    email,
    password,
    role = "listener",
    callbackUrl = "/home",
    redirect = true,
  }) => {
    try {
      console.info("[useAuth] Mencoba register →", email);

      // Kirim ke API register
      // CATATAN: pakai /api/register bukan /api/auth/register
      // karena Hono auth handler mencegat semua /api/auth/* route
      const registerRes = await fetch("/api/register", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name:     name.trim(),
          email:    email.trim().toLowerCase(),
          password,
          role,
        }),
      });

      // ── Baca response body (penting untuk dapat pesan error dari server) ──
      let registerData;
      try {
        registerData = await registerRes.json();
      } catch {
        throw new Error("Server tidak merespons dengan benar. Coba lagi.");
      }

      console.log("[useAuth] Register response status:", registerRes.status);
      console.log("[useAuth] Register response data:", registerData);

      if (!registerRes.ok) {
        // Ambil pesan error spesifik dari server dan lempar ke UI
        const errMsg = registerData?.error || "Gagal membuat akun. Status: " + registerRes.status;
        console.error("[useAuth] Register ditolak server:", errMsg);
        throw new Error(errMsg);
      }

      console.info("[useAuth] Register berhasil, login otomatis...");

      // Login otomatis setelah register
      await signInWithCredentials({ email, password, callbackUrl, redirect });

    } catch (error) {
      console.error("[useAuth] Error saat register:", error);
      throw error;
    }
  }, [signInWithCredentials]);

  // ── LOGOUT ────────────────────────────────────────────────────────────────
  const signOutUser = useCallback(async () => {
    try {
      const csrfRes = await fetch("/api/auth/csrf", { credentials: "include" });
      const { csrfToken } = await csrfRes.json().catch(() => ({ csrfToken: "" }));

      await fetch("/api/auth/signout", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ csrfToken }),
      });
    } catch (error) {
      console.error("[useAuth] Error saat logout:", error);
    } finally {
      setSession(null);
      setStatus("unauthenticated");
      navigate("/account/signin");
    }
  }, [navigate]);

  return {
    user,
    session,
    status,
    isLoading,
    isAuthenticated,
    signInWithCredentials,
    signUpWithCredentials,
    signOut: signOutUser,
  };
}
