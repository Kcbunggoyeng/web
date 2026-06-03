"use client";
import { Mic2 } from "lucide-react";

export default function ArtistsPage() {
  return (
    <div className="p-8 text-center py-24">
      <Mic2 size={48} className="mx-auto text-[#E50914] mb-4" />
      <h1 className="text-3xl font-black text-white italic tracking-tighter uppercase mb-2">
        Artists
      </h1>
      <p className="text-[#555] text-sm">
        Artist profiles coming soon. Browse tracks in the{" "}
        <a
          href="/stream/music/library"
          className="text-[#E50914] hover:underline"
        >
          Library
        </a>
        .
      </p>
    </div>
  );
}
