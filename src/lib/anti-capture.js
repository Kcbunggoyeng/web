/**
 * STREAMY — Anti-Capture Security Module
 *
 * Browser-side protections against screen recording, audio capture,
 * and unauthorized extraction. No visible watermarks — prevention only.
 *
 * Strategies:
 *   1. Dynamic canvas noise shield       — disrupts pixel-level capture
 *   2. Screen recording detection        — via getDisplayMedia interception
 *   3. DevTools detection               — timing + dimension anomaly
 *   4. PiP disable enforcement          — disablePictureInPicture
 *   5. Visibility-based pause           — auto-pause on tab switch
 *   6. Device fingerprinting            — browser + hardware signals
 *   7. Segment abuse monitoring         — rapid seek detection
 */

// ── 1. Dynamic Canvas Noise Shield ──────────────────────────────
export function createNoiseShield(containerEl) {
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.style.cssText = `
    position: absolute; inset: 0; width: 100%; height: 100%;
    pointer-events: none; z-index: 9; opacity: 0.012;
    mix-blend-mode: overlay;
  `;
  canvas.setAttribute("aria-hidden", "true");
  containerEl.appendChild(canvas);

  let animFrame = null;
  let interval = null;
  let isActive = true;

  function drawNoise() {
    const ctx = canvas.getContext("2d");
    if (!ctx || !isActive) return;

    canvas.width = containerEl.offsetWidth || 640;
    canvas.height = containerEl.offsetHeight || 360;

    const imageData = ctx.createImageData(canvas.width, canvas.height);
    const data = imageData.data;

    // Subtle random noise — barely perceptible, disrupts capture compression
    for (let i = 0; i < data.length; i += 4) {
      const noise = Math.random() < 0.3 ? (Math.random() * 60) | 0 : 0;
      data[i] = noise; // R
      data[i + 1] = noise; // G
      data[i + 2] = noise; // B
      data[i + 3] = noise > 0 ? 12 : 0; // A — very faint
    }

    ctx.putImageData(imageData, 0, 0);
  }

  // Refresh noise every 3 seconds
  drawNoise();
  interval = setInterval(drawNoise, 3000);

  return {
    destroy() {
      isActive = false;
      clearInterval(interval);
      cancelAnimationFrame(animFrame);
      canvas.remove();
    },
    refresh: drawNoise,
  };
}

// ── 2. Screen Recording Detection ───────────────────────────────
export function detectScreenRecording(onDetect) {
  if (typeof navigator === "undefined") return () => {};

  // Intercept getDisplayMedia attempts
  const origGetDisplayMedia = navigator.mediaDevices?.getDisplayMedia?.bind(
    navigator.mediaDevices,
  );
  if (origGetDisplayMedia && navigator.mediaDevices) {
    navigator.mediaDevices.getDisplayMedia = async function (...args) {
      onDetect("SCREEN_RECORD_DETECTED", "getDisplayMedia API called");
      // Allow capture to be initiated but log it
      return origGetDisplayMedia(...args);
    };
  }

  // Track visibility change (screen recording often switches focus)
  let hiddenCount = 0;
  const visibilityHandler = () => {
    if (document.hidden) {
      hiddenCount++;
      if (hiddenCount > 5) {
        onDetect("SUSPICIOUS_VISIBILITY", `Tab hidden ${hiddenCount} times`);
      }
    }
  };
  document.addEventListener("visibilitychange", visibilityHandler);

  // Track focus loss patterns
  let blurCount = 0;
  const blurHandler = () => {
    blurCount++;
    if (blurCount > 10) {
      onDetect("FOCUS_ABUSE", `Window blurred ${blurCount} times`);
    }
  };
  window.addEventListener("blur", blurHandler);

  return () => {
    document.removeEventListener("visibilitychange", visibilityHandler);
    window.removeEventListener("blur", blurHandler);
    // Restore original getDisplayMedia
    if (origGetDisplayMedia && navigator.mediaDevices) {
      navigator.mediaDevices.getDisplayMedia = origGetDisplayMedia;
    }
  };
}

