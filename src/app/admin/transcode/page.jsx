"use client";
/**
 * STREAMY — Transcoding Queue Monitor
 * Admin > Transcoding
 *
 * Shows: queued, processing, completed, failed jobs
 * Actions: retry failed jobs, view job details
 */
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  RefreshCw,
  Cpu,
  CheckCircle2,
  Clock,
  AlertTriangle,
  RotateCcw,
  Film,
  Music2,
  Zap,
  Lock,
} from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";

const FONT = "'Inter', system-ui, sans-serif";
const BG = "#0B0B0F";
const SURF = "#15151B";
const CARD = "#1D1D25";

const STATUS_CFG = {
  queued: {
    color: "#3b82f6",
    bg: "rgba(59,130,246,0.08)",
    dot: "#3b82f6",
    label: "Queued",
  },
  processing: {
    color: "#F5B700",
    bg: "rgba(245,183,0,0.08)",
    dot: "#F5B700",
    label: "Processing",
  },
  completed: {
    color: "#3DDC97",
    bg: "rgba(61,220,151,0.08)",
    dot: "#3DDC97",
    label: "Completed",
  },
  failed: {
    color: "#FF5A5F",
    bg: "rgba(255,90,95,0.08)",
    dot: "#FF5A5F",
    label: "Failed",
  },
  dead: {
    color: "#7A7A89",
    bg: "rgba(122,122,137,0.08)",
    dot: "#7A7A89",
    label: "Dead",
  },
};

const StatPill = ({ icon: Icon, label, value, color }) => (
  <div
    style={{
      background: CARD,
      border: `1px solid rgba(255,255,255,0.05)`,
      borderRadius: 16,
      padding: "18px 22px",
      display: "flex",
      flexDirection: "column",
      gap: 8,
    }}
  >
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
      }}
    >
      <p
        style={{
          fontSize: 9,
          fontWeight: 800,
          color: "#7A7A89",
          letterSpacing: "0.15em",
          textTransform: "uppercase",
          fontFamily: FONT,
        }}
      >
        {label}
      </p>
      <Icon size={13} style={{ color }} />
    </div>
    <p
      style={{
        fontSize: 28,
        fontWeight: 800,
        color: "#FFFFFF",
        fontFamily: FONT,
        letterSpacing: "-0.04em",
      }}
    >
      {value ?? 0}
    </p>
  </div>
);

const JobRow = ({ job, onRetry, isRetrying }) => {
  const cfg = STATUS_CFG[job.status] || STATUS_CFG.failed;
  const typeIcon = job.media_type === "video" ? Film : Music2;
  const Icon = typeIcon;
  const dur =
    job.started_at && job.completed_at
      ? `${Math.round((new Date(job.completed_at) - new Date(job.started_at)) / 1000)}s`
      : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "14px 20px",
        borderBottom: "1px solid rgba(255,255,255,0.03)",
        transition: "background 0.15s",
      }}
      className="hover:bg-white/1"
    >
      {/* Type icon */}
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "rgba(255,255,255,0.04)",
          flexShrink: 0,
        }}
      >
        <Icon size={14} style={{ color: "#7A7A89" }} />
      </div>

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p
          style={{
            fontSize: 13,
            fontWeight: 600,
            color: "#FFFFFF",
            fontFamily: FONT,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {job.media_title || `Media #${job.media_id}`}
        </p>
        <p
          style={{
            fontSize: 10,
            color: "#7A7A89",
            fontFamily: FONT,
            marginTop: 2,
          }}
        >
          {job.uploader_name && `By ${job.uploader_name} · `}
          Job #{job.id} · {job.attempts || 0}/{job.max_attempts || 5} attempts
          {dur && ` · Took ${dur}`}
        </p>
        {job.error_message && (
          <p
            style={{
              fontSize: 10,
              color: "#FF5A5F",
              fontFamily: FONT,
              marginTop: 2,
            }}
          >
            {job.error_message.slice(0, 80)}
          </p>
        )}
      </div>

      {/* Time */}
      <div style={{ textAlign: "right", flexShrink: 0, minWidth: 110 }}>
        <p style={{ fontSize: 10, color: "#7A7A89", fontFamily: FONT }}>
          {new Date(job.queued_at).toLocaleString("en-GB", {
            hour12: false,
            hour: "2-digit",
            minute: "2-digit",
          })}
        </p>
        <p
          style={{ fontSize: 9, color: "#444", fontFamily: FONT, marginTop: 1 }}
        >
          {new Date(job.queued_at).toLocaleDateString("en-GB")}
        </p>
      </div>

      {/* Status badge */}
      <div
        style={{
          background: cfg.bg,
          border: `1px solid ${cfg.color}22`,
          borderRadius: 8,
          padding: "4px 10px",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          <div
            style={{
              width: 5,
              height: 5,
              borderRadius: "50%",
              background: cfg.dot,
            }}
          />
          <p
            style={{
              fontSize: 9,
              fontWeight: 700,
              color: cfg.color,
              fontFamily: FONT,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
            }}
          >
            {cfg.label}
          </p>
        </div>
      </div>

      {/* Retry button for failed/dead */}
      {(job.status === "failed" || job.status === "dead") && (
        <button
          onClick={() => onRetry(job.id)}
          disabled={isRetrying}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 5,
            background: "rgba(245,183,0,0.1)",
            border: "1px solid rgba(245,183,0,0.2)",
            borderRadius: 8,
            padding: "6px 12px",
            color: "#F5B700",
            fontSize: 11,
            fontWeight: 700,
            fontFamily: FONT,
            cursor: "pointer",
            opacity: isRetrying ? 0.5 : 1,
            transition: "all 0.15s",
          }}
        >
          <RotateCcw size={11} />
          Retry
        </button>
      )}

      {/* Spinner for processing */}
      {job.status === "processing" && (
        <RefreshCw
          size={13}
          style={{
            color: "#F5B700",
            flexShrink: 0,
            animation: "spin 2s linear infinite",
          }}
        />
      )}
    </motion.div>
  );
};

