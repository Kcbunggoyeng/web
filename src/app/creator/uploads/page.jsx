"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  Library,
  Music,
  Film,
  Clock,
  CheckCircle,
  AlertCircle,
  Search,
  Upload,
  Filter,
} from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";

const StatusBadge = ({ status }) => {
  const config = {
    approved: {
      label: "Approved",
      cls: "bg-green-500/10 text-green-400 border-green-500/20",
    },
    pending: {
      label: "Pending Review",
      cls: "bg-yellow-400/10 text-yellow-400 border-yellow-400/20",
    },
    rejected: {
      label: "Rejected",
      cls: "bg-[#E50914]/10 text-[#E50914] border-[#E50914]/20",
    },
  };
  const c = config[status] || config.pending;
  return (
    <span
      className={`text-[9px] font-black px-2.5 py-1 rounded-full border uppercase tracking-widest ${c.cls}`}
    >
      {c.label}
    </span>
  );
};

export default function MyUploadsPage() {
  const { data: user } = useStreamyUser();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["my-media"],
    queryFn: async () => {
      const res = await fetch("/api/creator/upload");
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!user && (user.role === "creator" || user.role === "admin"),
  });

  if (!user || (user.role !== "creator" && user.role !== "admin")) {
    return (
      <div className="p-20 text-center">
        <AlertCircle size={48} className="mx-auto text-[#E50914] mb-4" />
        <h2 className="text-2xl font-black text-white italic tracking-tighter uppercase mb-4">
          Creator Access Required
        </h2>
        <a
          href="/subscription"
          className="bg-[#E50914] text-white px-8 py-3 rounded-xl font-black text-sm"
        >
          View Plans
        </a>
      </div>
    );
  }

  const allMedia = data?.media || [];
  const filtered = allMedia.filter((m) => {
    const matchFilter =
      filter === "all" || m.status === filter || m.type === filter;
    const matchSearch =
      !search || m.title.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const counts = {
    all: allMedia.length,
    approved: allMedia.filter((m) => m.status === "approved").length,
    pending: allMedia.filter((m) => m.status === "pending").length,
    rejected: allMedia.filter((m) => m.status === "rejected").length,
    music: allMedia.filter((m) => m.type === "music").length,
    video: allMedia.filter((m) => m.type === "video").length,
  };

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-8">
        <div className="flex items-center gap-4">
          <Library size={28} className="text-[#E50914]" />
          <div>
            <h1 className="text-4xl font-black text-white italic tracking-tighter uppercase">
              My Uploads
            </h1>
            <p className="text-[#555] text-sm mt-0.5">
              {allMedia.length} total upload{allMedia.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>
        <a
          href="/creator/upload"
          className="flex items-center gap-2 bg-[#E50914] text-white px-6 py-3 rounded-xl font-black text-sm uppercase tracking-widest hover:bg-[#f40a16] transition-all shadow-[0_0_20px_rgba(229,9,20,0.2)]"
        >
          <Upload size={16} /> New Upload
        </a>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 mb-6">
        <div className="relative flex-1 min-w-48 max-w-sm">
          <Search
            size={14}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#444]"
          />
          <input
            type="text"
            placeholder="Search uploads..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-[#1a1a1a] border border-[#252525] focus:border-[#E50914] rounded-xl py-2.5 pl-9 pr-4 text-sm text-white outline-none transition-all placeholder-[#444]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {[
            { key: "all", label: `All (${counts.all})` },
            { key: "approved", label: `Approved (${counts.approved})` },
            { key: "pending", label: `Pending (${counts.pending})` },
            { key: "rejected", label: `Rejected (${counts.rejected})` },
            { key: "music", label: `Music (${counts.music})` },
            { key: "video", label: `Video (${counts.video})` },
          ].map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest transition-all ${filter === f.key ? "bg-[#E50914] text-white" : "bg-[#1a1a1a] text-[#555] border border-[#252525] hover:border-[#444]"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-20 bg-[#1a1a1a] rounded-xl border border-[#252525]"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 bg-[#1a1a1a] rounded-2xl border border-[#252525] text-center">
          <Library size={48} className="text-[#333] mb-5" />
          <h2 className="text-xl font-black text-white italic tracking-tighter uppercase mb-2">
            No Uploads Found
          </h2>
          <p className="text-[#555] text-sm max-w-sm mb-8">
            {search
              ? `No results for "${search}"`
              : filter !== "all"
                ? `No ${filter} uploads`
                : "Start by uploading your first track or video."}
          </p>
          <a
            href="/creator/upload"
            className="bg-[#E50914] text-white px-6 py-3 rounded-xl font-black text-sm"
          >
            Upload Content
          </a>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.03 }}
              className="flex items-center gap-5 p-4 bg-[#1a1a1a] border border-[#252525] hover:border-[#333] rounded-2xl transition-all group"
            >
              {/* Thumbnail */}
              <div className="w-14 h-14 rounded-xl bg-[#111] overflow-hidden flex-shrink-0 border border-[#1f1f1f]">
                {item.thumbnail_url ? (
                  <img
                    src={item.thumbnail_url}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    {item.type === "music" ? (
                      <Music size={18} className="text-[#333]" />
                    ) : (
                      <Film size={18} className="text-[#333]" />
                    )}
                  </div>
                )}
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0">
                <p className="font-bold text-white text-sm truncate mb-0.5">
                  {item.title}
                </p>
                <div className="flex items-center gap-3 text-xs text-[#555]">
                  <span className="flex items-center gap-1">
                    {item.type === "music" ? (
                      <Music size={10} />
                    ) : (
                      <Film size={10} />
                    )}
                    {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                  </span>
                  <span className="text-[#333]">·</span>
                  <span className="flex items-center gap-1">
                    <Clock size={10} />
                    {new Date(item.created_at).toLocaleDateString("id-ID")}
                  </span>
                </div>
              </div>

              {/* Status */}
              <StatusBadge status={item.status} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
