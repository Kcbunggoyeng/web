"use client";
import { Disc3 } from "lucide-react";

export default function AlbumsPage() {
  return (
    <div className="p-8 text-center py-24">
      <Disc3 size={48} className="mx-auto text-[#E50914] mb-4" />
      <h1 className="text-3xl font-black text-white italic tracking-tighter uppercase mb-2">
        Albums
      </h1>
      <p className="text-[#555] text-sm">
        Album browsing coming soon. Browse individual tracks in the{" "}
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
