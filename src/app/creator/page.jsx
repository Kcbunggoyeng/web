"use client";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  LayoutDashboard,
  Upload,
  Library,
  BarChart2,
  CreditCard,
  AlertCircle,
  CheckCircle,
  Clock,
  Film,
  Music2,
  ChevronRight,
} from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";

const FONT = "'Poppins', sans-serif";

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div className="bg-[#0f0f0f] border border-[#161616] rounded-2xl p-5">
    <div className="flex items-center justify-between mb-3">
      <p
        className="text-[9px] font-bold text-[#2a2a2a] uppercase tracking-[0.15em]"
        style={{ fontFamily: FONT }}
      >
        {label}
      </p>
      <div
        className="w-8 h-8 rounded-lg flex items-center justify-center"
        style={{ backgroundColor: `${color}15` }}
      >
        <Icon size={15} style={{ color }} />
      </div>
    </div>
    <p
      className="text-2xl font-bold text-white"
      style={{ fontFamily: FONT, letterSpacing: "-0.03em" }}
    >
      {value}
    </p>
  </div>
);

const QuickAction = ({ icon: Icon, label, description, href, color }) => (
  <a href={href}>
    <motion.div
      whileHover={{ x: 3 }}
      className="flex items-center gap-4 p-4 bg-[#0a0a0a] border border-[#161616] hover:border-[#222] rounded-xl transition-all group cursor-pointer"
    >
      <div
        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: `${color}12` }}
      >
        <Icon size={18} style={{ color }} />
      </div>
      <div className="flex-1 min-w-0">
        <p
          className="font-semibold text-white text-[13px]"
          style={{ fontFamily: FONT }}
        >
          {label}
        </p>
        <p
          className="text-[11px] text-[#333] mt-0.5 truncate"
          style={{ fontFamily: FONT }}
        >
          {description}
        </p>
      </div>
      <ChevronRight
        size={14}
        className="text-[#222] group-hover:text-[#333] transition-colors flex-shrink-0"
      />
    </motion.div>
  </a>
);

