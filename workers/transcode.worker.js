#!/usr/bin/env node
/**
 * STREAMY — FFmpeg Transcoding Worker
 *
 * ═══════════════════════════════════════════════════════════════
 * STANDALONE PROCESS — run separately from Next.js:
 *   node workers/transcode.worker.js
 * ═══════════════════════════════════════════════════════════════
 *
 * Architecture:
 *   - Polls /api/transcode/queue every 5s for queued jobs
 *   - Claims jobs atomically (FOR UPDATE SKIP LOCKED in DB)
 *   - Runs FFmpeg transcoding to HLS
 *   - Uploads output to private S3/R2 storage
 *   - Calls back /api/transcode/queue with results
 *   - Handles retries with exponential backoff
 *
 * Requirements:
 *   ffmpeg must be installed and in PATH
 *   Environment variables:
 *     NEXT_PUBLIC_CREATE_APP_URL or BASE_URL  — API base URL
 *     WORKER_SECRET                           — worker auth secret
 *     DATABASE_URL                            — Postgres connection
 *     STORAGE_PROVIDER=s3|r2                  — storage backend
 *     STORAGE_BUCKET, STORAGE_ACCESS_KEY, STORAGE_SECRET
 *     (STORAGE_REGION for S3, STORAGE_ACCOUNT_ID for R2)
 *
 * Install dependencies:
 *   npm install fluent-ffmpeg @aws-sdk/client-s3 @aws-sdk/s3-request-presigner node-fetch
 */

const { execSync, spawn } = require("child_process");
const path = require("path");
const fs = require("fs");
const os = require("os");

// ── Config ─────────────────────────────────────────────────────
const BASE_URL =
  process.env.BASE_URL ||
  process.env.NEXT_PUBLIC_CREATE_APP_URL ||
  "http://localhost:3000";
const WORKER_SECRET = process.env.WORKER_SECRET || "dev-worker-secret";
const WORKER_ID = `worker-${os.hostname()}-${process.pid}`;
const POLL_INTERVAL = parseInt(process.env.POLL_INTERVAL_MS || "5000", 10);
const TMP_DIR = process.env.TRANSCODE_TMP || os.tmpdir();

console.log(`[Worker] ${WORKER_ID} starting...`);
console.log(`[Worker] API: ${BASE_URL}`);
console.log(`[Worker] Poll interval: ${POLL_INTERVAL}ms`);

// ── HTTP helpers ───────────────────────────────────────────────
async function apiCall(method, path, body) {
  const fetch = (await import("node-fetch")).default;
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "x-worker-secret": WORKER_SECRET,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text };
  }
}

// ── Claim next job ─────────────────────────────────────────────
async function claimJob() {
  return apiCall("PATCH", "/api/transcode/queue", {
    action: "claim",
    workerId: WORKER_ID,
  });
}

// ── Report success ─────────────────────────────────────────────
async function reportComplete(jobId, result) {
  return apiCall("PATCH", "/api/transcode/queue", {
    action: "complete",
    jobId,
    result,
  });
}

// ── Report failure ─────────────────────────────────────────────
async function reportFail(jobId, error) {
  return apiCall("PATCH", "/api/transcode/queue", {
    action: "fail",
    jobId,
    error,
  });
}

