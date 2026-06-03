"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Library, Play, Heart, Search, Tv, X } from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";
import SecurePlayer from "@/app/components/SecurePlayer";

// SecurePlayer-backed modal — no raw media_url ever reaches the video element
const VideoModal = ({ item, user, onClose }) => (
  <div
    className="fixed inset-0 bg-black/97 z-[200] flex items-center justify-center p-4"
    onClick={onClose}
  >
    <motion.div
      initial={{ scale: 0.96, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      className="w-full max-w-5xl rounded-2xl overflow-hidden bg-[#0a0a0a] border border-[#1a1a1a]"
      onClick={(e) => e.stopPropagation()}
    >
      <SecurePlayer
        mediaId={item.id}
        type="video"
        watermarkEnabled={item.watermark_enabled !== false}
        userId={user?.id}
        autoPlay
        className="w-full"
      />
      <div className="p-5 flex items-center justify-between">
        <div>
          <h2
            className="font-bold text-white"
            style={{
              fontFamily: "'Poppins', sans-serif",
              letterSpacing: "-0.02em",
            }}
          >
            {item.title}
          </h2>
          <p
            className="text-sm text-[#555]"
            style={{ fontFamily: "'Poppins', sans-serif" }}
          >
            {item.uploader_name}
            {item.category ? ` · ${item.category}` : ""}
          </p>
        </div>
        <button
          onClick={onClose}
          className="text-[#444] hover:text-white transition-colors ml-4"
        >
          <X size={18} />
        </button>
      </div>
    </motion.div>
  </div>
);

export default function VideoLibraryPage() {
  const { data: user } = useStreamyUser();
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["video-library", search],
    queryFn: async () => {
      const url = `/api/media?type=video${search ? `&search=${encodeURIComponent(search)}` : ""}`;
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

  const videos = data?.media || [];
  const favIds = new Set((favData?.favorites || []).map((f) => f.media_id));

  return (
    <div
      className="p-8 max-w-7xl mx-auto"
      style={{ fontFamily: "'Poppins', sans-serif" }}
    >
      {modal && (
        <VideoModal item={modal} user={user} onClose={() => setModal(null)} />
      )}
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <Library size={22} className="text-[#E50914]" />
          <div>
            <h1
              className="text-3xl font-bold text-white"
              style={{ letterSpacing: "-0.04em" }}
            >
              Video Library
            </h1>
            <p className="text-[#444] text-[11px] mt-0.5">
              {videos.length} titles available
            </p>
          </div>
        </div>
        <div className="relative">
          <Search
            size={13}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#333]"
          />
          <input
            type="text"
            placeholder="Search videos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-[#111] border border-[#1a1a1a] focus:border-[#2a2a2a] rounded-full py-2 pl-8 pr-4 text-[13px] text-white outline-none transition-all w-52 placeholder-[#333]"
            style={{ fontFamily: "'Poppins', sans-serif" }}
          />
        </div>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="aspect-video bg-[#111] rounded-xl border border-[#1a1a1a]"
              style={{ animation: "vSkPulse 2s infinite" }}
            />
          ))}
          <style
            jsx
            global
          >{`@keyframes vSkPulse{0%,100%{opacity:.3}50%{opacity:.6}}`}</style>
        </div>
      ) : videos.length === 0 ? (
        <div className="py-24 text-center">
          <div className="w-16 h-16 rounded-full bg-[#111] border border-[#1a1a1a] flex items-center justify-center mx-auto mb-4">
            <Tv size={24} className="text-[#222]" />
          </div>
          <p className="text-[#333] font-semibold text-sm">No videos found</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {videos.map((item) => {
            const isFav = favIds.has(item.id);
            return (
              <motion.div
                key={item.id}
                whileHover={{ y: -3 }}
                className="group cursor-pointer"
                onClick={() => setModal(item)}
              >
                <div className="aspect-video bg-[#111] rounded-xl overflow-hidden border border-[#1a1a1a] group-hover:border-[#2a2a2a] transition-all relative">
                  <img
                    src={
                      item.thumbnail_url ||
                      "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&h=225&fit=crop"
                    }
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <div className="w-10 h-10 bg-[#E50914] rounded-full flex items-center justify-center shadow-xl scale-90 group-hover:scale-100 transition-transform">
                      <Play size={16} fill="white" className="ml-0.5" />
                    </div>
                  </div>
                </div>
                <div className="mt-2.5 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      className="text-[13px] font-semibold text-white truncate group-hover:text-[#ddd] transition-colors"
                      style={{ fontFamily: "'Poppins', sans-serif" }}
                    >
                      {item.title}
                    </p>
                    <p
                      className="text-[10px] text-[#333] truncate mt-0.5"
                      style={{ fontFamily: "'Poppins', sans-serif" }}
                    >
                      {item.uploader_name}
                    </p>
                  </div>
                  {user && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        favMutation.mutate(item.id);
                      }}
                      className="flex-shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity"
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
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
