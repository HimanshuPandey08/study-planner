export const NOTE_FILE_TYPES = {
  PDF: "PDF",
  DOCX: "DOCX",
  TXT: "TXT",
};

export const NOTE_PROCESSING_STATUS = {
  UPLOADING: "UPLOADING",
  PROCESSING: "PROCESSING",
  READY: "READY",
  FAILED: "FAILED",
};

export const NOTE_GENERATION_TYPES = {
  SUMMARY: "SUMMARY",
  REVISION: "REVISION",
  FLASHCARDS: "FLASHCARDS",
  QUESTIONS: "QUESTIONS",
};

export const NOTE_GENERATION_STATUS = {
  GENERATING: "GENERATING",
  READY: "READY",
  FAILED: "FAILED",
  RATE_LIMITED: "RATE_LIMITED",
};

export const FLASHCARD_DIFFICULTIES = {
  EASY: "EASY",
  MEDIUM: "MEDIUM",
  HARD: "HARD",
  MIXED: "MIXED",
};

export const FLASHCARD_REVIEW_STATUS = {
  UNREVIEWED: "UNREVIEWED",
  KNOWN: "KNOWN",
  NEEDS_REVISION: "NEEDS_REVISION",
};

export const SUMMARY_LENGTHS = {
  SHORT: "SHORT",
  MEDIUM: "MEDIUM",
  DETAILED: "DETAILED",
};

export const REVISION_DEPTHS = {
  QUICK: "QUICK",
  STANDARD: "STANDARD",
  DETAILED: "DETAILED",
};

export const QUESTION_TYPES = {
  MCQ: "MCQ",
  SHORT_ANSWER: "SHORT_ANSWER",
  LONG_ANSWER: "LONG_ANSWER",
};

export const MAX_NOTE_TITLE_LENGTH = 120;
export const DEFAULT_MAX_NOTE_FILE_SIZE_MB = 10;
export const DEFAULT_CHUNK_SIZE = 4500;
export const DEFAULT_CHUNK_OVERLAP = 350;
export const MAX_DOCUMENT_CHUNKS = 120;

export const NOTE_FILE_ACCEPT =
  ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

export const NOTE_FILE_TYPE_META = {
  PDF: {
    label: "PDF",
    ext: "pdf",
    mimeTypes: ["application/pdf"],
    badgeClass:
      "bg-[#E5486D]/12 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/28",
  },
  DOCX: {
    label: "DOCX",
    ext: "docx",
    mimeTypes: [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ],
    badgeClass:
      "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25",
  },
  TXT: {
    label: "TXT",
    ext: "txt",
    mimeTypes: ["text/plain"],
    badgeClass:
      "bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25",
  },
};

export const NOTE_PROCESSING_META = {
  UPLOADING: {
    label: "Uploading",
    badgeClass:
      "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25",
  },
  PROCESSING: {
    label: "Processing",
    badgeClass:
      "bg-[var(--accent-orange)]/12 text-[var(--accent-orange-text)] border-[var(--accent-orange)]/28",
  },
  READY: {
    label: "Ready",
    badgeClass:
      "bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25",
  },
  FAILED: {
    label: "Failed",
    badgeClass:
      "bg-[#E5486D]/12 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/28",
  },
};

export const NOTE_GENERATION_META = {
  SUMMARY: {
    label: "Summary",
    badgeClass:
      "bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25",
  },
  REVISION: {
    label: "Revision Notes",
    badgeClass:
      "bg-[var(--accent-purple)]/14 text-[#6D28D9] dark:text-[#C4B5FD] border-[var(--accent-purple)]/28",
  },
  FLASHCARDS: {
    label: "Flashcards",
    badgeClass:
      "bg-[var(--accent-orange)]/12 text-[var(--accent-orange-text)] border-[var(--accent-orange)]/28",
  },
  QUESTIONS: {
    label: "Practice Questions",
    badgeClass:
      "bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25",
  },
};

export function getMaxNoteFileSizeBytes(env = process.env) {
  const mb = Number(env?.NOTES_MAX_FILE_SIZE_MB || DEFAULT_MAX_NOTE_FILE_SIZE_MB);
  if (!Number.isFinite(mb) || mb <= 0 || mb > 50) {
    return DEFAULT_MAX_NOTE_FILE_SIZE_MB * 1024 * 1024;
  }
  return Math.floor(mb * 1024 * 1024);
}

