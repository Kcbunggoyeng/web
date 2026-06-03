"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Film, Play, Heart, X } from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";
import SecurePlayer from "@/app/components/SecurePlayer";

const VideoModal = ({ item, user, onClose }) => (
  <div
    className="fixed inset-0 bg-black/95 z-[200] flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className="w-full max-w-5xl rounded-2xl overflow-hidden bg-[#0a0a0a] border border-[#1a1a1a]"
      onClick={(e) => e.stopPropagation()}
    >
      <SecurePlayer
        mediaId={item.id}
        type="video"
        watermarkEnabled
        userId={user?.id}
        autoPlay
        className="w-full"
      />
      <div className="p-5 flex items-center justify-between">
        <div>
          <h2
            className="font-bold text-white"
            style={{ fontFamily: "'Poppins', sans-serif" }}
          >
            {item.title}
          </h2>
          <p className="text-sm text-[#555]">{item.uploader_name}</p>
        </div>
        <button
          onClick={onClose}
          className="text-[#444] hover:text-white transition-colors"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  </div>
);

export default function MoviesPage() {
  const { data: user } = useStreamyUser();
  const [modal, setModal] = useState(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["stream-videos-movies"],
    queryFn: async () => {
      const res = await fetch("/api/media?type=video&limit=30");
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
      <div className="flex items-center gap-3 mb-10">
        <Film size={24} className="text-[#E50914]" />
        <div>
          <h1
            className="text-3xl font-bold text-white"
            style={{ letterSpacing: "-0.04em" }}
          >
            Movies
          </h1>
          <p className="text-[#444] text-[11px] mt-0.5">
            {videos.length} films available
          </p>
        </div>
      </div>
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="aspect-video bg-[#111] rounded-xl border border-[#1a1a1a]"
              style={{ animation: "skP 2s infinite" }}
            />
          ))}
          <style
            jsx
            global
          >{`@keyframes skP{0%,100%{opacity:.3}50%{opacity:.6}}`}</style>
        </div>
      ) : videos.length === 0 ? (
        <div className="py-24 text-center">
          <div className="w-16 h-16 rounded-full bg-[#111] border border-[#1a1a1a] flex items-center justify-center mx-auto mb-4">
            <Film size={24} className="text-[#222]" />
          </div>
          <p className="text-[#333] font-semibold text-sm">No movies yet</p>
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
                    <div className="w-10 h-10 bg-[#E50914] rounded-full flex items-center justify-center scale-90 group-hover:scale-100 transition-transform">
                      <Play size={16} fill="white" className="ml-0.5" />
                    </div>
                  </div>
                </div>
                <div className="mt-2.5 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-white truncate group-hover:text-[#ddd] transition-colors">
                      {item.title}
                    </p>
                    <p className="text-[10px] text-[#333] truncate mt-0.5">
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