// ── FFmpeg HLS transcoding ─────────────────────────────────────
function transcodeToHLS(inputPath, outputDir, mediaType) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(outputDir, { recursive: true });

    const masterPath = path.join(outputDir, "master.m3u8");

    // Different settings for audio vs video
    const ffmpegArgs =
      mediaType === "music" || mediaType === "audio"
        ? [
            "-i",
            inputPath,
            "-vn", // no video
            "-acodec",
            "aac",
            "-b:a",
            "128k",
            "-ac",
            "2",
            "-hls_time",
            "6", // 6s segments
            "-hls_playlist_type",
            "vod",
            "-hls_segment_filename",
            path.join(outputDir, "seg%04d.ts"),
            "-hls_flags",
            "independent_segments",
            masterPath,
          ]
        : [
            "-i",
            inputPath,
            "-vf",
            "scale=1280:720", // 720p output
            "-vcodec",
            "libx264",
            "-crf",
            "23",
            "-preset",
            "fast",
            "-acodec",
            "aac",
            "-b:a",
            "128k",
            "-hls_time",
            "10", // 10s segments
            "-hls_playlist_type",
            "vod",
            "-hls_segment_filename",
            path.join(outputDir, "seg%04d.ts"),
            "-hls_flags",
            "independent_segments",
            masterPath,
          ];

    console.log(`[FFmpeg] Starting transcode: ${mediaType}`);
    const ffmpeg = spawn("ffmpeg", ffmpegArgs, {
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stderr = "";
    ffmpeg.stderr.on("data", (d) => {
      stderr += d.toString();
    });

    ffmpeg.on("close", (code) => {
      if (code === 0) {
        console.log(`[FFmpeg] Transcode complete → ${outputDir}`);
        resolve({ masterPath, outputDir });
      } else {
        const lastLine =
          stderr.split("\n").filter(Boolean).pop() || "FFmpeg failed";
        reject(new Error(`FFmpeg exited ${code}: ${lastLine}`));
      }
    });

    ffmpeg.on("error", (e) =>
      reject(
        new Error(`FFmpeg spawn error: ${e.message}. Is ffmpeg installed?`),
      ),
    );
  });
}

// ── Extract thumbnail ─────────────────────────────────────────
function extractThumbnail(inputPath, outputDir, mediaType) {
  return new Promise((resolve) => {
    if (mediaType === "music" || mediaType === "audio") {
      resolve(null); // No video thumbnail for audio
      return;
    }

    const thumbPath = path.join(outputDir, "thumbnail.jpg");
    const ffmpeg = spawn(
      "ffmpeg",
      [
        "-i",
        inputPath,
        "-ss",
        "00:00:05", // 5 second mark
        "-vframes",
        "1",
        "-vf",
        "scale=640:360",
        "-q:v",
        "2",
        thumbPath,
      ],
      { stdio: "ignore" },
    );

    ffmpeg.on("close", (code) => {
      if (code === 0 && fs.existsSync(thumbPath)) {
        resolve(thumbPath);
      } else {
        resolve(null);
      }
    });
    ffmpeg.on("error", () => resolve(null));
  });
}

// ── Get media duration ─────────────────────────────────────────
function getMediaDuration(inputPath) {
  try {
    const out = execSync(
      `ffprobe -v quiet -print_format json -show_format "${inputPath}"`,
      { encoding: "utf8" },
    );
    const data = JSON.parse(out);
    return Math.round(parseFloat(data.format?.duration || "0"));
  } catch {
    return null;
  }
}

// ── Upload to S3/R2 ─────────────────────────────────────────────
async function uploadToStorage(localPath, storageKey) {
  const provider = process.env.STORAGE_PROVIDER;
  if (!provider || provider === "platform") {
    console.log(
      `[Storage] Platform mode — skipping S3 upload for ${storageKey}`,
    );
    return `platform://${storageKey}`;
  }

  const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");

  const s3 = new S3Client({
    region: process.env.STORAGE_REGION || "auto",
    endpoint:
      provider === "r2"
        ? `https://${process.env.STORAGE_ACCOUNT_ID}.r2.cloudflarestorage.com`
        : undefined,
    credentials: {
      accessKeyId: process.env.STORAGE_ACCESS_KEY,
      secretAccessKey: process.env.STORAGE_SECRET,
    },
    forcePathStyle: provider === "r2",
  });

  const contentType = storageKey.endsWith(".m3u8")
    ? "application/x-mpegURL"
    : storageKey.endsWith(".ts")
      ? "video/MP2T"
      : storageKey.endsWith(".jpg")
        ? "image/jpeg"
        : "application/octet-stream";

  const fileContent = fs.readFileSync(localPath);
  await s3.send(
    new PutObjectCommand({
      Bucket: process.env.STORAGE_BUCKET,
      Key: storageKey,
      Body: fileContent,
      ContentType: contentType,
      ServerSideEncryption: process.env.KMS_KEY_ID ? "aws:kms" : "AES256",
      ...(process.env.KMS_KEY_ID && { SSEKMSKeyId: process.env.KMS_KEY_ID }),
    }),
  );

  return storageKey;
}