export function formatFileSize(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(2)} MB`;
}

export function detectNoteFileType(fileName = "", mimeType = "") {
  const cleanName = String(fileName || "").trim().toLowerCase();
  const ext = cleanName.includes(".") ? cleanName.split(".").pop() : "";
  const cleanMime = String(mimeType || "").trim().toLowerCase().split(";")[0];

  if (ext === "pdf") {
    if (!cleanMime || cleanMime === "application/pdf" || cleanMime === "application/octet-stream") {
      return NOTE_FILE_TYPES.PDF;
    }
    return null;
  }
  if (ext === "docx") {
    if (
      !cleanMime ||
      cleanMime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document" ||
      cleanMime === "application/octet-stream" ||
      cleanMime === "application/zip"
    ) {
      return NOTE_FILE_TYPES.DOCX;
    }
    return null;
  }
  if (ext === "txt") {
    if (!cleanMime || cleanMime === "text/plain" || cleanMime === "application/octet-stream") {
      return NOTE_FILE_TYPES.TXT;
    }
    return null;
  }
  return null;
}

export function sanitizeFilenameForHeader(fileName = "document.txt") {
  const base = String(fileName || "document")
    .replace(/[/\\]/g, "_")
    .replace(/[\r\n\t\x00-\x1f\x7f"<>|:*?]/g, "_")
    .replace(/\s+/g, " ")
    .trim();
  return (base || "document").slice(0, 160);
}

export function hasUnsafeFilenamePath(fileName = "") {
  const raw = String(fileName || "");
  return (
    !raw.trim() ||
    raw.includes("..") ||
    raw.includes("/") ||
    raw.includes("\\") ||
    /[\x00-\x1f]/.test(raw)
  );
}

export function sanitizeNoteTitle(rawTitle, fallbackFileName = "Untitled Notes") {
  const fromInput = typeof rawTitle === "string" ? rawTitle.trim() : "";
  if (fromInput) {
    return fromInput.slice(0, MAX_NOTE_TITLE_LENGTH);
  }
  const cleanFile = sanitizeFilenameForHeader(fallbackFileName);
  const withoutExt = cleanFile.replace(/\.(pdf|docx|txt)$/i, "").trim();
  return (withoutExt || "Untitled Notes").slice(0, MAX_NOTE_TITLE_LENGTH);
}

export function validateFileSignature(buffer, fileType) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { valid: false, error: "Uploaded file is empty." };
  }

  if (fileType === NOTE_FILE_TYPES.PDF) {
    const head = buffer.subarray(0, 1024).toString("latin1");
    if (!head.includes("%PDF-")) {
      return {
        valid: false,
        error: "File content is not a valid PDF document.",
      };
    }
    return { valid: true };
  }

  if (fileType === NOTE_FILE_TYPES.DOCX) {
    // DOCX files are OpenXML ZIP archives starting with PK\x03\x04
    const isZip =
      buffer.length >= 4 &&
      buffer[0] === 0x50 &&
      buffer[1] === 0x4b &&
      (buffer[2] === 0x03 || buffer[2] === 0x05) &&
      (buffer[3] === 0x04 || buffer[3] === 0x06);

    if (!isZip) {
      return {
        valid: false,
        error: "File content is not a valid DOCX archive.",
      };
    }
    const archiveStr = buffer.toString("latin1");
    if (
      !archiveStr.includes("word/document.xml") &&
      !archiveStr.includes("[Content_Types].xml")
    ) {
      return {
        valid: false,
        error: "DOCX archive is missing required Word document structure.",
      };
    }
    return { valid: true };
  }

  if (fileType === NOTE_FILE_TYPES.TXT) {
    if (buffer.includes(0x00)) {
      return {
        valid: false,
        error: "TXT file contains binary null bytes and cannot be processed as plain text.",
      };
    }
    return { valid: true };
  }

  return { valid: false, error: "Unsupported file type." };
}

export function normalizeExtractedText(text = "") {
  return String(text || "")
    .replace(/\u0000/g, "")
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .replace(/[\t ]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function findSentenceBoundary(text, start, maxEnd) {
  if (maxEnd >= text.length) return text.length;
  const slice = text.slice(start, maxEnd);
  const minAccepted = Math.floor(slice.length * 0.55);

  const paraIdx = slice.lastIndexOf("\n\n");
  if (paraIdx >= minAccepted) return start + paraIdx + 2;

  const lineIdx = slice.lastIndexOf("\n");
  if (lineIdx >= minAccepted) return start + lineIdx + 1;

  for (let i = slice.length - 1; i >= minAccepted; i -= 1) {
    const ch = slice[i];
    const next = slice[i + 1];
    if ((ch === "." || ch === "!" || ch === "?") && (!next || /\s/.test(next))) {
      return start + i + 1;
    }
  }

  const spaceIdx = slice.lastIndexOf(" ");
  if (spaceIdx >= minAccepted) return start + spaceIdx + 1;

  return maxEnd;
}

/**
 * Splits normalized page segments into ordered chunks with page range metadata
 * and sentence-preserving overlap for AI synthesis.
 */
export function chunkDocumentPages(pages = [], options = {}) {
  const chunkSize = Math.max(800, Number(options.chunkSize) || DEFAULT_CHUNK_SIZE);
  const overlap = Math.min(
    Math.floor(chunkSize / 3),
    Math.max(0, Number(options.overlap) ?? DEFAULT_CHUNK_OVERLAP)
  );
  const maxChunks = Math.max(1, Number(options.maxChunks) || MAX_DOCUMENT_CHUNKS);

  const cleanPages = pages
    .map((p) => ({
      pageNumber: Number.isInteger(p?.pageNumber) ? p.pageNumber : null,
      text: normalizeExtractedText(p?.text || ""),
    }))
    .filter((p) => p.text.length > 0);

  if (cleanPages.length === 0) return [];

  // Build combined text with exact offset -> pageNumber spans
  const spans = [];
  let combined = "";

  for (const page of cleanPages) {
    const sep = combined.length > 0 ? "\n\n" : "";
    const startOffset = combined.length + sep.length;
    combined += `${sep}${page.text}`;
    spans.push({
      start: startOffset,
      end: combined.length,
      pageNumber: page.pageNumber,
    });
  }

  const resolvePageRange = (startOffset, endOffset) => {
    const touched = spans
      .filter(
        (s) =>
          s.pageNumber !== null && s.end > startOffset && s.start < endOffset
      )
      .map((s) => s.pageNumber);
    if (touched.length === 0) return { pageStart: null, pageEnd: null };
    return {
      pageStart: Math.min(...touched),
      pageEnd: Math.max(...touched),
    };
  };

  const chunks = [];
  let cursor = 0;

  while (cursor < combined.length && chunks.length < maxChunks) {
    const rawEnd = Math.min(combined.length, cursor + chunkSize);
    const end = findSentenceBoundary(combined, cursor, rawEnd);
    const slice = combined.slice(cursor, end).trim();

    if (slice.length > 0) {
      const { pageStart, pageEnd } = resolvePageRange(cursor, end);
      chunks.push({
        chunkIndex: chunks.length,
        content: slice,
        charCount: slice.length,
        pageStart,
        pageEnd,
      });
    }

    if (end >= combined.length) break;
    const nextCursor = Math.max(cursor + 1, end - overlap);
    cursor = nextCursor;
  }

  return chunks;
}

export function filterNoteDocuments(documents = [], filters = {}, subjectMap = null) {
  const {
    subjectId = "ALL",
    fileType = "ALL",
    status = "ALL",
    search = "",
  } = filters;
  const query = search.trim().toLowerCase();

  return documents.filter((doc) => {
    if (subjectId === "UNASSIGNED") {
      if (doc.subjectId) return false;
    } else if (subjectId !== "ALL" && doc.subjectId !== subjectId) {
      return false;
    }

    if (fileType !== "ALL" && doc.fileType !== fileType) {
      return false;
    }

    if (status !== "ALL" && doc.processingStatus !== status) {
      return false;
    }

    if (query) {
      const subjName = subjectMap?.get(doc.subjectId)?.name || "";
      const hay = `${doc.title || ""} ${doc.originalFileName || ""} ${subjName}`.toLowerCase();
      if (!hay.includes(query)) return false;
    }

    return true;
  });
}

export function sortNoteDocuments(documents = [], sortBy = "newest") {
  return [...documents].sort((a, b) => {
    if (sortBy === "oldest") {
      return (a.createdAt || "").localeCompare(b.createdAt || "");
    }
    if (sortBy === "title") {
      return (a.title || "").localeCompare(b.title || "", undefined, {
        sensitivity: "base",
      });
    }
    if (sortBy === "size") {
      return (Number(b.fileSize) || 0) - (Number(a.fileSize) || 0);
    }
    if (sortBy === "resources") {
      return (Number(b.generationCount) || 0) - (Number(a.generationCount) || 0);
    }
    return (b.createdAt || "").localeCompare(a.createdAt || "");
  });
}
