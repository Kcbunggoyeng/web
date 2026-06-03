"use client";
import { Tv } from "lucide-react";

export default function SeriesPage() {
  return (
    <div className="p-8 text-center py-32">
      <Tv size={64} className="mx-auto text-[#E50914]/30 mb-6" />
      <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase mb-3">
        Series
      </h1>
      <p className="text-[#555] text-sm max-w-sm mx-auto leading-relaxed">
        Series and episodes are coming in a future update. Browse all videos in{" "}
        <a
          href="/stream/video/library"
          className="text-[#E50914] hover:underline"
        >
          Video Library
        </a>
        .
      </p>
    </div>
  );
}
