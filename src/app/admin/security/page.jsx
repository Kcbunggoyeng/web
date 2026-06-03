"use client";
import { useState, useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion, AnimatePresence } from "motion/react";
import {
  Shield,
  AlertTriangle,
  Activity,
  Lock,
  RefreshCw,
  MonitorOff,
  Server,
  Cpu,
  UserX,
  Radio,
  WifiOff,
  Ban,
  Filter,
} from "lucide-react";
import useStreamyUser from "@/hooks/useStreamyUser";

const FONT = "'Inter', system-ui, sans-serif";
const CARD = "#1D1D25";
const SURF = "#15151B";

const SEV = {
  info: { dot: "#3b82f6", text: "#3b82f6", bg: "rgba(59,130,246,0.07)" },
  warn: { dot: "#F5B700", text: "#F5B700", bg: "rgba(245,183,0,0.07)" },
  error: { dot: "#FF5A5F", text: "#FF5A5F", bg: "rgba(255,90,95,0.07)" },
  critical: { dot: "#E50914", text: "#E50914", bg: "rgba(229,9,20,0.09)" },
};

const LiveBadge = ({ connected }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 6,
      padding: "5px 11px",
      background: connected
        ? "rgba(61,220,151,0.06)"
        : "rgba(122,122,137,0.06)",
      border: `1px solid ${connected ? "rgba(61,220,151,0.2)" : "rgba(122,122,137,0.15)"}`,
      borderRadius: 8,
    }}
  >
    {connected ? (
      <Radio size={10} style={{ color: "#3DDC97" }} />
    ) : (
      <WifiOff size={10} style={{ color: "#7A7A89" }} />
    )}
    <span
      style={{
        fontSize: 9,
        fontWeight: 800,
        color: connected ? "#3DDC97" : "#7A7A89",
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        fontFamily: FONT,
      }}
    >
      {connected ? "Live" : "Offline"}
    </span>
  </div>
);

const StatWidget = ({ icon: Icon, label, value, color = "#7A7A89" }) => (
  <div
    style={{
      background: CARD,
      border: "1px solid rgba(255,255,255,0.04)",
      borderRadius: 14,
      padding: "16px 18px",
    }}
  >
    <div
      style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        marginBottom: 10,
      }}
    >
      <p
        style={{
          fontSize: 8,
          fontWeight: 800,
          color: "#7A7A89",
          letterSpacing: "0.15em",
          textTransform: "uppercase",
          fontFamily: FONT,
          margin: 0,
        }}
      >
        {label}
      </p>
      <Icon size={12} style={{ color }} />
    </div>
    <p
      style={{
        fontSize: 26,
        fontWeight: 800,
        color: "#FFFFFF",
        fontFamily: FONT,
        letterSpacing: "-0.04em",
        margin: 0,
      }}
    >
      {value ?? 0}
    </p>
  </div>
);

const ArchCard = ({ icon: Icon, label, desc, color }) => (
  <div
    style={{
      background: CARD,
      border: `1px solid ${color}18`,
      borderRadius: 12,
      padding: "14px 16px",
    }}
  >
    <div
      style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}
    >
      <Icon size={12} style={{ color }} />
      <p
        style={{
          fontSize: 8,
          fontWeight: 800,
          color,
          letterSpacing: "0.12em",
          textTransform: "uppercase",
          fontFamily: FONT,
          margin: 0,
        }}
      >
        {label}
      </p>
    </div>
    <p
      style={{
        fontSize: 11,
        color: "#7A7A89",
        fontFamily: FONT,
        margin: 0,
        lineHeight: 1.5,
      }}
    >
      {desc}
    </p>
  </div>
);