// ── Upload all HLS output files ────────────────────────────────
async function uploadHLSOutput(outputDir, mediaId, thumbPath) {
  const files = fs.readdirSync(outputDir);
  const uploadedKeys = {};

  for (const file of files) {
    const localPath = path.join(outputDir, file);
    const storageKey = `protected/transcoded/${mediaId}/${file}`;
    await uploadToStorage(localPath, storageKey);
    if (file === "master.m3u8") uploadedKeys.hlsManifestPath = storageKey;
  }

  if (thumbPath && fs.existsSync(thumbPath)) {
    const thumbKey = `protected/transcoded/${mediaId}/thumbnail.jpg`;
    await uploadToStorage(thumbPath, thumbKey);
    uploadedKeys.thumbnailUrl = thumbKey;
  }

  return uploadedKeys;
}

// ── Process one job ────────────────────────────────────────────
async function processJob(job) {
  const { id: jobId, media_id: mediaId, job_payload } = job;
  const payload =
    typeof job_payload === "string" ? JSON.parse(job_payload) : job_payload;
  const { filePath, mediaType } = payload;

  console.log(`\n[Job ${jobId}] Processing media ${mediaId} (${mediaType})`);

  const tmpDir = path.join(
    TMP_DIR,
    `streamy-transcode-${mediaId}-${Date.now()}`,
  );
  fs.mkdirSync(tmpDir, { recursive: true });

  try {
    // Step 1: Get source file
    // In production, filePath would be a signed URL from private storage
    // For demo: use filePath directly (could be CDN URL or local path)
    const inputPath = filePath;
    if (!inputPath) throw new Error("No filePath in job payload");

    console.log(`[Job ${jobId}] Source: ${inputPath}`);

    // Step 2: Get duration
    const duration = getMediaDuration(inputPath);
    console.log(`[Job ${jobId}] Duration: ${duration}s`);

    // Step 3: Transcode to HLS
    const outputDir = path.join(tmpDir, "hls");
    await transcodeToHLS(inputPath, outputDir, mediaType);

    // Step 4: Extract thumbnail
    const thumbPath = await extractThumbnail(inputPath, tmpDir, mediaType);

    // Step 5: Upload to private storage
    console.log(`[Job ${jobId}] Uploading to storage...`);
    const keys = await uploadHLSOutput(outputDir, mediaId, thumbPath);

    // Step 6: Report complete
    await reportComplete(jobId, {
      hlsManifestPath: keys.hlsManifestPath,
      thumbnailUrl: keys.thumbnailUrl,
      duration,
    });

    console.log(`[Job ${jobId}] ✓ Complete — HLS: ${keys.hlsManifestPath}`);
  } catch (err) {
    console.error(`[Job ${jobId}] ✗ Failed: ${err.message}`);
    await reportFail(jobId, err.message);
  } finally {
    // Cleanup temp files
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    } catch {}
  }
}

// ── Main poll loop ─────────────────────────────────────────────
let running = true;
let processing = false;

async function poll() {
  if (!running || processing) return;

  try {
    const { job } = await claimJob();
    if (!job) {
      // No jobs available — wait
      return;
    }

    processing = true;
    console.log(`[Worker] Claimed job #${job.id} (media #${job.media_id})`);
    await processJob(job);
    processing = false;
  } catch (err) {
    console.error("[Worker] Poll error:", err.message);
    processing = false;
  }
}

// Start polling
const timer = setInterval(poll, POLL_INTERVAL);
poll(); // Immediate first poll

// Graceful shutdown
process.on("SIGTERM", () => {
  console.log("[Worker] Received SIGTERM — shutting down gracefully...");
  running = false;
  clearInterval(timer);
});

process.on("SIGINT", () => {
  console.log("[Worker] Received SIGINT — shutting down...");
  running = false;
  clearInterval(timer);
  process.exit(0);
});

console.log(
  `[Worker] Ready. Polling ${BASE_URL}/api/transcode/queue every ${POLL_INTERVAL}ms`,
);
console.log("[Worker] Press Ctrl+C to stop.\n");
