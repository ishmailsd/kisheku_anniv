import { Storage } from "@google-cloud/storage";

/*
 * Google Cloud Storage helpers.
 *
 * One bucket (GCS_BUCKET_NAME), organized by prefixes:
 *   guests/{tableNumber}/   — guest photo wall uploads (+ video poster frames)
 *   registry/               — registry item images (admin uploads)
 *   ashobi/henna/           — Henna Night content (admin uploads)
 *   ashobi/dance/           — Dance content (admin uploads)
 *
 * Env vars (preferred):
 *   GCS_BUCKET_NAME              — e.g. kisheku-media
 *   GCS_SERVICE_ACCOUNT_JSON     — full service-account JSON as a single string
 *                                  (paste the file contents; on Vercel, one line is fine)
 *
 * Legacy fallback (still works if JSON is unset):
 *   GCS_PROJECT_ID, GCS_CLIENT_EMAIL, GCS_PRIVATE_KEY
 *
 * Bucket: uniform bucket-level access + public read (allUsers → Object Viewer)
 * so URLs work: https://storage.googleapis.com/{bucket}/{path}
 */

let storageClient: Storage | null = null;

interface ServiceAccountJson {
  project_id?: string;
  client_email?: string;
  private_key?: string;
}

function parseServiceAccount(): { projectId: string; clientEmail: string; privateKey: string } {
  const raw = process.env.GCS_SERVICE_ACCOUNT_JSON;
  if (raw && !raw.startsWith("your_") && raw.trim().startsWith("{")) {
    let parsed: ServiceAccountJson;
    try {
      parsed = JSON.parse(raw) as ServiceAccountJson;
    } catch {
      throw new Error("GCS_SERVICE_ACCOUNT_JSON is not valid JSON");
    }
    if (!parsed.project_id || !parsed.client_email || !parsed.private_key) {
      throw new Error("GCS_SERVICE_ACCOUNT_JSON missing project_id / client_email / private_key");
    }
    return {
      projectId: parsed.project_id,
      clientEmail: parsed.client_email,
      privateKey: parsed.private_key.replace(/\\n/g, "\n"),
    };
  }

  // Legacy split vars
  const projectId = process.env.GCS_PROJECT_ID;
  const clientEmail = process.env.GCS_CLIENT_EMAIL;
  const privateKey = process.env.GCS_PRIVATE_KEY;
  if (!projectId || !clientEmail || !privateKey || projectId.startsWith("your_")) {
    throw new Error(
      "GCS is not configured — set GCS_SERVICE_ACCOUNT_JSON (+ GCS_BUCKET_NAME) in .env.local"
    );
  }
  return {
    projectId,
    clientEmail,
    privateKey: privateKey.replace(/\\n/g, "\n"),
  };
}

function getBucket() {
  const bucketName = process.env.GCS_BUCKET_NAME;
  if (!bucketName || bucketName.startsWith("your_")) {
    throw new Error("GCS_BUCKET_NAME is not configured");
  }

  if (!storageClient) {
    const { projectId, clientEmail, privateKey } = parseServiceAccount();
    storageClient = new Storage({
      projectId,
      credentials: {
        client_email: clientEmail,
        private_key: privateKey,
      },
    });
  }

  return storageClient.bucket(bucketName);
}

export function publicUrl(storagePath: string): string {
  return `https://storage.googleapis.com/${process.env.GCS_BUCKET_NAME}/${storagePath}`;
}

export interface GCSUploadResult {
  storagePath: string;
  publicUrl: string;
}

export type GCSCustomMeta = Record<string, string>;

/** Upload a buffer to GCS at the given path. Returns the path + public URL. */
export async function uploadToGCS(
  file: Buffer,
  storagePath: string,
  contentType: string,
  customMeta?: GCSCustomMeta
): Promise<GCSUploadResult> {
  const bucket = getBucket();
  await bucket.file(storagePath).save(file, {
    contentType,
    resumable: false,
    metadata: {
      cacheControl: "public, max-age=31536000, immutable",
      ...(customMeta && Object.keys(customMeta).length > 0
        ? { metadata: customMeta }
        : {}),
    },
  });
  return { storagePath, publicUrl: publicUrl(storagePath) };
}

/** Delete an object. Ignores "not found" so deletes are idempotent. */
export async function deleteFromGCS(storagePath: string): Promise<void> {
  try {
    await getBucket().file(storagePath).delete();
  } catch (err: unknown) {
    const code = (err as { code?: number }).code;
    if (code !== 404) throw err;
  }
}

export interface GCSAsset {
  storagePath: string;
  publicUrl: string;
  contentType: string;
  size: number;
  updated: string;
  /** Custom object metadata (caption, posterPath, role, …) */
  meta: GCSCustomMeta;
}

/** List all objects under a prefix (e.g. "ashobi/henna/"). */
export async function listGCSPrefix(prefix: string): Promise<GCSAsset[]> {
  const [files] = await getBucket().getFiles({ prefix });
  return files
    .filter((f) => !f.name.endsWith("/"))
    .map((f) => {
      const rawMeta = (f.metadata.metadata ?? {}) as Record<string, unknown>;
      const meta: GCSCustomMeta = {};
      for (const [k, v] of Object.entries(rawMeta)) {
        if (typeof v === "string") meta[k] = v;
      }
      return {
        storagePath: f.name,
        publicUrl: publicUrl(f.name),
        contentType: f.metadata.contentType ?? "application/octet-stream",
        size: Number(f.metadata.size ?? 0),
        updated: String(f.metadata.updated ?? ""),
        meta,
      };
    });
}

/** True if asset should appear in Ashobi galleries (excludes poster-only objects). */
export function isGalleryAsset(asset: GCSAsset): boolean {
  return asset.meta.role !== "poster";
}

export function mediaTypeFromContentType(contentType: string): "image" | "video" {
  return contentType.startsWith("video/") ? "video" : "image";
}
