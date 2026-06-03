/**
 * FILE: src/app/account/signup/page.jsx
 * Halaman Register Streamy
 */

import { useState } from "react";
import useAuth from "@/utils/useAuth";
import { User, Mail, Lock, ChevronRight, Music, Headphones, AlertCircle, Eye, EyeOff } from "lucide-react";

export default function SignupPage() {
  const [name, setName]               = useState("");
  const [email, setEmail]             = useState("");
  const [password, setPassword]       = useState("");
  const [role, setRole]               = useState("listener");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError]             = useState(null);
  const [loading, setLoading]         = useState(false);

  const { signUpWithCredentials } = useAuth();

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!name.trim() || !email.trim() || !password) {
      setError("Semua field wajib diisi.");
      setLoading(false);
      return;
    }
    if (password.length < 6) {
      setError("Password minimal 6 karakter.");
      setLoading(false);
      return;
    }

    try {
      await signUpWithCredentials({
        name,
        email,
        password,
        role,
        callbackUrl: "/home",
        redirect: true,
      });
    } catch (err) {
      setError(err.message || "Gagal membuat akun. Silakan coba lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#141414] relative overflow-hidden">

      {/* Background Dekor */}
      <div className="absolute top-0 right-0 w-1/2 h-full opacity-20 pointer-events-none select-none">
        <img
          src="https://images.unsplash.com/photo-1493225255756-d9584f8606e9?w=1200&h=1200&fit=crop"
          className="w-full h-full object-cover"
          alt=""
        />
        <div className="absolute inset-0 bg-gradient-to-l from-transparent to-[#141414]" />
      </div>

      {/* Card */}
      <div className="w-full max-w-md px-8 py-10 relative z-10">

        {/* Logo */}
        <div className="text-center mb-10">
          <a href="/" className="text-[#E50914] text-4xl font-black tracking-tighter italic uppercase">
            STREAMY
          </a>
          <p className="text-[#B3B3B3] mt-2 text-sm uppercase tracking-widest font-bold">
            Join the next generation.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-6" noValidate>

          {/* Pilih Role */}
          <div>
            <p className="text-[#B3B3B3] text-xs uppercase tracking-widest font-bold mb-2">I am a...</p>
            <div className="flex bg-[#1f1f1f] p-1 rounded-xl border border-[#333]">
              <button
                type="button"
                onClick={() => setRole("listener")}
                aria-pressed={role === "listener"}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold text-sm transition-all ${
                  role === "listener" ? "bg-[#E50914] text-white shadow-lg" : "text-[#B3B3B3] hover:text-white"
                }`}
              >
                <Headphones size={18} /> Listener
              </button>
              <button
                type="button"
                onClick={() => setRole("creator")}
                aria-pressed={role === "creator"}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-bold text-sm transition-all ${
                  role === "creator" ? "bg-[#E50914] text-white shadow-lg" : "text-[#B3B3B3] hover:text-white"
                }`}
              >
                <Music size={18} /> Creator
              </button>
            </div>
            <p className="text-[#555] text-xs mt-2 text-center">
              {role === "listener"
                ? "Nikmati musik & video dari creator favoritmu"
                : "Upload & monetisasi konten musik dan videomu"}
            </p>
          </div>

          {/* Fields */}
          <div className="space-y-4">
            {/* Nama */}
            <div className="relative group">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#555] group-focus-within:text-[#E50914] transition-colors" size={20} />
              <input
                type="text" required autoComplete="name"
                value={name} onChange={(e) => setName(e.target.value)}
                placeholder="Full Name"
                className="w-full bg-[#1f1f1f] border border-[#333] rounded-lg py-4 pl-12 pr-4 outline-none focus:border-[#E50914] transition-all text-white placeholder-[#555] text-sm"
              />
            </div>

            {/* Email */}
            <div className="relative group">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#555] group-focus-within:text-[#E50914] transition-colors" size={20} />
              <input
                type="email" required autoComplete="email"
                value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full bg-[#1f1f1f] border border-[#333] rounded-lg py-4 pl-12 pr-4 outline-none focus:border-[#E50914] transition-all text-white placeholder-[#555] text-sm"
              />
            </div>

            {/* Password */}
            <div className="relative group">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#555] group-focus-within:text-[#E50914] transition-colors" size={20} />
              <input
                type={showPassword ? "text" : "password"} required autoComplete="new-password"
                value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min. 6 karakter)"
                className="w-full bg-[#1f1f1f] border border-[#333] rounded-lg py-4 pl-12 pr-12 outline-none focus:border-[#E50914] transition-all text-white placeholder-[#555] text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-[#555] hover:text-[#B3B3B3] transition-colors"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div role="alert" className="flex items-center gap-2 text-[#E50914] text-xs font-bold bg-[#E50914]/10 p-3 rounded-lg border border-[#E50914]/20">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#E50914] text-white py-4 rounded-lg font-bold text-sm uppercase tracking-wide hover:bg-[#f40a16] transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="animate-spin w-4 h-4 border-2 border-white border-t-transparent rounded-full inline-block" />
                Creating Account...
              </>
            ) : (
              <>Create Account <ChevronRight size={18} /></>
            )}
          </button>

          <p className="text-[#555] text-xs text-center">
            Dengan mendaftar, kamu menyetujui{" "}
            <a href="/terms" className="text-[#B3B3B3] hover:text-white underline">Syarat & Ketentuan</a>
            {" "}dan{" "}
            <a href="/privacy" className="text-[#B3B3B3] hover:text-white underline">Kebijakan Privasi</a> Streamy.
          </p>
        </form>

        {/* Link Login */}
        <div className="mt-8 pt-8 border-t border-[#1f1f1f] text-center">
          <p className="text-[#B3B3B3] text-sm">
            Sudah punya akun?{" "}
            <a href="/account/signin" className="text-white font-bold hover:text-[#E50914] transition-colors underline-offset-4 hover:underline">
              Sign in instead
            </a>
          </p>
        </div>

      </div>
    </div>
  );
}
