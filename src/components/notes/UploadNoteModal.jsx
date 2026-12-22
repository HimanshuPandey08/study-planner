"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Upload,
  X,
} from "lucide-react";
import {
  MAX_NOTE_TITLE_LENGTH,
  NOTE_FILE_ACCEPT,
  detectNoteFileType,
  formatFileSize,
  getMaxNoteFileSizeBytes,
  sanitizeNoteTitle,
} from "@/lib/notes/note-utils";
import { useApp } from "@/context/AppProvider";
import { Modal } from "@/components/common/Modal";
import { Button } from "@/components/common/Button";
import { ProgressBar } from "@/components/common/ProgressBar";

export function UploadNoteModal({ isOpen, onClose, onUploaded }) {
  const { subjects, notify } = useApp();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadPercent, setUploadPercent] = useState(0);
  const [stageLabel, setStageLabel] = useState("");
  const [error, setError] = useState("");

  const maxBytes = getMaxNoteFileSizeBytes();

  const resetForm = () => {
    setSelectedFile(null);
    setTitle("");
    setSubjectId("");
    setDragActive(false);
    setUploading(false);
    setUploadPercent(0);
    setStageLabel("");
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleClose = () => {
    if (uploading) return;
    resetForm();
    onClose();
  };

  const handlePickFile = (file) => {
    if (!file) return;
    setError("");

    const detected = detectNoteFileType(file.name, file.type);
    if (!detected) {
      setError("Unsupported format. Please select a PDF, DOCX, or TXT file.");
      return;
    }
    if (!file.size || file.size <= 0) {
      setError("This file is empty. Please choose a readable study document.");
      return;
    }
    if (file.size > maxBytes) {
      setError(
        `File is too large (${formatFileSize(file.size)}). Maximum allowed size is ${formatFileSize(maxBytes)}.`
      );
      return;
    }

    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(sanitizeNoteTitle("", file.name));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (uploading) return;
    if (!selectedFile) {
      setError("Please select or drop a PDF, DOCX, or TXT document first.");
      return;
    }

    setUploading(true);
    setError("");
    setUploadPercent(10);
    setStageLabel("Uploading document privately...");

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("title", title.trim() || sanitizeNoteTitle("", selectedFile.name));
    if (subjectId) {
      formData.append("subjectId", subjectId);
    }

    try {
      const responsePayload = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "/api/notes", true);

        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable && evt.total > 0) {
            const pct = Math.min(82, Math.max(12, Math.round((evt.loaded / evt.total) * 82)));
            setUploadPercent(pct);
            if (pct >= 80) {
              setStageLabel("Extracting text and chunking pages...");
            }
          }
        };

        xhr.onload = () => {
          setUploadPercent(100);
          let parsed = null;
          try {
            parsed = JSON.parse(xhr.responseText || "{}");
          } catch {
            parsed = {};
          }
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve(parsed);
          } else if (xhr.status === 413) {
            reject(
              new Error(
                parsed?.error ||
                  "File exceeds the 4 MB serverless upload limit on deployed hosting. Please compress or split the document."
              )
            );
          } else {
            reject(new Error(parsed?.error || `Upload failed (${xhr.status}).`));
          }
        };

        xhr.onerror = () => {
          reject(new Error("Network error while uploading document."));
        };

        xhr.send(formData);
      });

      const doc = responsePayload.document;
      if (doc?.processingStatus === "READY") {
        notify(`"${doc.title}" uploaded and ready for AI generation.`);
      } else {
        notify(
          doc?.processingError ||
            `"${doc?.title || "Document"}" uploaded with a processing notice.`,
          "error"
        );
      }

      resetForm();
      onUploaded?.(doc);
      onClose();
    } catch (err) {
      setError(err?.message || "Failed to upload study material.");
      setUploading(false);
      setUploadPercent(0);
      setStageLabel("");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Upload Study Material"
      subtitle="Upload PDF, DOCX, or TXT notes to extract text and generate summaries, flashcards, and quizzes."
      maxWidth="max-w-lg"
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-[#E5486D]/35 bg-[#E5486D]/10 px-3.5 py-2.5 text-xs text-[#C84B7F] dark:text-[#F7A6CA]"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Drag & Drop Dropzone */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!uploading) setDragActive(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragActive(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            if (uploading) return;
            const dropped = e.dataTransfer?.files?.[0];
            if (dropped) handlePickFile(dropped);
          }}
          className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors ${
            dragActive
              ? "border-[var(--accent-blue)] bg-[var(--accent-blue)]/8"
              : "border-[var(--border-subtle)] bg-[var(--surface-secondary)]/60 hover:border-[var(--border-hover)]"
          }`}
        >
          <input
            ref={fileInputRef}
            id="note-file-input"
            type="file"
            accept={NOTE_FILE_ACCEPT}
            disabled={uploading}
            onChange={(e) => handlePickFile(e.target.files?.[0])}
            className="sr-only"
          />

          {selectedFile ? (
            <div className="flex items-center justify-between gap-3 text-left">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-xl bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {formatFileSize(selectedFile.size)}
                  </p>
                </div>
              </div>
              {!uploading && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = "";
                  }}
                  aria-label="Remove selected file"
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface)] cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="mx-auto h-11 w-11 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-blue)]">
                <Upload className="h-5 w-5" />
              </div>
              <p className="text-sm font-medium text-[var(--text-primary)]">
                Drag and drop your notes here, or{" "}
                <label
                  htmlFor="note-file-input"
                  className="text-[var(--accent-blue)] font-semibold hover:underline cursor-pointer"
                >
                  browse files
                </label>
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Supports PDF, DOCX, and TXT up to {formatFileSize(maxBytes)}. Stored privately.
              </p>
            </div>
          )}
        </div>

        {/* Document Title */}
        <div>
          <label
            htmlFor="note-upload-title"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Document Title
          </label>
          <input
            id="note-upload-title"
            type="text"
            maxLength={MAX_NOTE_TITLE_LENGTH}
            disabled={uploading}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Operating Systems — Chapter 4 Deadlocks"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
          />
        </div>

        {/* Optional Subject Association */}
        <div>
          <label
            htmlFor="note-upload-subject"
            className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
          >
            Subject{" "}
            <span className="text-[var(--text-muted)] font-normal">
              (optional)
            </span>
          </label>
          <select
            id="note-upload-subject"
            disabled={uploading}
            value={subjectId}
            onChange={(e) => setSubjectId(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
          >
            <option value="">Unassigned (General Notes)</option>
            {subjects.map((subj) => (
              <option key={subj.id} value={subj.id}>
                {subj.name}
              </option>
            ))}
          </select>
        </div>

        {uploading && (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/80 p-3 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-primary)] inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
                {stageLabel || "Processing..."}
              </span>
              <span className="font-semibold text-[var(--text-secondary)]">
                {uploadPercent}%
              </span>
            </div>
            <ProgressBar
              value={uploadPercent}
              color="var(--accent-blue)"
              height="h-2"
              label="Upload and extraction progress"
            />
          </div>
        )}

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
          <Button variant="secondary" onClick={handleClose} disabled={uploading}>
            Cancel
          </Button>
          <Button type="submit" disabled={uploading || !selectedFile}>
            {uploading ? "Processing..." : "Upload & Extract"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
