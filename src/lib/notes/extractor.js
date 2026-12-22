import "server-only";
import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";
import {
  NOTE_FILE_TYPES,
  normalizeExtractedText,
} from "./note-utils.js";

export class DocumentExtractionError extends Error {
  constructor(message, { isScannedPdf = false, statusCode = 422 } = {}) {
    super(message);
    this.name = "DocumentExtractionError";
    this.isScannedPdf = isScannedPdf;
    this.statusCode = statusCode;
  }
}

function countWords(text) {
  const clean = text.trim();
  if (!clean) return 0;
  return clean.split(/\s+/).length;
}

/**
 * Extracts normalized page-preserving text from PDF, DOCX, and TXT buffers.
 * Detects scanned/image-only PDFs cleanly so callers can present an OCR-required message.
 */
export async function extractDocumentText(buffer, fileType) {
  if (!buffer || buffer.length === 0) {
    throw new DocumentExtractionError("Document file is empty.");
  }

  if (fileType === NOTE_FILE_TYPES.TXT) {
    const rawText = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
    const normalized = normalizeExtractedText(rawText);
    const nonWs = normalized.replace(/\s+/g, "");
    if (nonWs.length < 10) {
      throw new DocumentExtractionError(
        "The text file does not contain enough readable content."
      );
    }
    return {
      pageCount: null,
      wordCount: countWords(normalized),
      charCount: normalized.length,
      pages: [{ pageNumber: null, text: normalized }],
    };
  }

  if (fileType === NOTE_FILE_TYPES.DOCX) {
    let result;
    try {
      result = await mammoth.extractRawText({ buffer });
    } catch {
      throw new DocumentExtractionError(
        "Could not read this DOCX file. It may be corrupted or encrypted."
      );
    }

    const normalized = normalizeExtractedText(result?.value || "");
    const nonWs = normalized.replace(/\s+/g, "");
    if (nonWs.length < 10) {
      throw new DocumentExtractionError(
        "The DOCX document does not contain enough readable text."
      );
    }
    return {
      pageCount: null,
      wordCount: countWords(normalized),
      charCount: normalized.length,
      pages: [{ pageNumber: null, text: normalized }],
    };
  }

  if (fileType === NOTE_FILE_TYPES.PDF) {
    const uint8 = new Uint8Array(buffer);
    let pdfProxy = null;

    try {
      pdfProxy = await getDocumentProxy(uint8);
      const totalPages = Number(pdfProxy?.numPages) || 0;
      const extracted = await extractText(pdfProxy, { mergePages: false });
      const rawPages = Array.isArray(extracted?.text)
        ? extracted.text
        : [String(extracted?.text || "")];

      const pages = rawPages.map((pageText, idx) => ({
        pageNumber: idx + 1,
        text: normalizeExtractedText(pageText),
      }));

      const nonEmptyPages = pages.filter((p) => p.text.length > 0);
      const combinedText = nonEmptyPages.map((p) => p.text).join("\n\n");
      const nonWsChars = combinedText.replace(/\s+/g, "").length;
      const effectivePages = totalPages || pages.length || 1;
      const avgNonWsPerPage = nonWsChars / effectivePages;

      if (nonWsChars < 30 || (effectivePages >= 2 && avgNonWsPerPage < 20 && nonWsChars < 120)) {
        throw new DocumentExtractionError(
          "This PDF appears to be scanned or image-based with little selectable text. OCR processing is required before AI notes can be generated.",
          { isScannedPdf: true }
        );
      }

      return {
        pageCount: effectivePages,
        wordCount: countWords(combinedText),
        charCount: combinedText.length,
        pages: nonEmptyPages,
      };
    } catch (err) {
      if (err instanceof DocumentExtractionError) throw err;
      throw new DocumentExtractionError(
        "Could not extract text from this PDF. It may be corrupted or password-protected."
      );
    } finally {
      if (pdfProxy?.destroy) {
        try {
          await pdfProxy.destroy();
        } catch {
          // Ignore cleanup errors
        }
      }
    }
  }

  throw new DocumentExtractionError("Unsupported document format.", {
    statusCode: 400,
  });
}
