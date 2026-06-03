"use client";
import { useEffect } from "react";
import useAuth from "@/utils/useAuth";

export default function LogoutPage() {
  const { signOut } = useAuth();

  useEffect(() => {
    signOut({ callbackUrl: "/account/signin", redirect: true });
  }, [signOut]);

  return (
    <div className="min-h-screen bg-[#141414] flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="text-[#E50914] text-3xl font-black italic tracking-tighter uppercase">
          STREAMY
        </div>
        <div className="flex items-center justify-center gap-3 text-[#B3B3B3]">
          <div className="w-5 h-5 border-2 border-[#E50914] border-t-transparent rounded-full animate-spin" />
          <span className="text-sm font-bold uppercase tracking-widest">
            Signing out...
          </span>
        </div>
      </div>
    </div>
  );
}
