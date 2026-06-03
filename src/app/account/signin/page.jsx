import { useState } from "react";
import useAuth from "@/utils/useAuth";
import { Mail, Lock, ChevronRight } from "lucide-react";

export default function SigninPage() {
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const { signInWithCredentials } = useAuth();

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (!email || !password) {
      setError("Please fill in all fields");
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
      setError("Invalid email or password. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#141414] relative overflow-hidden">
      {/* Background Decor */}
      <div className="absolute top-0 right-0 w-1/2 h-full opacity-20 pointer-events-none">
        <img
          src="https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&h=1200&fit=crop"
          className="w-full h-full object-cover"
          alt=""
        />
        <div className="absolute inset-0 bg-gradient-to-l from-transparent to-[#141414]" />
      </div>

      <div className="w-full max-w-md p-8 relative z-10">
        <div className="text-center mb-10">
          <a
            href="/"
            className="text-[#E50914] text-4xl font-black tracking-tighter italic uppercase"
          >
            STREAMY
          </a>
          <p className="text-[#B3B3B3] mt-2 text-sm uppercase tracking-widest font-bold">
            The future of sound.
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-6">
          <div className="space-y-4">
            <div className="relative group">
              <Mail
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#555] group-focus-within:text-[#E50914] transition-colors"
                size={20}
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full bg-[#1f1f1f] border border-[#333] rounded-lg py-4 pl-12 pr-4 outline-none focus:border-[#E50914] transition-all text-white placeholder-[#555]"
              />
            </div>

            <div className="relative group">
              <Lock
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#555] group-focus-within:text-[#E50914] transition-colors"
                size={20}
              />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full bg-[#1f1f1f] border border-[#333] rounded-lg py-4 pl-12 pr-4 outline-none focus:border-[#E50914] transition-all text-white placeholder-[#555]"
              />
            </div>
          </div>

          {error && (
            <div className="text-[#E50914] text-xs font-bold text-center bg-[#E50914]/10 p-3 rounded-lg border border-[#E50914]/20">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#E50914] text-white py-4 rounded-lg font-bold hover:bg-[#f40a16] transition-all transform active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? "AUTHENTICATING..." : "SIGN IN"}{" "}
            <ChevronRight size={20} />
          </button>
        </form>

        <div className="mt-10 pt-10 border-t border-[#1f1f1f] text-center">
          <p className="text-[#B3B3B3] text-sm font-medium">
            New to Streamy?{" "}
            <a
              href="/account/signup"
              className="text-white font-bold hover:text-[#E50914] transition-colors underline-offset-4 hover:underline"
            >
              Start your journey here
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
