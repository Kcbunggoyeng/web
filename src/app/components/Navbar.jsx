"use client";
import { useEffect, useState } from "react";
import { Search, User } from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";

const FONT = "'Poppins', sans-serif";

export default function Navbar() {
  const { data: user } = useStreamyUser();
  const [path, setPath] = useState("");

  useEffect(() => {
    setPath(window.location.pathname);
    const handler = () => setPath(window.location.pathname);
    window.addEventListener("popstate", handler);
    return () => window.removeEventListener("popstate", handler);
  }, []);

  if (path.startsWith("/account") || path.startsWith("/stream/")) return null;

  return (
    <header
      className="h-14 bg-[#080808]/90 backdrop-blur-md sticky top-0 z-40 px-6 flex items-center justify-between border-b border-[#111] shrink-0"
      style={{ fontFamily: FONT }}
    >
      <div className="flex-1 max-w-md">
        <div className="relative group">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#2a2a2a] group-focus-within:text-[#444] transition-colors"
            size={14}
          />
          <input
            type="text"
            placeholder="Search music, videos, creators..."
            className="w-full bg-[#0f0f0f] border border-[#161616] focus:border-[#222] rounded-full py-2 pl-9 pr-4 outline-none text-[13px] transition-all text-white placeholder-[#2a2a2a]"
            style={{ fontFamily: FONT }}
          />
        </div>
      </div>

      <div className="flex items-center gap-5">
        {user ? (
          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <div className="text-[13px] font-semibold text-white leading-tight">
                {user.name || user.email}
              </div>
              <div className="text-[9px] text-[#E50914] font-bold uppercase tracking-widest">
                {user.role}
              </div>
            </div>
            <a
              href="/profile"
              className="w-8 h-8 rounded-full bg-[#111] border border-[#1a1a1a] flex items-center justify-center overflow-hidden hover:border-[#E50914]/50 transition-all"
            >
              {user.image ? (
                <img
                  src={user.image}
                  alt={user.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User size={15} className="text-[#444]" />
              )}
            </a>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <a
              href="/account/signin"
              className="text-[13px] font-semibold text-[#555] hover:text-white transition-colors"
            >
              Sign In
            </a>
            <a
              href="/account/signup"
              className="bg-[#E50914] text-white px-5 py-2 rounded-full text-[13px] font-semibold hover:bg-[#f40a16] transition-colors"
            >
              Join Streamy
            </a>
          </div>
        )}
      </div>
    </header>
  );
}
