"use client";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart2,
  TrendingUp,
  Music2,
  Film,
  CheckCircle,
  Clock,
  AlertCircle,
} from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";

const FONT = "'Poppins', sans-serif";

const StatBlock = ({ icon: Icon, label, value, sub, color }) => (
  <div className="bg-[#0f0f0f] border border-[#161616] rounded-2xl p-5">
    <div className="flex items-center justify-between mb-3">
      <span
        className="text-[9px] font-bold text-[#252525] uppercase tracking-[0.15em]"
        style={{ fontFamily: FONT }}
      >
        {label}
      </span>
      <div
        className="w-8 h-8 rounded-xl flex items-center justify-center"
        style={{ backgroundColor: `${color}12` }}
      >
        <Icon size={15} style={{ color }} />
      </div>
    </div>
    <p
      className="text-2xl font-bold text-white mb-0.5"
      style={{ fontFamily: FONT, letterSpacing: "-0.03em" }}
    >
      {value}
    </p>
    {sub && (
      <p className="text-[11px] text-[#2a2a2a]" style={{ fontFamily: FONT }}>
        {sub}
      </p>
    )}
  </div>
);

export default function AnalyticsPage() {
  const { data: user } = useStreamyUser();

  const { data: mediaData, isLoading } = useQuery({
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
      <div className="p-20 text-center" style={{ fontFamily: FONT }}>
        <AlertCircle size={40} className="mx-auto text-[#E50914] mb-4" />
        <h2
          className="text-xl font-bold text-white mb-3"
          style={{ letterSpacing: "-0.03em" }}
        >
          Creator Access Required
        </h2>
        <a
          href="/subscription"
          className="inline-block bg-[#E50914] text-white px-7 py-2.5 rounded-xl font-semibold text-sm"
        >
          View Plans
        </a>
      </div>
    );
  }

  const uploads = mediaData?.media || [];
  const approved = uploads.filter((m) => m.status === "approved");
  const pending = uploads.filter((m) => m.status === "pending");
  const musics = uploads.filter((m) => m.type === "music");
  const videos = uploads.filter((m) => m.type === "video");

  return (
    <div className="p-7 max-w-5xl mx-auto" style={{ fontFamily: FONT }}>
      <div className="flex items-center gap-3 mb-8">
        <BarChart2 size={20} className="text-[#E50914]" />
        <div>
          <h1
            className="text-3xl font-bold text-white"
            style={{ letterSpacing: "-0.04em" }}
          >
            Analytics
          </h1>
          <p className="text-[#2a2a2a] text-[12px] mt-0.5">
            Your content performance overview
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        <StatBlock
          icon={TrendingUp}
          label="Total Uploads"
          value={uploads.length}
          sub={`${musics.length} music · ${videos.length} video`}
          color="#3b82f6"
        />
        <StatBlock
          icon={CheckCircle}
          label="Approved"
          value={approved.length}
          sub="Published & visible"
          color="#22c55e"
        />
        <StatBlock
          icon={Clock}
          label="Pending Review"
          value={pending.length}
          sub="Awaiting admin"
          color="#f59e0b"
        />
        <StatBlock
          icon={Music2}
          label="Music Tracks"
          value={musics.length}
          sub={`${videos.length} videos`}
          color="#E50914"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Upload timeline */}
        <div className="bg-[#0a0a0a] border border-[#111] rounded-2xl p-5">
          <h2 className="text-[9px] font-bold text-[#252525] uppercase tracking-[0.15em] mb-5">
            Upload Timeline
          </h2>
          {uploads.length === 0 ? (
            <div
              className="py-12 text-center text-[#222] text-[12px]"
              style={{ fontFamily: FONT }}
            >
              No uploads yet
            </div>
          ) : (
            <div
              className="space-y-3 max-h-72 overflow-y-auto"
              style={{ scrollbarWidth: "none" }}
            >
              {uploads.slice(0, 15).map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-[#111] rounded-lg overflow-hidden flex-shrink-0 border border-[#181818]">
                    {item.thumbnail_url ? (
                      <img
                        src={item.thumbnail_url}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        {item.type === "music" ? (
                          <Music2 size={13} className="text-[#222]" />
                        ) : (
                          <Film size={13} className="text-[#222]" />
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-[12px] font-semibold text-white truncate"
                      style={{ fontFamily: FONT }}
                    >
                      {item.title}
                    </p>
                    <p
                      className="text-[10px] text-[#2a2a2a]"
                      style={{ fontFamily: FONT }}
                    >
                      {new Date(item.created_at).toLocaleDateString("id-ID")}
                    </p>
                  </div>
                  <div
                    className={`text-[8px] font-bold px-2 py-0.5 rounded uppercase tracking-widest ${item.status === "approved" ? "bg-green-500/8 text-green-500" : item.status === "pending" ? "bg-yellow-400/8 text-yellow-500" : "bg-[#E50914]/8 text-[#E50914]"}`}
                  >
                    {item.status}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Content distribution */}
        <div className="bg-[#0a0a0a] border border-[#111] rounded-2xl p-5">
          <h2 className="text-[9px] font-bold text-[#252525] uppercase tracking-[0.15em] mb-5">
            Content Distribution
          </h2>
          <div className="space-y-5">
            {[
              {
                label: "Music Tracks",
                value: musics.length,
                color: "#3b82f6",
                icon: Music2,
              },
              {
                label: "Video Content",
                value: videos.length,
                color: "#8b5cf6",
                icon: Film,
              },
              {
                label: "Approved",
                value: approved.length,
                color: "#22c55e",
                icon: CheckCircle,
              },
              {
                label: "Pending Review",
                value: pending.length,
                color: "#f59e0b",
                icon: Clock,
              },
            ].map((d, i) => {
              const pct =
                uploads.length > 0
                  ? Math.round((d.value / uploads.length) * 100)
                  : 0;
              return (
                <div key={i}>
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2">
                      <d.icon size={12} style={{ color: d.color }} />
                      <span
                        className="text-[11px] text-[#555]"
                        style={{ fontFamily: FONT }}
                      >
                        {d.label}
                      </span>
                    </div>
                    <span
                      className="text-[11px] font-bold text-white"
                      style={{ fontFamily: FONT }}
                    >
                      {d.value} <span className="text-[#2a2a2a]">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#111] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: d.color,
                        transition: "width 0.6s ease",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-7 p-3.5 bg-[#0f0f0f] border border-[#161616] rounded-xl">
            <p
              className="text-[9px] font-bold text-[#1f1f1f] uppercase tracking-widest mb-1"
              style={{ fontFamily: FONT }}
            >
              Analytics Note
            </p>
            <p
              className="text-[11px] text-[#1f1f1f] leading-relaxed"
              style={{ fontFamily: FONT }}
            >
              Advanced analytics (play counts, listen time, geographic data)
              will be available in a future update.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