export default function TranscodeMonitorPage() {
  const { data: user } = useStreamyUser();
  const [filter, setFilter] = useState("all");
  const qc = useQueryClient();

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["transcode-jobs", filter],
    queryFn: async () => {
      const p = filter !== "all" ? `?status=${filter}` : "";
      const res = await fetch(`/api/transcode/queue${p}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    refetchInterval: 8000,
    enabled: !!user && user.role === "admin",
  });

  const retryMutation = useMutation({
    mutationFn: async (jobId) => {
      const res = await fetch("/api/transcode/queue", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-worker-secret": "admin-ui-retry",
        },
        body: JSON.stringify({ action: "retry", jobId }),
      });
      return res.json();
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["transcode-jobs"] }),
  });

  if (!user || user.role !== "admin") {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "60vh",
        }}
      >
        <Lock size={32} style={{ color: "#E50914", marginBottom: 16 }} />
        <p style={{ color: "#7A7A89", fontFamily: FONT, fontSize: 14 }}>
          Admin access required
        </p>
      </div>
    );
  }

  const stats = data?.stats;
  const jobs = data?.jobs || [];
  const filteredJobs =
    filter === "all" ? jobs : jobs.filter((j) => j.status === filter);

  const FILTERS = [
    "all",
    "queued",
    "processing",
    "completed",
    "failed",
    "dead",
  ];

  return (
    <div
      style={{
        padding: "32px 28px",
        maxWidth: 1000,
        margin: "0 auto",
        fontFamily: FONT,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 28,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 40,
              height: 40,
              background: "rgba(245,183,0,0.1)",
              border: "1px solid rgba(245,183,0,0.2)",
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Cpu size={18} style={{ color: "#F5B700" }} />
          </div>
          <div>
            <h1
              style={{
                fontSize: 22,
                fontWeight: 800,
                color: "#FFFFFF",
                letterSpacing: "-0.03em",
                margin: 0,
              }}
            >
              Transcoding Queue
            </h1>
            <p
              style={{
                fontSize: 10,
                color: "#7A7A89",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                fontWeight: 700,
                margin: "4px 0 0 0",
              }}
            >
              Media Processing Pipeline · DB-backed Job Queue
            </p>
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "6px 12px",
              background: "rgba(61,220,151,0.06)",
              border: "1px solid rgba(61,220,151,0.15)",
              borderRadius: 8,
            }}
          >
            <div
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "#3DDC97",
              }}
            />
            <span
              style={{
                fontSize: 10,
                fontWeight: 700,
                color: "#3DDC97",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              Pipeline Active
            </span>
          </div>
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 16px",
              background: CARD,
              border: "1px solid rgba(255,255,255,0.06)",
              borderRadius: 10,
              color: "#7A7A89",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              opacity: isFetching ? 0.5 : 1,
            }}
          >
            <RefreshCw
              size={12}
              style={{
                ...(isFetching ? { animation: "spin 1s linear infinite" } : {}),
              }}
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Worker Architecture Note */}
      <div
        style={{
          background: "rgba(59,130,246,0.05)",
          border: "1px solid rgba(59,130,246,0.15)",
          borderRadius: 12,
          padding: "14px 18px",
          marginBottom: 24,
          display: "flex",
          alignItems: "center",
          gap: 12,
        }}
      >
        <Zap size={14} style={{ color: "#3b82f6", flexShrink: 0 }} />
        <p
          style={{ fontSize: 11, color: "#7A7A89", margin: 0, lineHeight: 1.6 }}
        >
          <strong style={{ color: "#B8B8C5" }}>Worker required:</strong> Run{" "}
          <code
            style={{
              background: "rgba(255,255,255,0.06)",
              padding: "1px 6px",
              borderRadius: 4,
              color: "#3b82f6",
            }}
          >
            node workers/transcode.worker.js
          </code>{" "}
          on your infrastructure to process queued jobs. This dashboard monitors
          the DB-backed queue in real time.
        </p>
      </div>

      {/* Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(5, 1fr)",
          gap: 10,
          marginBottom: 24,
        }}
      >
        <StatPill
          icon={Clock}
          label="Queued"
          value={stats?.queued}
          color="#3b82f6"
        />
        <StatPill
          icon={RefreshCw}
          label="Processing"
          value={stats?.processing}
          color="#F5B700"
        />
        <StatPill
          icon={CheckCircle2}
          label="Completed"
          value={stats?.completed}
          color="#3DDC97"
        />
        <StatPill
          icon={AlertTriangle}
          label="Failed"
          value={stats?.failed}
          color="#FF5A5F"
        />
        <StatPill
          icon={AlertTriangle}
          label="Dead Letter"
          value={stats?.dead}
          color="#7A7A89"
        />
      </div>

      {/* Filters */}
      <div
        style={{ display: "flex", gap: 8, marginBottom: 16, flexWrap: "wrap" }}
      >
        {FILTERS.map((f) => {
          const cfg = STATUS_CFG[f] || { color: "#FFFFFF" };
          const isActive = filter === f;
          return (
            <button
              key={f}
              onClick={() => setFilter(f)}
              style={{
                padding: "6px 14px",
                borderRadius: 8,
                border: `1px solid ${isActive ? (f === "all" ? "#E50914" : cfg.color) : "rgba(255,255,255,0.06)"}`,
                background: isActive
                  ? f === "all"
                    ? "rgba(229,9,20,0.12)"
                    : cfg.bg
                  : "transparent",
                color: isActive
                  ? f === "all"
                    ? "#E50914"
                    : cfg.color
                  : "#7A7A89",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
                letterSpacing: "0.05em",
                textTransform: "capitalize",
                transition: "all 0.15s",
              }}
            >
              {f === "all"
                ? "All Jobs"
                : f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          );
        })}
      </div>

      {/* Job list */}
      <div
        style={{
          background: SURF,
          border: "1px solid rgba(255,255,255,0.04)",
          borderRadius: 16,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "14px 20px",
            borderBottom: "1px solid rgba(255,255,255,0.04)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <p
            style={{
              fontSize: 11,
              fontWeight: 700,
              color: "#7A7A89",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              margin: 0,
            }}
          >
            Jobs
          </p>
          <p style={{ fontSize: 10, color: "#444", margin: 0 }}>
            {filteredJobs.length} records
          </p>
        </div>

        {isLoading ? (
          <div style={{ padding: 24 }}>
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                style={{
                  height: 64,
                  background: CARD,
                  borderRadius: 10,
                  marginBottom: 8,
                  opacity: 0.5,
                }}
              />
            ))}
          </div>
        ) : filteredJobs.length === 0 ? (
          <div style={{ padding: "60px 20px", textAlign: "center" }}>
            <Cpu
              size={32}
              style={{ color: "#1D1D25", margin: "0 auto 12px" }}
            />
            <p
              style={{
                fontSize: 13,
                color: "#7A7A89",
                fontFamily: FONT,
                margin: "0 0 6px",
              }}
            >
              No jobs found
            </p>
            <p style={{ fontSize: 11, color: "#444", fontFamily: FONT }}>
              {filter === "all"
                ? "Queue is empty — jobs appear when creators upload media."
                : `No ${filter} jobs`}
            </p>
          </div>
        ) : (
          <div>
            {filteredJobs.map((job) => (
              <JobRow
                key={job.id}
                job={job}
                onRetry={(id) => retryMutation.mutate(id)}
                isRetrying={retryMutation.isPending}
              />
            ))}
          </div>
        )}
      </div>

      <style
        jsx
        global
      >{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
