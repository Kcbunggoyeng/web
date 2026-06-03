"use client";
/**
 * STREAMY — SecurePlayer v2 — Anti-Capture Edition
 *
 * No watermarks. Prevention-only security:
 *   ✓ HMAC token-gated proxy delivery (raw URL never touches DOM)
 *   ✓ Dynamic canvas noise shield (opacity ~1.2%, refreshes 3s)
 *   ✓ Screen recording detection + auto-pause
 *   ✓ DevTools dimension anomaly detection
 *   ✓ Keyboard capture shortcut blocking (Ctrl+S, PrintScreen)
 *   ✓ Context menu + drag prevention
 *   ✓ disablePictureInPicture + controlsList="nodownload noremoteplayback"
 *   ✓ Rapid seek abuse monitoring
 *   ✓ Client security event reporting
 */

import { useEffect, useRef, useState, useCallback } from "react";
import { Shield, Lock, Loader2, MonitorOff } from "lucide-react";
import {
  createNoiseShield,
  detectScreenRecording,
  detectDevTools,
  blockCaptureShortcuts,
  collectDeviceFingerprint,
  createSeekMonitor,
  reportClientSecurityEvent,
} from "@/lib/anti-capture";

const FONT = "'Inter', system-ui, sans-serif";

const ProtectedBadge = () => (
  <div
    className="flex items-center gap-1 px-2 py-0.5 rounded-md"
    style={{
      background: "rgba(0,0,0,0.6)",
      backdropFilter: "blur(8px)",
      border: "1px solid rgba(255,255,255,0.06)",
    }}
  >
    <Shield size={9} style={{ color: "#E50914" }} />
    <span
      style={{
        fontSize: 8,
        fontWeight: 700,
        color: "rgba(255,255,255,0.5)",
        letterSpacing: "0.12em",
        textTransform: "uppercase",
        fontFamily: FONT,
      }}
    >
      Protected Stream
    </span>
  </div>
);

const CaptureWarningModal = ({ onDismiss }) => (
  <div
    className="absolute inset-0 z-50 flex items-center justify-center rounded-2xl"
    style={{ background: "rgba(0,0,0,0.94)", backdropFilter: "blur(12px)" }}
  >
    <div className="text-center px-8 max-w-xs">
      <div
        className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4"
        style={{
          background: "rgba(229,9,20,0.1)",
          border: "1px solid rgba(229,9,20,0.2)",
        }}
      >
        <MonitorOff size={20} style={{ color: "#E50914" }} />
      </div>
      <h3
        style={{
          fontSize: 14,
          fontWeight: 700,
          color: "#fff",
          fontFamily: FONT,
          marginBottom: 6,
        }}
      >
        Protected Stream
      </h3>
      <p
        style={{
          fontSize: 11,
          color: "#7A7A89",
          fontFamily: FONT,
          lineHeight: 1.65,
          marginBottom: 20,
        }}
      >
        Screen capture activity has been detected. This session has been logged.
      </p>
      <button
        onClick={onDismiss}
        style={{
          background: "#E50914",
          color: "#fff",
          border: "none",
          borderRadius: 8,
          padding: "8px 20px",
          fontSize: 11,
          fontWeight: 700,
          fontFamily: FONT,
          cursor: "pointer",
        }}
      >
        Continue Watching
      </button>
    </div>
  </div>
);