export default function CreatorDashboardPage() {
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

  const { data: subData } = useQuery({
    queryKey: ["my-subscription"],
    queryFn: async () => {
      const res = await fetch("/api/subscription");
      if (!res.ok) return { activeSub: null };
      return res.json();
    },
    enabled: !!user,
  });

  if (!user)
    return (
      <div
        className="p-20 text-center text-[#333]"
        style={{ fontFamily: FONT }}
      >
        Loading...
      </div>
    );

  if (user.role !== "creator" && user.role !== "admin") {
    return (
      <div className="p-20 text-center">
        <AlertCircle size={40} className="mx-auto text-[#E50914] mb-4" />
        <h2
          className="text-xl font-bold text-white mb-3"
          style={{ fontFamily: FONT, letterSpacing: "-0.03em" }}
        >
          Creator Access Required
        </h2>
        <p
          className="text-[#555] mb-6 max-w-xs mx-auto text-sm leading-relaxed"
          style={{ fontFamily: FONT }}
        >
          Subscribe to a Creator plan to unlock upload and publishing features.
        </p>
        <a
          href="/subscription"
          className="inline-block bg-[#E50914] text-white px-7 py-2.5 rounded-xl font-semibold text-sm"
          style={{ fontFamily: FONT }}
        >
          View Creator Plans
        </a>
      </div>
    );
  }

  const uploads = mediaData?.media || [];
  const approved = uploads.filter((m) => m.status === "approved");
  const pending = uploads.filter((m) => m.status === "pending");
  const rejected = uploads.filter((m) => m.status === "rejected");
  const musics = uploads.filter((m) => m.type === "music");
  const videos = uploads.filter((m) => m.type === "video");
  const activeSub = subData?.activeSub;
  const isSubActive =
    activeSub &&
    (!activeSub.end_date || new Date(activeSub.end_date) > new Date());

  return (
    <div className="p-7 max-w-6xl mx-auto" style={{ fontFamily: FONT }}>
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 mb-8">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <LayoutDashboard size={20} className="text-[#E50914]" />
            <h1
              className="text-3xl font-bold text-white"
              style={{ letterSpacing: "-0.04em" }}
            >
              Creator Studio
            </h1>
          </div>
          <p className="text-[#333] text-sm">
            Welcome back,{" "}
            <span className="text-[#666] font-semibold">{user.name}</span>
          </p>
        </div>
        {isSubActive ? (
          <div className="flex items-center gap-3 bg-green-500/8 border border-green-500/20 px-4 py-3 rounded-xl">
            <CheckCircle size={14} className="text-green-500" />
            <div>
              <p className="text-[11px] font-bold text-white uppercase tracking-wider">
                {activeSub.plan_name}
              </p>
              <p className="text-[10px] text-green-600">
                {activeSub.end_date
                  ? `Expires ${new Date(activeSub.end_date).toLocaleDateString("id-ID")}`
                  : "No expiry"}
              </p>
            </div>
          </div>
        ) : (
          <a
            href="/subscription"
            className="flex items-center gap-3 bg-[#E50914]/8 border border-[#E50914]/20 hover:bg-[#E50914]/12 px-4 py-3 rounded-xl transition-all"
          >
            <AlertCircle size={14} className="text-[#E50914]" />
            <div>
              <p className="text-[11px] font-bold text-[#E50914] uppercase tracking-wider">
                No Active Subscription
              </p>
              <p className="text-[10px] text-[#444]">
                Subscribe to upload content
              </p>
            </div>
          </a>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        <StatCard
          icon={Library}
          label="Total Uploads"
          value={uploads.length}
          color="#3b82f6"
        />
        <StatCard
          icon={CheckCircle}
          label="Approved"
          value={approved.length}
          color="#22c55e"
        />
        <StatCard
          icon={Clock}
          label="Pending"
          value={pending.length}
          color="#f59e0b"
        />
        <StatCard
          icon={Music2}
          label="Music Tracks"
          value={musics.length}
          color="#E50914"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="lg:col-span-1 space-y-2">
          <p className="text-[9px] font-bold text-[#252525] uppercase tracking-[0.15em] mb-3">
            Quick Actions
          </p>
          <QuickAction
            icon={Upload}
            label="Upload Content"
            description="Publish new music or video"
            href="/creator/upload"
            color="#3b82f6"
          />
          <QuickAction
            icon={Library}
            label="My Uploads"
            description={`${uploads.length} uploads · ${pending.length} pending`}
            href="/creator/uploads"
            color="#8b5cf6"
          />
          <QuickAction
            icon={BarChart2}
            label="Analytics"
            description="Track your performance"
            href="/creator/analytics"
            color="#22c55e"
          />
          <QuickAction
            icon={CreditCard}
            label="Subscription"
            description={
              isSubActive ? "Manage your plan" : "Subscribe to upload"
            }
            href="/subscription"
            color="#f59e0b"
          />
        </div>

        {/* Recent Uploads */}
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[9px] font-bold text-[#252525] uppercase tracking-[0.15em]">
              Recent Uploads
            </p>
            <a
              href="/creator/uploads"
              className="text-[10px] font-semibold text-[#E50914] hover:underline uppercase tracking-widest"
            >
              View All
            </a>
          </div>

          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-14 bg-[#0a0a0a] rounded-xl border border-[#161616]"
                  style={{ animation: "skPulse 2s infinite" }}
                />
              ))}
              <style jsx global>
                {`
                  @keyframes skPulse {
                    0%,
                    100% {
                      opacity: 0.35;
                    }
                    50% {
                      opacity: 0.65;
                    }
                  }
                `}
              </style>
            </div>
          ) : uploads.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 bg-[#0a0a0a] rounded-2xl border border-[#161616] text-center">
              <Upload size={28} className="text-[#222] mb-3" />
              <p
                className="text-[#333] font-semibold text-xs mb-3"
                style={{ fontFamily: FONT }}
              >
                No uploads yet
              </p>
              <a
                href="/creator/upload"
                className="bg-[#E50914] text-white px-5 py-2 rounded-lg font-semibold text-xs"
                style={{ fontFamily: FONT }}
              >
                Upload Now
              </a>
            </div>
          ) : (
            <div className="space-y-1.5">
              {uploads.slice(0, 8).map((item) => {
                const statusCfg = {
                  approved: {
                    color: "text-green-500",
                    bg: "bg-green-500/8",
                    border: "border-green-500/20",
                    label: "Approved",
                  },
                  pending: {
                    color: "text-yellow-500",
                    bg: "bg-yellow-500/8",
                    border: "border-yellow-500/20",
                    label: "Pending",
                  },
                  rejected: {
                    color: "text-[#E50914]",
                    bg: "bg-[#E50914]/8",
                    border: "border-[#E50914]/20",
                    label: "Rejected",
                  },
                };
                const sc = statusCfg[item.status] || statusCfg.pending;
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-3 bg-[#0a0a0a] border border-[#161616] hover:border-[#1f1f1f] rounded-xl transition-all"
                  >
                    <div className="w-9 h-9 bg-[#111] rounded-lg overflow-hidden flex-shrink-0">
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
                        className="text-[13px] font-semibold text-white truncate"
                        style={{ fontFamily: FONT }}
                      >
                        {item.title}
                      </p>
                      <p
                        className="text-[10px] text-[#333]"
                        style={{ fontFamily: FONT }}
                      >
                        {new Date(item.created_at).toLocaleDateString("id-ID")}{" "}
                        · {item.type}
                      </p>
                    </div>
                    <span
                      className={`text-[9px] font-bold px-2 py-0.5 rounded uppercase tracking-widest border ${sc.color} ${sc.bg} ${sc.border}`}
                    >
                      {sc.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