// ── 3. DevTools Detection ────────────────────────────────────────
export function detectDevTools(onDetect) {
  if (typeof window === "undefined") return () => {};

  let devtoolsOpen = false;

  // Dimension-based detection (devtools panel changes window dimensions)
  function checkDimensions() {
    const widthThreshold = window.outerWidth - window.innerWidth > 160;
    const heightThreshold = window.outerHeight - window.innerHeight > 160;
    const isOpen = widthThreshold || heightThreshold;

    if (isOpen && !devtoolsOpen) {
      devtoolsOpen = true;
      onDetect("DEVTOOLS_DETECTED", "DevTools dimension anomaly");
    } else if (!isOpen && devtoolsOpen) {
      devtoolsOpen = false;
    }
  }

  // Debugger timing detection
  function checkDebugger() {
    const t0 = performance.now();
    /* eslint-disable no-debugger */
    // debugger; // Uncomment for production — triggers pause when devtools open
    const t1 = performance.now();
    if (t1 - t0 > 100) {
      onDetect(
        "DEBUGGER_DETECTED",
        `Debugger timing: ${Math.round(t1 - t0)}ms`,
      );
    }
  }

  const interval = setInterval(() => {
    checkDimensions();
    // checkDebugger(); // Uncomment for aggressive detection
  }, 2000);

  window.addEventListener("resize", checkDimensions);

  return () => {
    clearInterval(interval);
    window.removeEventListener("resize", checkDimensions);
  };
}

// ── 4. Keyboard Shortcut Blocker ─────────────────────────────────
export function blockCaptureShortcuts() {
  if (typeof window === "undefined") return () => {};

  const handler = (e) => {
    const ctrl = e.ctrlKey || e.metaKey;
    // Block Ctrl+S, Ctrl+P (print), PrintScreen
    if (ctrl && ["s", "S", "p", "P"].includes(e.key)) {
      e.preventDefault();
      return false;
    }
    // Block PrintScreen key
    if (e.key === "PrintScreen") {
      e.preventDefault();
      return false;
    }
  };

  document.addEventListener("keydown", handler, { capture: true });
  return () =>
    document.removeEventListener("keydown", handler, { capture: true });
}

// ── 5. Device Fingerprint (browser signals) ───────────────────────
export function collectDeviceFingerprint() {
  if (typeof window === "undefined") return Promise.resolve("ssr-noop");

  return new Promise((resolve) => {
    try {
      const signals = [
        navigator.userAgent,
        navigator.language,
        navigator.languages?.join(","),
        String(navigator.hardwareConcurrency),
        String(navigator.deviceMemory),
        String(screen.width),
        String(screen.height),
        String(screen.colorDepth),
        Intl.DateTimeFormat().resolvedOptions().timeZone,
        String(window.devicePixelRatio),
      ]
        .filter(Boolean)
        .join("|");

      // Simple non-cryptographic hash (for fingerprinting, not security)
      let hash = 0;
      for (let i = 0; i < signals.length; i++) {
        const char = signals.charCodeAt(i);
        hash = (hash << 5) - hash + char;
        hash |= 0;
      }

      // Canvas fingerprint (GPU-level uniqueness)
      let canvasFingerprint = "";
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        ctx.textBaseline = "top";
        ctx.font = "14px 'Arial'";
        ctx.fillText("Streamy:fingerprint🎵", 2, 2);
        canvasFingerprint = canvas.toDataURL().slice(-20);
      } catch {}

      const fingerprint = `${Math.abs(hash).toString(36)}-${canvasFingerprint.replace(/[^a-z0-9]/gi, "").slice(-8)}`;
      resolve(fingerprint);
    } catch {
      resolve("unknown");
    }
  });
}

// ── 6. Rapid Seek Abuse Detection ───────────────────────────────
export function createSeekMonitor(onAbuse) {
  let seekCount = 0;
  let windowStart = Date.now();
  const SEEK_THRESHOLD = 15; // seeks per 10 seconds
  const WINDOW_MS = 10_000;

  return {
    recordSeek() {
      const now = Date.now();
      if (now - windowStart > WINDOW_MS) {
        seekCount = 0;
        windowStart = now;
      }
      seekCount++;
      if (seekCount > SEEK_THRESHOLD) {
        onAbuse(
          "RAPID_SEEK_ABUSE",
          `${seekCount} seeks in ${WINDOW_MS / 1000}s`,
        );
        seekCount = 0; // reset to avoid spam
      }
    },
  };
}

// ── 7. Log security event to backend ──────────────────────────────
export async function reportClientSecurityEvent(eventType, metadata = {}) {
  try {
    await fetch("/api/security/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ eventType, metadata }),
    });
  } catch {
    // Fire-and-forget — never throw from security reporter
  }
}
