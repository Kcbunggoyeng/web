/**
 * FILE: src/app/account/signin/page.jsx
 * Halaman Login Streamy — tidak ada perubahan logika, hanya UI
 */

import { useState } from "react";
import useAuth from "@/utils/useAuth";
import { Mail, Lock, ChevronRight, AlertCircle } from "lucide-react";

export default function SigninPage() {
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [error, setError]       = useState(null);
  const [loading, setLoading]   = useState(false);

  const { signInWithCredentials } = useAuth();

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!email || !password) {
      setError("Email dan password wajib diisi.");
      setLoading(false);
      return;
    }

    try {
      await signInWithCredentials({
        email,
        password,
        callbackUrl: "/home",
        redirect: true,
      });
    } catch (err) {
      setError(err.message || "Terjadi kesalahan. Silakan coba lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#141414] relative overflow-hidden">

      {/* Background Dekor */}
      <div className="absolute top-0 right-0 w-1/2 h-full opacity-20 pointer-events-none select-none">
        <img
          src="https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&h=1200&fit=crop"
          className="w-full h-full object-cover"
          alt=""
          aria-hidden="true"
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
            The future of sound.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={onSubmit} className="space-y-6" noValidate>
          <div className="space-y-4">

            {/* Email */}
            <div className="relative group">
              <Mail
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#555] group-focus-within:text-[#E50914] transition-colors"
                size={20}
              />
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full bg-[#1f1f1f] border border-[#333] rounded-lg py-4 pl-12 pr-4 outline-none focus:border-[#E50914] transition-all text-white placeholder-[#555] text-sm"
              />
            </div>

            {/* Password */}
            <div className="relative group">
              <Lock
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#555] group-focus-within:text-[#E50914] transition-colors"
                size={20}
              />
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full bg-[#1f1f1f] border border-[#333] rounded-lg py-4 pl-12 pr-4 outline-none focus:border-[#E50914] transition-all text-white placeholder-[#555] text-sm"
              />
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
                Authenticating...
              </>
            ) : (
              <>Sign In <ChevronRight size={18} /></>
            )}
          </button>
        </form>

        {/* Link Register */}
        <div className="mt-10 pt-8 border-t border-[#1f1f1f] text-center">
          <p className="text-[#B3B3B3] text-sm">
            New to Streamy?{" "}
            <a href="/account/signup" className="text-white font-bold hover:text-[#E50914] transition-colors underline-offset-4 hover:underline">
              Create your account
            </a>
          </p>
        </div>

      </div>
    </div>
  );
}
