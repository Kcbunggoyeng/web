/**
 * STREAMY — DRM-Ready Abstraction Layer
 *
 * Security decision: Media is flagged as `drm_ready` in the database.
 * This layer provides a provider-agnostic interface for when a DRM
 * provider (Widevine / FairPlay / PlayReady) is integrated.
 *
 * Current state: Abstraction only — no DRM license server configured.
 * To activate: set ENABLE_DRM=true and configure a provider below.
 *
 * Supported providers (plug-and-play when configured):
 *   - Widevine  (via WIDEVINE_LICENSE_SERVER_URL)
 *   - FairPlay  (via FAIRPLAY_CERTIFICATE_URL + FAIRPLAY_LICENSE_SERVER_URL)
 *   - PlayReady (via PLAYREADY_LICENSE_SERVER_URL)
 */

const DRM_ENABLED = process.env.ENABLE_DRM === "true";

// ── DRM provider configuration ────────────────────────────────────
export const DRM_CONFIG = {
  widevine: {
    enabled: !!process.env.WIDEVINE_LICENSE_SERVER_URL,
    licenseServer: process.env.WIDEVINE_LICENSE_SERVER_URL,
    robustness: "SW_SECURE_CRYPTO", // L3 for web; upgrade to L1 for certified devices
  },
  fairplay: {
    enabled: !!process.env.FAIRPLAY_CERTIFICATE_URL,
    certificateUrl: process.env.FAIRPLAY_CERTIFICATE_URL,
    licenseServer: process.env.FAIRPLAY_LICENSE_SERVER_URL,
  },
  playready: {
    enabled: !!process.env.PLAYREADY_LICENSE_SERVER_URL,
    licenseServer: process.env.PLAYREADY_LICENSE_SERVER_URL,
  },
};

// ── Check whether DRM is globally active ─────────────────────────
export function isDrmEnabled() {
  return DRM_ENABLED;
}

// ── Get active DRM providers ──────────────────────────────────────
export function getActiveDrmProviders() {
  if (!DRM_ENABLED) return [];
  return Object.entries(DRM_CONFIG)
    .filter(([, cfg]) => cfg.enabled)
    .map(([name]) => name);
}

// ── Build HLS.js / Shaka Player DRM configuration ────────────────
// Called by the frontend player to configure EME (Encrypted Media Extensions)
export function buildDrmPlayerConfig(mediaId, playbackToken) {
  if (!DRM_ENABLED) return null;

  const config = {};

  if (DRM_CONFIG.widevine.enabled) {
    config["com.widevine.alpha"] = {
      serverURL: `${DRM_CONFIG.widevine.licenseServer}?mediaId=${mediaId}&token=${playbackToken}`,
      robustness: DRM_CONFIG.widevine.robustness,
    };
  }

  if (DRM_CONFIG.playready.enabled) {
    config["com.microsoft.playready"] = {
      serverURL: `${DRM_CONFIG.playready.licenseServer}?mediaId=${mediaId}&token=${playbackToken}`,
    };
  }

  return Object.keys(config).length > 0 ? config : null;
}

// ── FairPlay-specific license acquisition (iOS Safari) ───────────
// Returns the configuration object for HLS.js or shaka-player on Safari
export async function buildFairPlayConfig(mediaId, playbackToken) {
  if (!DRM_ENABLED || !DRM_CONFIG.fairplay.enabled) return null;

  return {
    certificateUrl: DRM_CONFIG.fairplay.certificateUrl,
    getLicense: async (emeOptions, contentId, keyMaterial) => {
      const res = await fetch(
        `${DRM_CONFIG.fairplay.licenseServer}?mediaId=${mediaId}&token=${playbackToken}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/octet-stream" },
          body: keyMaterial,
        },
      );
      if (!res.ok) throw new Error("FairPlay license acquisition failed");
      return res.arrayBuffer();
    },
  };
}

// ── Mark media as DRM-protected in DB (called after upload) ──────
export function getDrmMediaFlags(media) {
  return {
    drm_ready: DRM_ENABLED,
    watermark_enabled: true, // always watermark
  };
}

// ── DRM status for creator dashboard / admin display ─────────────
export function getDrmStatus() {
  return {
    globallyEnabled: DRM_ENABLED,
    activeProviders: getActiveDrmProviders(),
    readyForActivation: true,
    note: DRM_ENABLED
      ? "DRM is active. All flagged media requires license."
      : "DRM abstraction ready. Set ENABLE_DRM=true and configure a provider to activate.",
  };
}
