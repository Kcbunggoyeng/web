"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Play, Pause, Heart, Music, ChevronRight, Clock } from "lucide-react";
import { usePlayer } from "@/app/components/PlayerContext";
import useStreamyUser from "@/hooks/useStreamyUser";
import AddToPlaylist from "@/app/components/AddToPlaylist";

const FONT = "'Poppins', sans-serif";
const CATEGORIES = [
  "All",
  "Pop",
  "Hip-Hop",
  "Electronic",
  "Jazz",
  "Classical",
  "R&B",
  "Rock",
  "Lo-fi",
];

const formatDuration = (secs) => {
  if (!secs) return null;
  const m = Math.floor(secs / 60);
  const s = String(secs % 60).padStart(2, "0");
  return `${m}:${s}`;
};

const EqBars = () => (
  <div className="flex gap-0.5 items-end h-4">
    {[3, 6, 4].map((h, i) => (
      <div
        key={i}
        className="w-0.5 bg-[#E50914] rounded-full"
        style={{
          height: `${h}px`,
          animation: `eq${i} 0.6s ease-in-out infinite alternate`,
        }}
      />
    ))}
    <style jsx global>{`
      @keyframes eq0{from{height:3px}to{height:10px}}
      @keyframes eq1{from{height:6px}to{height:14px}}
      @keyframes eq2{from{height:4px}to{height:8px}}
      @keyframes skPulse{0%,100%{opacity:.35}50%{opacity:.7}}
    `}</style>
  </div>
);

// --- Skeleton ---
const SkeletonCard = () => (
  <div className="bg-[#0f0f0f] rounded-xl overflow-hidden border border-[#161616]">
    <div
      className="aspect-square bg-[#161616]"
      style={{ animation: "skPulse 2s ease-in-out infinite" }}
    />
    <div className="p-3 space-y-2">
      <div
        className="h-3 bg-[#161616] rounded"
        style={{ animation: "skPulse 2s ease-in-out infinite", width: "70%" }}
      />
      <div
        className="h-2.5 bg-[#161616] rounded"
        style={{ animation: "skPulse 2s ease-in-out infinite", width: "45%" }}
      />
    </div>
  </div>
);

// --- Featured Hero Card (2 cols wide) ---
const FeaturedCard = ({ item, onPlay, isCurrent, isPlaying }) => (
  <motion.div
    whileHover={{ scale: 1.01 }}
    className="col-span-2 relative rounded-2xl overflow-hidden cursor-pointer group"
    style={{ minHeight: 240 }}
    onClick={() => onPlay(item)}
  >
    <img
      src={
        item.thumbnail_url ||
        "https://images.unsplash.com/photo-1493225255756-d9584f8606e9?w=600&h=400&fit=crop"
      }
      alt={item.title}
      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
    />
    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-transparent" />
    <div className="absolute bottom-0 left-0 right-0 p-5">
      <p
        className="text-[9px] font-bold text-[#E50914] uppercase tracking-widest mb-1.5"
        style={{ fontFamily: FONT }}
      >
        Featured
      </p>
      <h3
        className="text-xl font-bold text-white mb-0.5 leading-tight"
        style={{ fontFamily: FONT, letterSpacing: "-0.03em" }}
      >
        {item.title}
      </h3>
      <p className="text-xs text-[#888] mb-4" style={{ fontFamily: FONT }}>
        {item.uploader_name}
        {item.category ? ` · ${item.category}` : ""}
      </p>
      <div
        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12px] font-semibold transition-all ${isCurrent && isPlaying ? "bg-white/15 text-white" : "bg-[#E50914] text-white hover:bg-[#f40a16]"}`}
        style={{ fontFamily: FONT }}
      >
        {isCurrent && isPlaying ? (
          <>
            <Pause size={13} fill="white" /> Now Playing
          </>
        ) : (
          <>
            <Play size={13} fill="white" className="ml-0.5" /> Play
          </>
        )}
      </div>
    </div>
  </motion.div>
);

// --- Standard Grid Card ---
const TrackCard = ({ item, onPlay, isCurrent, isPlaying, isFav, onFav }) => (
  <motion.div
    whileHover={{ y: -2 }}
    className={`bg-[#0f0f0f] rounded-xl overflow-hidden cursor-pointer group border transition-all ${isCurrent ? "border-[#E50914]/30" : "border-transparent hover:border-[#1a1a1a]"}`}
    onClick={() => onPlay(item)}
  >
    <div className="aspect-square relative overflow-hidden bg-[#0a0a0a]">
      <img
        src={
          item.thumbnail_url ||
          "https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=280&h=280&fit=crop"
        }
        alt={item.title}
        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
      />
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center">
        <div className="w-10 h-10 bg-[#E50914] rounded-full flex items-center justify-center shadow-xl opacity-0 group-hover:opacity-100 scale-90 group-hover:scale-100 transition-all duration-200">
          {isCurrent && isPlaying ? (
            <Pause size={16} fill="white" className="text-white" />
          ) : (
            <Play size={16} fill="white" className="text-white ml-0.5" />
          )}
        </div>
      </div>
      {isCurrent && isPlaying && (
        <div className="absolute bottom-2 right-2">
          <EqBars />
        </div>
      )}
    </div>
    <div className="p-3 flex items-start justify-between gap-1.5">
      <div className="min-w-0 flex-1">
        <p
          className={`text-[13px] font-semibold truncate ${isCurrent ? "text-[#E50914]" : "text-white"}`}
          style={{ fontFamily: FONT }}
        >
          {item.title}
        </p>
        <p
          className="text-[11px] text-[#444] truncate mt-0.5"
          style={{ fontFamily: FONT }}
        >
          {item.uploader_name || "Unknown"}
          {item.category ? ` · ${item.category}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-1.5 flex-shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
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
                  : "text-[#333] hover:text-[#E50914] transition-colors"
              }
              fill={isFav ? "#E50914" : "none"}
            />
          </button>
        )}
      </div>
    </div>
  </motion.div>
);

// --- Compact track row ---
const TrackRow = ({
  item,
  index,
  onPlay,
  isCurrent,
  isPlaying,
  isFav,
  onFav,
}) => {
  const dur = formatDuration(item.duration);
  return (
    <div
      onClick={() => onPlay(item)}
      className={`flex items-center gap-4 px-4 py-3 rounded-xl cursor-pointer group transition-all ${isCurrent ? "bg-white/4" : "hover:bg-white/3"}`}
    >
      <span className="text-[11px] text-[#2a2a2a] w-5 text-right flex-shrink-0 tabular-nums group-hover:text-[#444]">
        {isCurrent && isPlaying ? (
          <Pause size={10} className="text-[#E50914] ml-auto" />
        ) : isCurrent ? (
          <Play size={10} className="text-[#E50914] ml-auto" />
        ) : (
          index + 1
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
          className="text-[11px] text-[#444] truncate"
          style={{ fontFamily: FONT }}
        >
          {item.uploader_name || "Unknown"}
          {item.category ? ` · ${item.category}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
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
      {dur && (
        <span className="text-[11px] text-[#2a2a2a] tabular-nums flex-shrink-0 ml-1">
          {dur}
        </span>
      )}
    </div>
  );
};

