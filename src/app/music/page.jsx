"use client";
import { useEffect } from "react";

export default function MusicRedirectPage() {
  useEffect(() => {
    window.location.replace("/stream/music");
  }, []);
  return (
    <div
      className="min-h-screen bg-[#0d0d0d] flex items-center justify-center"
      style={{ fontFamily: "'Poppins', sans-serif" }}
    >
      <p className="text-[#2a2a2a] text-sm font-semibold">
        Redirecting to Music...
      </p>
    </div>
  );
}