export default function SecurePlayer({
  mediaId,
  type = "music",
  userId,
  onPlayStart,
  onError,
  className = "",
  autoPlay = false,
  controls = true,
}) {
  const containerRef = useRef(null);
  const mediaRef = useRef(null);
  const noiseShieldRef = useRef(null);
  const fetchingRef = useRef(false);
  const [tokenState, setTokenState] = useState({ status: "idle" });
  const [playbackInfo, setPlaybackInfo] = useState(null);
  const [showCaptureWarning, setShowCaptureWarning] = useState(false);

  const acquireToken = useCallback(async () => {
    if (fetchingRef.current || !mediaId) return;
    fetchingRef.current = true;
    setTokenState({ status: "loading" });
    try {
      const fingerprint = await collectDeviceFingerprint();
      const res = await fetch(`/api/media/stream/${mediaId}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceFingerprint: fingerprint }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTokenState({
          status: "error",
          code: data.code || "UNKNOWN",
          message: data.error,
        });
        onError?.(data.error, data.code);
        return;
      }
      const proxyUrl = `/api/media/proxy/${encodeURIComponent(data.playbackToken)}`;
      setPlaybackInfo({
        proxyUrl,
        sessionId: data.sessionId,
        expiresAt: data.expiresAt,
      });
      setTokenState({ status: "ready" });
    } catch (err) {
      setTokenState({
        status: "error",
        code: "NETWORK_ERROR",
        message: err.message,
      });
      onError?.(err.message, "NETWORK_ERROR");
    } finally {
      fetchingRef.current = false;
    }
  }, [mediaId, onError]);

  useEffect(() => {
    if (mediaId) acquireToken();
    return () => {
      if (mediaRef.current?.src?.startsWith?.("blob:"))
        URL.revokeObjectURL(mediaRef.current.src);
    };
  }, [mediaId, acquireToken]);

  // Inject source programmatically — never via JSX src attr
  useEffect(() => {
    const el = mediaRef.current;
    if (!el || !playbackInfo?.proxyUrl || tokenState.status !== "ready") return;
    el.src = playbackInfo.proxyUrl;
    if (autoPlay) el.play().catch(() => {});
    onPlayStart?.();
  }, [playbackInfo, tokenState.status, autoPlay, onPlayStart]);

  // Noise shield (video only)
  useEffect(() => {
    if (
      type !== "video" ||
      !containerRef.current ||
      tokenState.status !== "ready"
    )
      return;
    noiseShieldRef.current?.destroy();
    noiseShieldRef.current = createNoiseShield(containerRef.current);
    return () => noiseShieldRef.current?.destroy();
  }, [type, tokenState.status]);

  // Security detectors (screen record, devtools, shortcuts, seek)
  useEffect(() => {
    if (tokenState.status !== "ready") return;

    const onSecEvent = async (eventType, detail) => {
      if (["SCREEN_RECORD_DETECTED", "DEVTOOLS_DETECTED"].includes(eventType)) {
        if (mediaRef.current) mediaRef.current.pause();
        setShowCaptureWarning(true);
      }
      await reportClientSecurityEvent(eventType, {
        detail,
        mediaId,
        sessionId: playbackInfo?.sessionId,
      });
    };

    const stopRec = detectScreenRecording(onSecEvent);
    const stopDev = detectDevTools(onSecEvent);
    const stopKeys = blockCaptureShortcuts();

    const seekMon = createSeekMonitor((et, d) => onSecEvent(et, d));
    const el = mediaRef.current;
    const onSeeking = () => seekMon.recordSeek();
    el?.addEventListener("seeking", onSeeking);

    return () => {
      stopRec();
      stopDev();
      stopKeys();
      el?.removeEventListener("seeking", onSeeking);
    };
  }, [tokenState.status, mediaId, playbackInfo]);

  const blockCtx = useCallback((e) => e.preventDefault(), []);

  // ── Loading state ─────────────────────────────────────────────
  if (tokenState.status === "loading" || tokenState.status === "idle") {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl ${className}`}
        style={{
          minHeight: type === "video" ? 280 : 72,
          background: "#0B0B0F",
          border: "1px solid #1D1D25",
        }}
      >
        <Loader2
          size={18}
          style={{ color: "#E50914", animation: "spin 1s linear infinite" }}
        />
        <p
          style={{
            fontSize: 10,
            fontWeight: 700,
            color: "#7A7A89",
            fontFamily: FONT,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
          }}
        >
          Authorizing stream…
        </p>
        <style
          jsx
          global
        >{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  // ── Error state ───────────────────────────────────────────────
  if (tokenState.status === "error") {
    const isAuth = tokenState.code === "AUTH_REQUIRED";
    const isSub = tokenState.code === "SUBSCRIPTION_REQUIRED";
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 rounded-2xl p-8 text-center ${className}`}
        style={{
          minHeight: type === "video" ? 240 : 72,
          background: "#0B0B0F",
          border: "1px solid rgba(229,9,20,0.15)",
        }}
      >
        <Lock size={16} style={{ color: "#E50914" }} />
        <p
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: "#fff",
            fontFamily: FONT,
          }}
        >
          {isAuth
            ? "Sign in to watch"
            : isSub
              ? "Upgrade your plan"
              : "Stream unavailable"}
        </p>
        <p
          style={{
            fontSize: 11,
            color: "#7A7A89",
            fontFamily: FONT,
            maxWidth: 240,
          }}
        >
          {tokenState.message}
        </p>
        {isAuth && (
          <a
            href="/account/signin"
            style={{
              fontSize: 11,
              fontWeight: 700,
              background: "#E50914",
              color: "#fff",
              padding: "8px 18px",
              borderRadius: 8,
              fontFamily: FONT,
            }}
          >
            Sign In
          </a>
        )}
        {isSub && (
          <a
            href="/subscription"
            style={{
              fontSize: 11,
              fontWeight: 700,
              background: "#E50914",
              color: "#fff",
              padding: "8px 18px",
              borderRadius: 8,
              fontFamily: FONT,
            }}
          >
            View Plans
          </a>
        )}
        {!isAuth && !isSub && (
          <button
            onClick={acquireToken}
            style={{
              fontSize: 11,
              color: "#E50914",
              fontWeight: 700,
              background: "none",
              border: "none",
              cursor: "pointer",
              fontFamily: FONT,
            }}
          >
            Retry
          </button>
        )}
      </div>
    );
  }

  // ── Secure media render ───────────────────────────────────────
  const Tag = type === "video" ? "video" : "audio";
  return (
    <div
      ref={containerRef}
      className={`relative ${className}`}
      onContextMenu={blockCtx}
      onDragStart={blockCtx}
      style={{ userSelect: "none" }}
    >
      <Tag
        ref={mediaRef}
        controls={controls}
        playsInline
        preload="metadata"
        crossOrigin="anonymous"
        disablePictureInPicture
        disableRemotePlayback
        controlsList="nodownload noremoteplayback"
        className={
          type === "video"
            ? "w-full aspect-video bg-black rounded-2xl"
            : "w-full"
        }
        onContextMenu={blockCtx}
        onDragStart={blockCtx}
        style={{ userSelect: "none", WebkitUserSelect: "none" }}
      />
      {showCaptureWarning && (
        <CaptureWarningModal onDismiss={() => setShowCaptureWarning(false)} />
      )}
      {type === "video" && (
        <div className="absolute top-3 right-3 z-20">
          <ProtectedBadge />
        </div>
      )}
    </div>
  );
}

export function useSecurePlayback(mediaId) {
  const [proxyUrl, setProxyUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const acquire = useCallback(async () => {
    if (!mediaId) return;
    setLoading(true);
    setError(null);
    try {
      const fingerprint = await collectDeviceFingerprint();
      const res = await fetch(`/api/media/stream/${mediaId}`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deviceFingerprint: fingerprint }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Auth failed");
      setProxyUrl(`/api/media/proxy/${encodeURIComponent(data.playbackToken)}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [mediaId]);
  return { proxyUrl, loading, error, acquire };
}
