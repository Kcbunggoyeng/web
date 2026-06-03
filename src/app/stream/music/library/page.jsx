"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  Library,
  Play,
  Pause,
  Heart,
  Search,
  Music2,
  Clock,
} from "lucide-react";
import { usePlayer } from "@/app/components/PlayerContext";
import useStreamyUser from "@/hooks/useStreamyUser";
import AddToPlaylist from "@/app/components/AddToPlaylist";

const FONT = "'Poppins', sans-serif";
const formatDur = (s) =>
  s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : null;

export default function MusicLibraryPage() {
  const { data: user } = useStreamyUser();
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();
  const [search, setSearch] = useState("");
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["music-library", search],
    queryFn: async () => {
      const url = `/api/media?type=music${search ? `&search=${encodeURIComponent(search)}` : ""}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: favData } = useQuery({
    queryKey: ["favorites"],
    queryFn: async () => {
      const res = await fetch("/api/favorites");
      if (!res.ok) return { favorites: [] };
      return res.json();
    },
    enabled: !!user,
  });

  const favMutation = useMutation({
    mutationFn: async (mediaId) => {
      const res = await fetch("/api/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ media_id: mediaId }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["favorites"] }),
  });

  const music = data?.media || [];
  const favIds = new Set((favData?.favorites || []).map((f) => f.media_id));

  const handlePlay = (item) => {
    if (currentTrack?.id === item.id) {
      togglePlay();
      return;
    }
    // No url passed — Player.jsx acquires secure proxy URL via useSecurePlayback(id)
    playTrack({
      id: item.id,
      title: item.title,
      artist: item.uploader_name || "Unknown",
      thumbnail: item.thumbnail_url,
    });
  };

  return (
    <div className="p-6 max-w-4xl mx-auto" style={{ fontFamily: FONT }}>
      <div className="flex items-center justify-between mb-7">
        <div className="flex items-center gap-3">
          <Library size={20} className="text-[#E50914]" />
          <div>
            <h1
              className="text-2xl font-bold text-white"
              style={{ letterSpacing: "-0.03em" }}
            >
              Music Library
            </h1>
            <p className="text-[#333] text-[12px]">{music.length} tracks</p>
          </div>
        </div>
        <div className="relative">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#2a2a2a]"
          />
          <input
            type="text"
            placeholder="Search..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-[#0f0f0f] border border-[#1a1a1a] focus:border-[#2a2a2a] rounded-full py-2 pl-8 pr-4 text-[13px] text-white outline-none transition-all w-48 placeholder-[#2a2a2a]"
            style={{ fontFamily: FONT }}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-1.5">
          {[...Array(10)].map((_, i) => (
            <div
              key={i}
              className="h-14 bg-[#0f0f0f] rounded-xl border border-[#161616]"
              style={{ animation: "libPulse 2s ease-in-out infinite" }}
            />
          ))}
          <style
            jsx
            global
          >{`@keyframes libPulse{0%,100%{opacity:.3}50%{opacity:.6}}`}</style>
        </div>
      ) : music.length === 0 ? (
        <div className="py-24 text-center flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-[#0f0f0f] border border-[#1a1a1a] flex items-center justify-center">
            <Music2 size={26} className="text-[#222]" />
          </div>
          <div>
            <h3
              className="text-base font-bold text-white mb-1"
              style={{ letterSpacing: "-0.02em" }}
            >
              {search ? `No tracks matching "${search}"` : "No tracks yet"}
            </h3>
            <p className="text-[#333] text-[12px]">
              {search
                ? "Try a different search term."
                : "Music will appear here once creators upload and get approved."}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-[#0a0a0a] rounded-2xl border border-[#111] overflow-hidden">
          {music.map((item, idx) => {
            const isCurrent = currentTrack?.id === item.id;
            const isItemPlaying = isCurrent && isPlaying;
            const isFav = favIds.has(item.id);
            const dur = formatDur(item.duration);
            return (
              <div
                key={item.id}
                className={`flex items-center gap-4 px-4 py-3 cursor-pointer group transition-all border-b border-[#0f0f0f] last:border-0 ${isCurrent ? "bg-white/3" : "hover:bg-white/2"}`}
                onClick={() => handlePlay(item)}
              >
                <span className="text-[11px] text-[#2a2a2a] w-5 text-right flex-shrink-0 tabular-nums group-hover:text-[#444] transition-colors">
                  {isItemPlaying ? (
                    <Pause size={10} className="text-[#E50914] ml-auto" />
                  ) : isCurrent ? (
                    <Play size={10} className="text-[#E50914] ml-auto" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <div className="w-9 h-9 rounded-lg overflow-hidden bg-[#111] flex-shrink-0">
                  <img
                    src={
                      item.thumbnail_url ||
                      "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=72&h=72&fit=crop"
                    }
                    alt=""
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p
                    className={`text-[13px] font-semibold truncate ${isCurrent ? "text-[#E50914]" : "text-white"}`}
                    style={{ fontFamily: FONT }}
                  >
                    {item.title}
                  </p>
                  <p
                    className="text-[11px] text-[#333] truncate"
                    style={{ fontFamily: FONT }}
                  >
                    {item.uploader_name || "Unknown"}
                    {item.category ? ` · ${item.category}` : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <AddToPlaylist mediaId={item.id} />
                  {user && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        favMutation.mutate(item.id);
                      }}
                    >
                      <Heart
                        size={13}
                        className={
                          isFav
                            ? "text-[#E50914] fill-[#E50914]"
                            : "text-[#333] hover:text-[#E50914]"
                        }
                        fill={isFav ? "#E50914" : "none"}
                      />
                    </button>
                  )}
                </div>
                {dur && (
                  <span className="text-[11px] text-[#2a2a2a] tabular-nums flex-shrink-0 ml-1">
                    {dur}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
