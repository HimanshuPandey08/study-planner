"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookOpen,
  ExternalLink,
  FileText,
  FolderEdit,
  MoreVertical,
  Pencil,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatDisplayDate, toDateKeyInTimezone } from "@/lib/date-utils";
import {
  NOTE_FILE_TYPE_META,
  NOTE_PROCESSING_META,
  NOTE_PROCESSING_STATUS,
  formatFileSize,
} from "@/lib/notes/note-utils";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";

export function NoteDocumentCard({
  document,
  subject,
  dateFormat = "MMM D, YYYY",
  timezone = "Asia/Kolkata",
  layout = "grid",
  onRename,
  onChangeSubject,
  onDelete,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const handleOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      window.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [menuOpen]);

  const fileMeta =
    NOTE_FILE_TYPE_META[document.fileType] || NOTE_FILE_TYPE_META.TXT;
  const statusMeta =
    NOTE_PROCESSING_META[document.processingStatus] ||
    NOTE_PROCESSING_META.READY;
  const uploadedDateKey = toDateKeyInTimezone(document.createdAt, timezone);
  const uploadedLabel = uploadedDateKey
    ? formatDisplayDate(uploadedDateKey, dateFormat)
    : "";
  const isReady = document.processingStatus === NOTE_PROCESSING_STATUS.READY;
  const isFailed = document.processingStatus === NOTE_PROCESSING_STATUS.FAILED;

  return (
    <div
      className={`bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--border-hover)] rounded-2xl p-4 sm:p-5 shadow-[var(--card-shadow)] transition-all flex ${
        layout === "list"
          ? "flex-col sm:flex-row sm:items-center justify-between gap-4"
          : "flex-col justify-between gap-4"
      }`}
    >
      <div className="min-w-0 flex-1 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)] text-[var(--accent-blue)] flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <Link
                href={`/notes/${document.id}`}
                className="text-sm sm:text-base font-semibold text-[var(--text-primary)] hover:text-[var(--accent-blue)] transition-colors line-clamp-1 break-all"
              >
                {document.title}
              </Link>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {document.originalFileName} • {formatFileSize(document.fileSize)}
                {document.pageCount ? ` • ${document.pageCount}p` : ""}
              </p>
            </div>
          </div>

          <div className="relative shrink-0" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label={`Actions for "${document.title}"`}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
            >
              <MoreVertical className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-1 w-48 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] shadow-xl p-1.5 z-30"
              >
                <Link
                  href={`/notes/${document.id}`}
                  role="menuitem"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)]"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
                  Open Workspace
                </Link>
                {isReady && (
                  <Link
                    href={`/notes/${document.id}#generate`}
                    role="menuitem"
                    onClick={() => setMenuOpen(false)}
                    className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)]"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-[var(--accent-indigo)]" />
                    Generate Resources
                  </Link>
                )}
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onRename?.(document);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  Rename
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onChangeSubject?.(document);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--surface-secondary)] cursor-pointer"
                >
                  <FolderEdit className="h-3.5 w-3.5 text-[var(--text-secondary)]" />
                  Change Subject
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    onDelete?.(document);
                  }}
                  className="w-full flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-[var(--accent-pink-text)] hover:bg-[var(--accent-pink)]/12 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Badge className={fileMeta.badgeClass}>{fileMeta.label}</Badge>
          <Badge className={statusMeta.badgeClass}>{statusMeta.label}</Badge>
          {subject ? (
            <Badge
              dotColor={subject.color}
              className="bg-[var(--surface-secondary)] text-[var(--text-primary)] border-[var(--border-subtle)]"
            >
              {subject.name}
            </Badge>
          ) : (
            <Badge className="bg-[var(--surface-secondary)] text-[var(--text-muted)] border-[var(--border-subtle)]">
              <BookOpen className="h-3 w-3" />
              Unassigned
            </Badge>
          )}
        </div>

        {isFailed && document.processingError && (
          <div className="flex items-start gap-1.5 rounded-xl bg-[#E5486D]/10 border border-[#E5486D]/25 px-2.5 py-2 text-[11px] text-[#C84B7F] dark:text-[#F7A6CA]">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
            <span className="line-clamp-2">{document.processingError}</span>
          </div>
        )}
      </div>

      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${
          layout === "list"
            ? "sm:flex-col sm:items-end shrink-0"
            : "pt-3 border-t border-[var(--border-divider)]"
        }`}
      >
        <div className="text-xs text-[var(--text-secondary)]">
          <span className="font-semibold text-[var(--text-primary)]">
            {document.generationCount || 0}
          </span>{" "}
          resource{document.generationCount === 1 ? "" : "s"} •{" "}
          <span>{uploadedLabel}</span>
        </div>

        <div className="flex items-center gap-2">
          <Link href={`/notes/${document.id}`}>
            <Button size="sm" variant={isReady ? "primary" : "secondary"}>
              {isReady ? (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  Open Studio
                </>
              ) : (
                "Inspect"
              )}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
