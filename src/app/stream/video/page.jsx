"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Play, Info, Heart, ChevronRight, Tv, X, Clock } from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";
import AddToPlaylist from "@/app/components/AddToPlaylist";
import SecurePlayer from "@/app/components/SecurePlayer";

const FONT = "'Poppins', sans-serif";

const formatDuration = (secs) => {
  if (!secs) return null;
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = String(secs % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
};

const VideoModal = ({ item, user, onClose }) => (
  <div
    className="fixed inset-0 bg-black/95 z-[200] flex items-center justify-center p-4"
    onClick={onClose}
  >
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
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
      <div className="p-6 flex items-start justify-between">
        <div>
          <h2
            className="text-xl font-bold text-white"
            style={{ fontFamily: FONT, letterSpacing: "-0.03em" }}
          >
            {item.title}
          </h2>
          <p className="text-sm text-[#555] mt-1" style={{ fontFamily: FONT }}>
            {item.uploader_name}
            {item.category ? ` · ${item.category}` : ""}
          </p>
          {item.description && (
            <p
              className="text-sm text-[#888] mt-3 max-w-2xl leading-relaxed"
              style={{ fontFamily: FONT }}
            >
              {item.description}
            </p>
          )}
        </div>
        <button
          onClick={onClose}
          className="text-[#444] hover:text-white flex-shrink-0 ml-6 transition-colors"
        >
          <X size={18} />
        </button>
      </div>
    </motion.div>
  </div>
);

const SkeletonCard = ({ wide }) => (
  <div
    className={`${wide ? "min-w-[320px]" : "min-w-[220px]"} group rounded-xl overflow-hidden bg-[#1a1a1a] border border-[#1f1f1f]`}
  >
    <div
      className="aspect-video bg-[#222]"
      style={{ animation: "vSkPulse 2s ease-in-out infinite" }}
    />
    <div className="p-3 space-y-2">
      <div
        className="h-3 bg-[#222] rounded"
        style={{ animation: "vSkPulse 2s ease-in-out infinite", width: "65%" }}
      />
      <div
        className="h-2.5 bg-[#222] rounded"
        style={{ animation: "vSkPulse 2s ease-in-out infinite", width: "40%" }}
      />
    </div>
    <style
      jsx
      global
    >{`@keyframes vSkPulse{0%,100%{opacity:.35}50%{opacity:.65}}`}</style>
  </div>
);

const VideoCard = ({ item, onPlay, isFav, onFav }) => {
  const dur = formatDuration(item.duration);
  return (
    <motion.div
      whileHover={{ y: -3 }}
      className="min-w-[220px] group cursor-pointer"
      onClick={() => onPlay(item)}
    >
      <div className="aspect-video bg-[#111] rounded-xl overflow-hidden relative border border-[#1a1a1a] group-hover:border-[#2a2a2a] transition-all">
        <img
          src={
            item.thumbnail_url ||
            "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=400&h=225&fit=crop"
          }
          alt={item.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center">
          <div className="w-11 h-11 bg-[#E50914] rounded-full flex items-center justify-center shadow-xl opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 transition-all duration-200">
            <Play size={18} fill="white" className="ml-0.5" />
          </div>
        </div>
        {dur && (
          <div
            className="absolute bottom-2 right-2 bg-black/80 px-1.5 py-0.5 rounded text-[10px] text-white font-medium flex items-center gap-1"
            style={{ fontFamily: FONT }}
          >
            <Clock size={9} />
            {dur}
          </div>
        )}
      </div>
      <div className="mt-2.5 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className="text-[13px] font-semibold text-white truncate group-hover:text-[#ddd] transition-colors"
            style={{ fontFamily: FONT }}
          >
            {item.title}
          </p>
          <p
            className="text-[11px] text-[#444] truncate mt-0.5"
            style={{ fontFamily: FONT }}
          >
            {item.uploader_name}
            {item.category ? ` · ${item.category}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <AddToPlaylist mediaId={item.id} />
          {onFav && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onFav(item.id);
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
      </div>
    </motion.div>
  );
};

const Row = ({ title, items, onPlay, favIds, onFav, href }) => (
  <div className="mb-10 px-8">
    <div className="flex items-center justify-between mb-4">
      <h2
        className="text-[18px] font-bold text-white"
        style={{ fontFamily: FONT, letterSpacing: "-0.03em" }}
      >
        {title}
      </h2>
      {href && (
        <a
          href={href}
          className="text-[11px] font-semibold text-[#444] hover:text-white transition-colors flex items-center gap-1"
          style={{ fontFamily: FONT }}
        >
          See all <ChevronRight size={12} />
        </a>
      )}
    </div>
    <div
      className="flex gap-4 overflow-x-auto pb-2"
      style={{ scrollbarWidth: "none" }}
    >
      {items.map((item) => (
        <VideoCard
          key={item.id}
          item={item}
          onPlay={onPlay}
          isFav={favIds?.has(item.id)}
          onFav={onFav}
        />
      ))}
    </div>
  </div>
);

export default function VideoHomePage() {
  const { data: user } = useStreamyUser();
  const [modal, setModal] = useState(null);
  const qc = useQueryClient();

  const { data: videoData, isLoading } = useQuery({
    queryKey: ["stream-video"],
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

  const videos = videoData?.media || [];
  const favIds = new Set((favData?.favorites || []).map((f) => f.media_id));
  const onFav = user ? (id) => favMutation.mutate(id) : null;

  const hero = videos[0];
  const featured = videos.slice(1, 9);
  const recent = videos.slice(9, 17);

  return (
    <div style={{ fontFamily: FONT }}>
      {modal && (
        <VideoModal item={modal} user={user} onClose={() => setModal(null)} />
      )}

      {/* Hero Banner */}
      {isLoading ? (
        <div
          className="h-[75vh] bg-[#0f0f0f] mb-8"
          style={{ animation: "vSkPulse 2s ease-in-out infinite" }}
        />
      ) : hero ? (
        <section className="relative h-[78vh] flex items-end pb-16 overflow-hidden mb-10">
          <div className="absolute inset-0 z-0">
            <div className="absolute inset-0 bg-gradient-to-r from-[#141414] via-[#141414]/60 to-transparent z-10" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-[#141414]/10 z-10" />
            <img
              src={
                hero.thumbnail_url ||
                "https://images.unsplash.com/photo-1578022761797-b8636ac1773c?w=1400&h=800&fit=crop"
              }
              alt="Hero"
              className="w-full h-full object-cover"
            />
          </div>
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
            className="relative z-20 px-8 max-w-xl"
          >
            {hero.category && (
              <p
                className="text-[10px] font-bold text-[#E50914] uppercase tracking-widest mb-3"
                style={{ fontFamily: FONT }}
              >
                {hero.category}
              </p>
            )}
            <h1
              className="text-5xl font-bold text-white mb-3 leading-tight"
              style={{ fontFamily: FONT, letterSpacing: "-0.04em" }}
            >
              {hero.title}
            </h1>
            <p
              className="text-sm text-[#888] mb-6 leading-relaxed"
              style={{ fontFamily: FONT }}
            >
              {hero.description ||
                `Directed by ${hero.uploader_name || "Streamy"}`}
            </p>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setModal(hero)}
                className="flex items-center gap-2.5 bg-white text-black px-6 py-2.5 rounded-lg font-bold text-sm hover:bg-[#e0e0e0] transition-all"
                style={{ fontFamily: FONT }}
              >
                <Play size={18} fill="currentColor" /> Play
              </button>
              <button
                onClick={() => setModal(hero)}
                className="flex items-center gap-2.5 bg-white/10 text-white px-6 py-2.5 rounded-lg font-semibold text-sm backdrop-blur-md hover:bg-white/15 transition-all border border-white/10"
                style={{ fontFamily: FONT }}
              >
                <Info size={18} /> More Info
              </button>
            </div>
          </motion.div>
        </section>
      ) : (
        <div className="h-56 flex flex-col items-center justify-center border-b border-[#1f1f1f] mb-8 gap-3">
          <div className="w-16 h-16 rounded-full bg-[#111] border border-[#1a1a1a] flex items-center justify-center">
            <Tv size={26} className="text-[#222]" />
          </div>
          <p
            className="text-sm text-[#333] font-semibold"
            style={{ fontFamily: FONT }}
          >
            No videos yet — seed demo data from admin panel.
          </p>
        </div>
      )}

      {/* Content Rows */}
      {isLoading ? (
        <div className="px-8 mb-10">
          <div
            className="h-5 w-40 bg-[#1a1a1a] rounded mb-4"
            style={{ animation: "vSkPulse 2s infinite" }}
          />
          <div className="flex gap-4 overflow-hidden">
            {[...Array(4)].map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        </div>
      ) : (
        <>
          {featured.length > 0 && (
            <Row
              title="Featured Videos"
              items={featured}
              onPlay={setModal}
              favIds={favIds}
              onFav={onFav}
              href="/stream/video/library"
            />
          )}
          {recent.length > 0 && (
            <Row
              title="Recently Added"
              items={recent}
              onPlay={setModal}
              favIds={favIds}
              onFav={onFav}
            />
          )}
          {videos.length > 16 && (
            <Row
              title="More to Watch"
              items={videos.slice(17, 25)}
              onPlay={setModal}
              favIds={favIds}
              onFav={onFav}
              href="/stream/video/library"
            />
          )}
        </>
      )}
    </div>
  );
}
