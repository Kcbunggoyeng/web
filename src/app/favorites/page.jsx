"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  Heart,
  Music,
  Video as VideoIcon,
  Play,
  Pause,
  Trash2,
  X,
} from "lucide-react";
import { usePlayer } from "@/app/components/PlayerContext";
import useStreamyUser from "@/hooks/useStreamyUser";
import SecurePlayer from "@/app/components/SecurePlayer";

const VideoModal = ({ item, user, onClose }) => (
  <div
    className="fixed inset-0 bg-black/95 z-[200] flex items-center justify-center p-4"
    onClick={onClose}
  >
    <div
      className="w-full max-w-4xl rounded-2xl overflow-hidden border border-[#1a1a1a] bg-[#0a0a0a]"
      onClick={(e) => e.stopPropagation()}
    >
      <SecurePlayer
        mediaId={item.media_id}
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
          <p
            className="text-xs text-[#444]"
            style={{ fontFamily: "'Poppins', sans-serif" }}
          >
            {item.uploader_name}
          </p>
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

export default function FavoritesPage() {
  const { data: user } = useStreamyUser();
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();
  const [videoModal, setVideoModal] = useState(null);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["favorites"],
    queryFn: async () => {
      const res = await fetch("/api/favorites");
      if (!res.ok) throw new Error("Failed to fetch favorites");
      return res.json();
    },
    enabled: !!user,
  });

  const removeMutation = useMutation({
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

  const favorites = data?.favorites || [];

  const handlePlay = (item) => {
    if (item.type === "music") {
      if (currentTrack?.id === item.media_id) {
        togglePlay();
      } else {
        playTrack({
          id: item.media_id,
          title: item.title,
          artist: item.uploader_name || "Unknown",
          thumbnail: item.thumbnail_url,
          // url intentionally omitted — Player.jsx uses secure proxy
        });
      }
    } else {
      setVideoModal(item);
    }
  };

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center px-8">
        <Heart size={64} className="text-[#333] mb-6" />
        <h2 className="text-2xl font-black text-white italic tracking-tighter uppercase mb-2">
          Sign in to see your favorites
        </h2>
        <a
          href="/account/signin"
          className="mt-4 bg-[#E50914] text-white px-8 py-3 rounded-lg font-black italic tracking-tighter text-sm hover:bg-[#f40a16] transition-all"
        >
          SIGN IN
        </a>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {videoModal && (
        <VideoModal
          item={videoModal}
          user={user}
          onClose={() => setVideoModal(null)}
        />
      )}

      <div className="flex items-center gap-3 mb-10">
        <Heart size={32} className="text-[#E50914]" fill="#E50914" />
        <div>
          <h1 className="text-5xl font-black text-white italic tracking-tighter uppercase leading-none">
            Favorites
          </h1>
          <p className="text-[#B3B3B3] font-medium mt-1">
            {favorites.length} saved {favorites.length === 1 ? "item" : "items"}
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-20 bg-[#1f1f1f] rounded-xl border border-[#333]"
            />
          ))}
        </div>
      ) : favorites.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 text-center">
          <Heart size={64} className="text-[#333] mb-6" />
          <h2 className="text-2xl font-black text-white italic tracking-tighter uppercase mb-2">
            No favorites yet
          </h2>
          <p className="text-[#B3B3B3] max-w-sm mb-8">
            Browse music and videos, then tap the heart icon to save them here.
          </p>
          <div className="flex gap-4">
            <a
              href="/stream/music"
              className="bg-[#E50914] text-white px-6 py-3 rounded-lg font-black italic tracking-tighter text-sm hover:bg-[#f40a16] transition-all"
            >
              BROWSE MUSIC
            </a>
            <a
              href="/stream/video"
              className="bg-[#1f1f1f] text-white px-6 py-3 rounded-lg font-black italic tracking-tighter text-sm hover:bg-[#252525] transition-all border border-[#333]"
            >
              BROWSE VIDEOS
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {favorites.map((item, idx) => {
            const isCurrentPlaying =
              currentTrack?.id === item.media_id && isPlaying;
            const isCurrent = currentTrack?.id === item.media_id;
            return (
              <motion.div
                key={item.fav_id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={`flex items-center gap-4 p-4 rounded-xl transition-all group cursor-pointer border ${isCurrent ? "bg-[#E50914]/10 border-[#E50914]/30" : "bg-[#1f1f1f] border-transparent hover:bg-[#252525] hover:border-[#333]"}`}
                onClick={() => handlePlay(item)}
              >
                {/* Thumbnail */}
                <div className="w-14 h-14 rounded-lg overflow-hidden flex-shrink-0 relative bg-[#333]">
                  <img
                    src={
                      item.thumbnail_url ||
                      "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=56&h=56&fit=crop"
                    }
                    alt={item.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    {item.type === "music" ? (
                      isCurrentPlaying ? (
                        <Pause size={16} fill="white" className="text-white" />
                      ) : (
                        <Play
                          size={16}
                          fill="white"
                          className="text-white ml-0.5"
                        />
                      )
                    ) : (
                      <Play
                        size={16}
                        fill="white"
                        className="text-white ml-0.5"
                      />
                    )}
                  </div>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p
                    className={`font-bold text-sm truncate ${isCurrent ? "text-[#E50914]" : "text-white"}`}
                  >
                    {item.title}
                  </p>
                  <p className="text-xs text-[#B3B3B3] truncate">
                    {item.uploader_name || "Unknown"}
                  </p>
                </div>

                {/* Type badge */}
                <div className="flex items-center gap-1 px-2 py-1 bg-[#111] border border-[#1a1a1a] rounded text-[9px] font-bold text-[#444] uppercase tracking-widest flex-shrink-0">
                  {item.type === "music" ? (
                    <Music size={9} />
                  ) : (
                    <VideoIcon size={9} />
                  )}
                  {item.type}
                </div>

                {/* Remove */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeMutation.mutate(item.media_id);
                  }}
                  className="text-[#555] hover:text-[#E50914] transition-colors flex-shrink-0 ml-2 opacity-0 group-hover:opacity-100"
                >
                  <Trash2 size={16} />
                </button>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
