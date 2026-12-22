import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  del as blobDel,
  get as blobGet,
  put as blobPut,
} from "@vercel/blob";
import { NOTE_FILE_TYPE_META } from "@/lib/notes/note-utils";

const LOCAL_STORAGE_ROOT = path.resolve(
  /*turbopackIgnore: true*/ process.cwd(),
  ".private-storage",
  "notes"
);

export class NoteStorageError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.name = "NoteStorageError";
    this.statusCode = statusCode;
  }
}

export function getStorageProvider() {
  const configured = (process.env.NOTES_STORAGE_PROVIDER || "").trim().toLowerCase();
  if (configured === "local") {
    return "local";
  }
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    return "vercel-blob";
  }
  if (configured === "vercel-blob" || process.env.VERCEL === "1") {
    throw new NoteStorageError(
      "Private file storage is not configured. Set BLOB_READ_WRITE_TOKEN in your environment.",
      503
    );
  }
  return "local";
}

export function getStorageDiagnostics() {
  try {
    const provider = getStorageProvider();
    return {
      configured: true,
      provider,
      vercelBlobConfigured: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
    };
  } catch (err) {
    return {
      configured: false,
      provider: "unconfigured",
      vercelBlobConfigured: false,
      error: err.message,
    };
  }
}

export function generateNoteStorageKey(userId, fileType) {
  const ext = NOTE_FILE_TYPE_META[fileType]?.ext || "bin";
  const safeUser = String(userId).replace(/[^a-zA-Z0-9_-]/g, "");
  return `notes/${safeUser}/${randomUUID()}.${ext}`;
}

function resolveSafeLocalPath(storageKey) {
  const normalized = String(storageKey || "").replace(/\\/g, "/");
  if (!normalized || normalized.includes("..") || path.isAbsolute(normalized)) {
    throw new NoteStorageError("Invalid storage key.", 400);
  }
  const target = path.resolve(/*turbopackIgnore: true*/ LOCAL_STORAGE_ROOT, normalized);
  const rel = path.relative(LOCAL_STORAGE_ROOT, target);
  if (!rel || rel.startsWith("..") || path.isAbsolute(rel)) {
    throw new NoteStorageError("Invalid storage path.", 400);
  }
  return target;
}

function getSigningSecret() {
  return process.env.BETTER_AUTH_SECRET || "study-planner-local-signing-fallback";
}

export function issueShortLivedFileToken({ documentId, userId, ttlSeconds = 120 }) {
  const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
  const payload = `${documentId}:${userId}:${expiresAt}`;
  const sig = createHmac("sha256", getSigningSecret())
    .update(payload)
    .digest("base64url");
  return Buffer.from(`${payload}:${sig}`, "utf8").toString("base64url");
}

export function verifyShortLivedFileToken(token, expectedDocumentId, expectedUserId) {
  if (!token || typeof token !== "string") return false;
  try {
    const decoded = Buffer.from(token, "base64url").toString("utf8");
    const parts = decoded.split(":");
    if (parts.length !== 4) return false;
    const [docId, userId, expStr, providedSig] = parts;
    const exp = Number(expStr);
    if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
      return false;
    }
    if (docId !== expectedDocumentId || userId !== expectedUserId) {
      return false;
    }
    const expectedSig = createHmac("sha256", getSigningSecret())
      .update(`${docId}:${userId}:${expStr}`)
      .digest("base64url");
    const a = Buffer.from(providedSig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    return a.length === b.length && timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function savePrivateNoteFile({ storageKey, buffer, contentType }) {
  const provider = getStorageProvider();

  if (provider === "vercel-blob") {
    try {
      await blobPut(storageKey, buffer, {
        access: "private",
        contentType,
        addRandomSuffix: false,
      });
      return { storageProvider: "vercel-blob", storageKey };
    } catch (err) {
      throw new NoteStorageError(
        err?.message || "Failed to store document in private Vercel Blob storage.",
        502
      );
    }
  }

  try {
    const fullPath = resolveSafeLocalPath(storageKey);
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, buffer);
    return { storageProvider: "local", storageKey };
  } catch (err) {
    throw new NoteStorageError(
      err?.message || "Failed to write document to private local storage.",
      500
    );
  }
}

export async function readPrivateNoteFile({ storageProvider, storageKey }) {
  if (storageProvider === "vercel-blob") {
    if (!process.env.BLOB_READ_WRITE_TOKEN) {
      throw new NoteStorageError(
        "BLOB_READ_WRITE_TOKEN is required to read Vercel Blob documents.",
        503
      );
    }
    try {
      const result = await blobGet(storageKey, {
        access: "private",
        useCache: false,
      });
      if (!result || result.statusCode !== 200 || !result.stream) {
        throw new NoteStorageError("Stored document could not be found.", 404);
      }
      const arrayBuf = await new Response(result.stream).arrayBuffer();
      return Buffer.from(arrayBuf);
    } catch (err) {
      if (err instanceof NoteStorageError) throw err;
      throw new NoteStorageError(
        err?.message || "Failed to read document from Vercel Blob.",
        502
      );
    }
  }

  const fullPath = resolveSafeLocalPath(storageKey);
  try {
    return await readFile(fullPath);
  } catch (err) {
    if (err?.code === "ENOENT") {
      throw new NoteStorageError("Stored document file could not be found.", 404);
    }
    throw new NoteStorageError("Failed to read stored document.", 500);
  }
}

export async function deletePrivateNoteFile({ storageProvider, storageKey }) {
  if (!storageKey) return;

  if (storageProvider === "vercel-blob") {
    if (!process.env.BLOB_READ_WRITE_TOKEN) return;
    try {
      await blobDel(storageKey);
    } catch (err) {
      console.warn("[StudyPlanner BlobDeleteWarn]", err?.message || err);
    }
    return;
  }

  try {
    const fullPath = resolveSafeLocalPath(storageKey);
    await rm(fullPath, { force: true });
  } catch (err) {
    console.warn("[StudyPlanner LocalStorageDeleteWarn]", err?.message || err);
  }
}

export async function getShortLivedAccessUrl({
  documentId,
  userId,
  ttlSeconds = 120,
}) {
  const signedToken = issueShortLivedFileToken({
    documentId,
    userId,
    ttlSeconds,
  });
  return {
    url: `/api/notes/${documentId}/file?token=${encodeURIComponent(signedToken)}`,
    expiresInSeconds: ttlSeconds,
  };
}
