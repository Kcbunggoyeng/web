/**
 * STREAMY — Private Storage Abstraction Layer
 *
 * Security decision: All media stored in private buckets only.
 * No public object URLs are ever exposed to clients.
 *
 * Supported backends:
 *   - AWS S3 (via env STORAGE_PROVIDER=s3)
 *   - Cloudflare R2 (via env STORAGE_PROVIDER=r2)
 *   - Platform CDN fallback (existing uploads, read-only)
 *
 * Required env vars for S3:
 *   STORAGE_PROVIDER=s3
 *   STORAGE_BUCKET=your-private-bucket
 *   STORAGE_REGION=ap-southeast-1
 *   STORAGE_ACCESS_KEY=AKIA...
 *   STORAGE_SECRET=...
 *   KMS_KEY_ID=arn:aws:kms:...  (optional, for SSE-KMS)
 *
 * Required env vars for R2:
 *   STORAGE_PROVIDER=r2
 *   STORAGE_BUCKET=your-r2-bucket
 *   STORAGE_ACCOUNT_ID=...      (Cloudflare account ID)
 *   STORAGE_ACCESS_KEY=...
 *   STORAGE_SECRET=...
 */

const PROVIDER = process.env.STORAGE_PROVIDER || "platform";
const BUCKET = process.env.STORAGE_BUCKET;
const REGION = process.env.STORAGE_REGION || "ap-southeast-1";
const ACCESS_KEY = process.env.STORAGE_ACCESS_KEY;
const SECRET = process.env.STORAGE_SECRET;
const KMS_KEY_ID = process.env.KMS_KEY_ID;
const ACCOUNT_ID = process.env.STORAGE_ACCOUNT_ID; // for R2

// ── S3/R2 endpoint resolver ─────────────────────────────────────
function getS3Endpoint() {
  if (PROVIDER === "r2") {
    return `https://${ACCOUNT_ID}.r2.cloudflarestorage.com`;
  }
  return undefined; // use AWS default
}

// ── S3 client factory (lazy-loaded to avoid cold start cost) ────
let _s3Client = null;
async function getS3Client() {
  if (_s3Client) return _s3Client;
  const { S3Client } = await import("@aws-sdk/client-s3");
  _s3Client = new S3Client({
    region: REGION,
    endpoint: getS3Endpoint(),
    credentials: {
      accessKeyId: ACCESS_KEY,
      secretAccessKey: SECRET,
    },
    forcePathStyle: PROVIDER === "r2", // R2 requires path-style
  });
  return _s3Client;
}

// ── Storage key builder ─────────────────────────────────────────
export function buildStorageKey(mediaId, filename, type) {
  const ext = filename.split(".").pop().toLowerCase();
  const folder = type === "music" ? "audio" : "video";
  return `protected/${folder}/${mediaId}/${Date.now()}.${ext}`;
}

// ── Generate private pre-signed upload URL (creator upload flow) ─
export async function generatePresignedUploadUrl(storageKey, contentType) {
  if (PROVIDER === "platform") {
    // Platform CDN — upload handled by useUpload hook
    return { url: null, fields: null, method: "platform" };
  }

  const s3 = await getS3Client();
  const { PutObjectCommand } = await import("@aws-sdk/client-s3");
  const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: storageKey,
    ContentType: contentType,
    ServerSideEncryption: KMS_KEY_ID ? "aws:kms" : "AES256",
    ...(KMS_KEY_ID && { SSEKMSKeyId: KMS_KEY_ID }),
  });

  const url = await getSignedUrl(s3, command, { expiresIn: 300 }); // 5 min upload window
  return { url, method: "presigned" };
}

// ── Generate private pre-signed GET URL (playback delivery) ─────
export async function generatePresignedGetUrl(storageKey, ttlSeconds = 60) {
  if (PROVIDER === "platform") {
    // Platform CDN: media_url is already the URL (legacy flow)
    // Return null — proxy flow will handle platform URLs
    return null;
  }

  const s3 = await getS3Client();
  const { GetObjectCommand } = await import("@aws-sdk/client-s3");
  const { getSignedUrl } = await import("@aws-sdk/s3-request-presigner");

  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key: storageKey,
    ResponseContentDisposition: "inline", // prevent browser download prompt
    ResponseCacheControl: "no-store, no-cache, must-revalidate",
  });

  return await getSignedUrl(s3, command, { expiresIn: ttlSeconds });
}

// ── Delete object from private storage ─────────────────────────
export async function deleteStorageObject(storageKey) {
  if (!storageKey || PROVIDER === "platform") return;
  const s3 = await getS3Client();
  const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: storageKey }));
}

// ── Storage health check ─────────────────────────────────────────
export function getStorageInfo() {
  return {
    provider: PROVIDER,
    bucket: BUCKET || "platform-cdn",
    region: REGION,
    kmsEnabled: !!KMS_KEY_ID,
    configured:
      PROVIDER === "platform" || (!!BUCKET && !!ACCESS_KEY && !!SECRET),
  };
}