const EventRow = ({ log, isNew }) => {
  const cfg = SEV[log.severity] || SEV.info;
  return (
    <motion.div
      initial={isNew ? { opacity: 0, x: -8 } : { opacity: 1, x: 0 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.3 }}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 12,
        padding: "12px 20px",
        borderBottom: "1px solid rgba(255,255,255,0.03)",
      }}
      className="hover:bg-white/1 group"
    >
      <div
        style={{
          width: 6,
          height: 6,
          borderRadius: "50%",
          background: cfg.dot,
          flexShrink: 0,
          marginTop: 5,
        }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <span
            style={{
              fontSize: 9,
              fontWeight: 800,
              color: cfg.text,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              fontFamily: FONT,
            }}
          >
            {log.event_type.replace(/_/g, " ")}
          </span>
          {isNew && (
            <span
              style={{
                fontSize: 7,
                fontWeight: 800,
                background: "rgba(229,9,20,0.15)",
                color: "#E50914",
                padding: "1px 6px",
                borderRadius: 4,
                textTransform: "uppercase",
                fontFamily: FONT,
              }}
            >
              NEW
            </span>
          )}
          <span style={{ fontSize: 9, color: "#444", fontFamily: FONT }}>
            {new Date(log.created_at).toLocaleTimeString("en-GB", {
              hour12: false,
            })}
          </span>
        </div>
        <div
          style={{ display: "flex", gap: 12, marginTop: 3, flexWrap: "wrap" }}
        >
          {log.user_name && (
            <span style={{ fontSize: 10, color: "#B8B8C5", fontFamily: FONT }}>
              ↳ {log.user_name}
            </span>
          )}
          {log.media_title && (
            <span style={{ fontSize: 10, color: "#7A7A89", fontFamily: FONT }}>
              · {log.media_title}
            </span>
          )}
          {log.ip_address && (
            <span style={{ fontSize: 10, color: "#444", fontFamily: FONT }}>
              {log.ip_address}
            </span>
          )}
        </div>
        {log.metadata && Object.keys(log.metadata).length > 0 && (
          <p
            style={{
              fontSize: 9,
              color: "#2a2a35",
              fontFamily: "monospace",
              marginTop: 2,
              wordBreak: "break-all",
            }}
          >
            {JSON.stringify(log.metadata).slice(0, 100)}
          </p>
        )}
      </div>
    </motion.div>
  );
};

const EVENT_TYPES = [
  "PLAYBACK_TOKEN_ISSUED",
  "MEDIA_PROXIED",
  "UNAUTHORIZED_PLAYBACK_ATTEMPT",
  "RATE_LIMIT_EXCEEDED",
  "TOKEN_REPLAY_ATTACK",
  "INVALID_PLAYBACK_TOKEN",
  "SCREEN_RECORD_DETECTED",
  "DEVTOOLS_DETECTED",
  "RAPID_SEEK_ABUSE",
  "REVOKED_TOKEN_USE",
  "UNAUTHORIZED_MEDIA_ACCESS",
  "PROXY_STREAM_ERROR",
];

