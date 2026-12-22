import { NextResponse } from "next/server";

export const maxDuration = 60;
import { connection } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth-server";
import {
  NOTE_FILE_TYPE_META,
  NOTE_PROCESSING_STATUS,
  detectNoteFileType,
  getMaxNoteFileSizeBytes,
  hasUnsafeFilenamePath,
  sanitizeFilenameForHeader,
  sanitizeNoteTitle,
  validateFileSignature,
} from "@/lib/notes/note-utils";
import {
  deletePrivateNoteFile,
  generateNoteStorageKey,
  getStorageProvider,
  savePrivateNoteFile,
} from "@/lib/storage/note-storage";
import {
  getNotesLibraryData,
  processNoteDocument,
} from "@/lib/server/notes-service";
import { handleApiError, jsonError } from "@/lib/server/api-helpers";

export async function GET(request) {
  await connection();
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  try {
    const data = await getNotesLibraryData(userId);
    return NextResponse.json(data, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return handleApiError(
      error,
      "Failed to load AI Notes Studio library.",
      "GET /api/notes"
    );
  }
}

export async function POST(request) {
  const { userId, unauthorizedResponse } = await requireApiSession(request);
  if (unauthorizedResponse) return unauthorizedResponse;

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return jsonError("Expected multipart/form-data file upload.", 400);
  }

  const file = formData.get("file");
  if (!file || typeof file.arrayBuffer !== "function") {
    return jsonError("Please attach a PDF, DOCX, or TXT file.", 400);
  }

  const rawFileName = String(file.name || "");
  if (hasUnsafeFilenamePath(rawFileName)) {
    return jsonError("Invalid or unsafe file name.", 400);
  }

  const originalFileName = sanitizeFilenameForHeader(rawFileName);
  const fileType = detectNoteFileType(originalFileName, file.type);
  if (!fileType) {
    return jsonError(
      "Unsupported file format. Only PDF, DOCX, and TXT files are allowed.",
      400
    );
  }

  const maxBytes = getMaxNoteFileSizeBytes();
  if (!file.size || file.size <= 0) {
    return jsonError("Uploaded file is empty.", 400);
  }
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return jsonError(
      `File exceeds the maximum limit of ${maxMb} MB.`,
      413
    );
  }

  const rawSubjectId = formData.get("subjectId");
  const subjectId =
    typeof rawSubjectId === "string" && rawSubjectId.trim()
      ? rawSubjectId.trim()
      : null;

  if (subjectId) {
    const ownedSubject = await prisma.subject.findFirst({
      where: { id: subjectId, userId },
      select: { id: true },
    });
    if (!ownedSubject) {
      return jsonError("Selected subject was not found.", 400);
    }
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length === 0) {
    return jsonError("Uploaded file is empty.", 400);
  }
  if (buffer.length > maxBytes) {
    return jsonError("Uploaded file exceeds the allowed size limit.", 413);
  }

  const signatureCheck = validateFileSignature(buffer, fileType);
  if (!signatureCheck.valid) {
    return jsonError(signatureCheck.error, 400);
  }

  const title = sanitizeNoteTitle(formData.get("title"), originalFileName);
  const canonicalMime = NOTE_FILE_TYPE_META[fileType].mimeTypes[0];

  let storageKey = null;
  let storageProvider = null;

  try {
    getStorageProvider();
    storageKey = generateNoteStorageKey(userId, fileType);
    const saved = await savePrivateNoteFile({
      storageKey,
      buffer,
      contentType: canonicalMime,
    });
    storageProvider = saved.storageProvider;

    const createdDoc = await prisma.noteDocument.create({
      data: {
        userId,
        subjectId,
        title,
        originalFileName,
        fileType,
        mimeType: canonicalMime,
        fileSize: buffer.length,
        storageProvider,
        storageKey,
        processingStatus: NOTE_PROCESSING_STATUS.UPLOADING,
      },
    });

    const processedDoc = await processNoteDocument(createdDoc.id, userId, buffer);
    revalidatePath("/notes");

    const status =
      processedDoc.processingStatus === NOTE_PROCESSING_STATUS.READY ? 201 : 201;

    return NextResponse.json({ document: processedDoc }, { status });
  } catch (err) {
    if (storageKey && storageProvider) {
      await deletePrivateNoteFile({ storageProvider, storageKey });
    }
    return handleApiError(err, "Failed to upload document.", "POST /api/notes");
  }
}
