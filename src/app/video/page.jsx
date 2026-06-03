"use client";
import { useEffect } from "react";

export default function VideoRedirectPage() {
  useEffect(() => {
    window.location.replace("/stream/video");
  }, []);
  return (
    <div
      className="min-h-screen bg-[#141414] flex items-center justify-center"
      style={{ fontFamily: "'Poppins', sans-serif" }}
    >
      <p className="text-[#2a2a2a] text-sm font-semibold">
        Redirecting to Video...
      </p>
    </div>
  );
}