export default function SecurityDashboard() {
  const { data: user } = useStreamyUser();
  const [severity, setSeverity] = useState("");
  const [eventType, setEventType] = useState("");
  const [sseConnected, setSseConnected] = useState(false);
  const [liveStats, setLiveStats] = useState(null);
  const [liveLogs, setLiveLogs] = useState([]);
  const [newIds, setNewIds] = useState(new Set());
  const esRef = useRef(null);

  const { data: initialData, isLoading } = useQuery({
    queryKey: ["security-logs", severity, eventType],
    queryFn: async () => {
      const p = new URLSearchParams({ limit: "80" });
      if (severity) p.set("severity", severity);
      if (eventType) p.set("type", eventType);
      const res = await fetch(`/api/security/log?${p}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!user && user.role === "admin",
  });

  useEffect(() => {
    if (initialData?.logs) setLiveLogs(initialData.logs);
    if (initialData?.stats) setLiveStats(initialData.stats);
  }, [initialData]);

  useEffect(() => {
    if (!user || user.role !== "admin") return;
    function connect() {
      if (esRef.current) esRef.current.close();
      const es = new EventSource("/api/security/stream");
      esRef.current = es;
      es.addEventListener("connected", () => setSseConnected(true));
      es.addEventListener("close", () => {
        setSseConnected(false);
        es.close();
      });
      es.addEventListener("stats", (e) => {
        try {
          setLiveStats(JSON.parse(e.data));
        } catch {}
      });
      es.addEventListener("log", (e) => {
        try {
          const log = JSON.parse(e.data);
          if (severity && log.severity !== severity) return;
          if (eventType && log.event_type !== eventType) return;
          setLiveLogs((prev) => [log, ...prev].slice(0, 150));
          setNewIds((prev) => {
            const n = new Set(prev);
            n.add(log.id);
            return n;
          });
          setTimeout(
            () =>
              setNewIds((prev) => {
                const n = new Set(prev);
                n.delete(log.id);
                return n;
              }),
            3000,
          );
        } catch {}
      });
      es.onerror = () => {
        setSseConnected(false);
        es.close();
        setTimeout(connect, 5000);
      };
    }
    connect();
    return () => {
      esRef.current?.close();
      setSseConnected(false);
    };
  }, [user, severity, eventType]);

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
        <Lock size={28} style={{ color: "#E50914", marginBottom: 16 }} />
        <p style={{ color: "#7A7A89", fontFamily: FONT }}>
          Admin access required
        </p>
      </div>
    );
  }

  const stats = liveStats || initialData?.stats;
  const logs = liveLogs.length > 0 ? liveLogs : initialData?.logs || [];

  return (
    <div
      style={{
        padding: "28px 24px",
        maxWidth: 1100,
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
          marginBottom: 24,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div
            style={{
              width: 40,
              height: 40,
              background: "rgba(229,9,20,0.08)",
              border: "1px solid rgba(229,9,20,0.2)",
              borderRadius: 12,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Shield size={18} style={{ color: "#E50914" }} />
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
              Security Console
            </h1>
            <p
              style={{
                fontSize: 9,
                color: "#7A7A89",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                fontWeight: 700,
                margin: "4px 0 0 0",
              }}
            >
              Real-Time Threat Monitor · SSE Live Stream
            </p>
          </div>
        </div>
        <LiveBadge connected={sseConnected} />
      </div>

      {/* Arch cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4,1fr)",
          gap: 10,
          marginBottom: 20,
        }}
      >
        <ArchCard
          icon={Lock}
          label="HMAC Tokens"
          desc="SHA-256 signed, 60s TTL, one-time-use"
          color="#3b82f6"
        />
        <ArchCard
          icon={Server}
          label="Proxy Stream"
          desc="Raw URLs never exposed to browser"
          color="#8b5cf6"
        />
        <ArchCard
          icon={MonitorOff}
          label="Anti-Capture"
          desc="Noise shield + recording detection"
          color="#F5B700"
        />
        <ArchCard
          icon={Cpu}
          label="DRM Ready"
          desc="Widevine / FairPlay abstraction wired"
          color="#3DDC97"
        />
      </div>

      {/* Stats */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(7,1fr)",
          gap: 8,
          marginBottom: 22,
        }}
      >
        <StatWidget
          icon={Activity}
          label="Last Hour"
          value={stats?.last_hour}
          color="#3DDC97"
        />
        <StatWidget
          icon={Shield}
          label="Threats"
          value={stats?.threats}
          color="#FF5A5F"
        />
        <StatWidget
          icon={Lock}
          label="Playbacks"
          value={stats?.playbacks}
          color="#3b82f6"
        />
        <StatWidget
          icon={AlertTriangle}
          label="Failed Auth"
          value={stats?.failed_auth}
          color="#F5B700"
        />
        <StatWidget
          icon={RefreshCw}
          label="Rate Limits"
          value={stats?.rate_limits}
          color="#8b5cf6"
        />
        <StatWidget
          icon={MonitorOff}
          label="Capture"
          value={stats?.capture_attempts}
          color="#FF5A5F"
        />
        <StatWidget
          icon={Ban}
          label="Blocked"
          value={stats?.blocked_devices}
          color="#7A7A89"
        />
      </div>

      {/* Filters */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          marginBottom: 14,
          flexWrap: "wrap",
        }}
      >
        <Filter size={12} style={{ color: "#7A7A89" }} />
        {["", "info", "warn", "error", "critical"].map((s) => {
          const cfg = SEV[s] || { text: "#E50914", bg: "rgba(229,9,20,0.08)" };
          const active = severity === s;
          return (
            <button
              key={s || "all"}
              onClick={() => setSeverity(s)}
              style={{
                padding: "5px 12px",
                borderRadius: 7,
                border: `1px solid ${active ? (s ? cfg.text : "#E50914") : "rgba(255,255,255,0.06)"}`,
                background: active
                  ? s
                    ? cfg.bg
                    : "rgba(229,9,20,0.08)"
                  : "transparent",
                color: active ? (s ? cfg.text : "#E50914") : "#7A7A89",
                fontSize: 10,
                fontWeight: 700,
                cursor: "pointer",
                textTransform: "uppercase",
                transition: "all 0.15s",
              }}
            >
              {s || "All"}
            </button>
          );
        })}
        <select
          value={eventType}
          onChange={(e) => setEventType(e.target.value)}
          style={{
            marginLeft: "auto",
            background: CARD,
            border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 8,
            padding: "6px 10px",
            fontSize: 11,
            color: "#7A7A89",
            outline: "none",
            fontFamily: FONT,
            cursor: "pointer",
          }}
        >
          <option value="">All Events</option>
          {EVENT_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        {sseConnected && (
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            <div
              style={{
                width: 5,
                height: 5,
                borderRadius: "50%",
                background: "#3DDC97",
                animation: "pulseLive 2s ease-in-out infinite",
              }}
            />
            <span
              style={{
                fontSize: 9,
                color: "#3DDC97",
                fontWeight: 700,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              Streaming live
            </span>
          </div>
        )}
      </div>

      {/* Log table */}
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
            padding: "13px 20px",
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
            Audit Log
          </p>
          <p style={{ fontSize: 10, color: "#444", margin: 0 }}>
            {logs.length} events · {sseConnected ? "live" : "polling"}
          </p>
        </div>
        {isLoading && logs.length === 0 ? (
          <div style={{ padding: 24 }}>
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                style={{
                  height: 52,
                  background: CARD,
                  borderRadius: 10,
                  marginBottom: 6,
                  opacity: 0.4,
                }}
              />
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div style={{ padding: "60px 20px", textAlign: "center" }}>
            <Shield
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
              No events recorded
            </p>
            <p style={{ fontSize: 11, color: "#444", fontFamily: FONT }}>
              Events appear as users stream media.
            </p>
          </div>
        ) : (
          <div
            style={{
              maxHeight: 580,
              overflowY: "auto",
              scrollbarWidth: "thin",
              scrollbarColor: "#1D1D25 transparent",
            }}
          >
            <AnimatePresence mode="popLayout">
              {logs.map((log) => (
                <EventRow key={log.id} log={log} isNew={newIds.has(log.id)} />
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>

      <p
        style={{
          textAlign: "center",
          color: "#1D1D25",
          fontSize: 10,
          marginTop: 24,
          fontFamily: "monospace",
        }}
      >
        Streamy Enterprise Security · HMAC-SHA256 · SSE Live Stream ·
        Anti-Capture · DRM-Ready
      </p>
      <style jsx global>{`
        @keyframes pulseLive{0%,100%{opacity:1}50%{opacity:0.3}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
      `}</style>
    </div>
  );
}