const SectionHeader = ({ title, href }) => (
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
        className="text-[11px] font-semibold text-[#444] hover:text-white transition-colors flex items-center gap-0.5"
        style={{ fontFamily: FONT }}
      >
        See all <ChevronRight size={12} />
      </a>
    )}
  </div>
);

export default function MusicHomePage() {
  const { data: user } = useStreamyUser();
  const { playTrack, currentTrack, isPlaying, togglePlay } = usePlayer();
  const [category, setCategory] = useState("All");
  const qc = useQueryClient();

  const { data: musicData, isLoading } = useQuery({
    queryKey: ["stream-music", category],
    queryFn: async () => {
      const params = new URLSearchParams({ type: "music", limit: "40" });
      if (category !== "All") params.append("search", category);
      const res = await fetch(`/api/media?${params}`);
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

  const music = musicData?.media || [];
  const favIds = new Set((favData?.favorites || []).map((f) => f.media_id));
  const onFav = user ? (id) => favMutation.mutate(id) : null;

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

  const featured = music[0];
  const gridTracks = music.slice(1, 7);
  const freshPicks = music.slice(7, 13);
  const listTracks = music.slice(13, 27);

  return (
    <div className="px-6 py-6 space-y-10" style={{ fontFamily: FONT }}>
      {/* Category Chips */}
      <div className="flex gap-2 flex-wrap">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold transition-all duration-150 ${
              category === cat
                ? "bg-white text-black"
                : "bg-[#111] text-[#555] hover:text-white hover:bg-[#181818] border border-[#181818]"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
          {[...Array(6)].map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : music.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-20 h-20 rounded-full bg-[#0f0f0f] border border-[#1a1a1a] flex items-center justify-center mb-5">
            <Music size={30} className="text-[#222]" />
          </div>
          <h3
            className="text-lg font-bold text-white mb-2"
            style={{ letterSpacing: "-0.02em" }}
          >
            No tracks yet
          </h3>
          <p className="text-sm text-[#444] max-w-xs">
            Tracks appear here once creators upload and get approved.
          </p>
        </div>
      ) : (
        <>
          {/* Trending section — editorial grid */}
          <section>
            <SectionHeader title="Trending Now" href="/stream/music/library" />
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
              {featured && (
                <FeaturedCard
                  item={featured}
                  onPlay={handlePlay}
                  isCurrent={currentTrack?.id === featured.id}
                  isPlaying={isPlaying}
                />
              )}
              {gridTracks.map((item) => (
                <TrackCard
                  key={item.id}
                  item={item}
                  onPlay={handlePlay}
                  isCurrent={currentTrack?.id === item.id}
                  isPlaying={isPlaying}
                  isFav={favIds.has(item.id)}
                  onFav={onFav}
                />
              ))}
            </div>
          </section>

          {/* Fresh Picks */}
          {freshPicks.length > 0 && (
            <section>
              <SectionHeader title="Fresh Picks" href="/stream/music/library" />
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
                {freshPicks.map((item) => (
                  <TrackCard
                    key={item.id}
                    item={item}
                    onPlay={handlePlay}
                    isCurrent={currentTrack?.id === item.id}
                    isPlaying={isPlaying}
                    isFav={favIds.has(item.id)}
                    onFav={onFav}
                  />
                ))}
              </div>
            </section>
          )}

          {/* Track List */}
          {listTracks.length > 0 && (
            <section>
              <SectionHeader title="All Tracks" href="/stream/music/library" />
              <div className="bg-[#0a0a0a] rounded-2xl border border-[#111] overflow-hidden divide-y divide-[#111]">
                {listTracks.map((item, i) => (
                  <TrackRow
                    key={item.id}
                    item={item}
                    index={i}
                    onPlay={handlePlay}
                    isCurrent={currentTrack?.id === item.id}
                    isPlaying={isPlaying}
                    isFav={favIds.has(item.id)}
                    onFav={onFav}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
