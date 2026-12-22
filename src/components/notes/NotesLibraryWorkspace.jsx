"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  FileText,
  Info,
  Layers,
  LayoutGrid,
  List,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Target,
} from "lucide-react";
import {
  MAX_NOTE_TITLE_LENGTH,
  NOTE_FILE_TYPES,
  filterNoteDocuments,
  sortNoteDocuments,
} from "@/lib/notes/note-utils";
import { useApp } from "@/context/AppProvider";
import { Button } from "@/components/common/Button";
import { EmptyState } from "@/components/common/EmptyState";
import { Modal } from "@/components/common/Modal";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { SpeederLoader } from "@/components/common/SpeederLoader";
import { UploadNoteModal } from "./UploadNoteModal";
import { NoteDocumentCard } from "./NoteDocumentCard";

const DEFAULT_FILTERS = {
  subjectId: "ALL",
  fileType: "ALL",
  search: "",
  sortBy: "newest",
};

export function NotesLibraryWorkspace() {
  const { subjects, subjectMap, settings, notify } = useApp();

  const [documents, setDocuments] = useState([]);
  const [stats, setStats] = useState({
    totalDocuments: 0,
    totalResources: 0,
    totalFlashcards: 0,
    totalPracticeSessions: 0,
  });
  const [diagnostics, setDiagnostics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [layout, setLayout] = useState("grid");
  const [uploadOpen, setUploadOpen] = useState(false);

  const [renamingDoc, setRenamingDoc] = useState(null);
  const [renameValue, setRenameValue] = useState("");
  const [subjectDoc, setSubjectDoc] = useState(null);
  const [subjectValue, setSubjectValue] = useState("");
  const [deletingDoc, setDeletingDoc] = useState(null);
  const [savingAction, setSavingAction] = useState(false);

  const fetchLibrary = useCallback(async ({ showSpinner = true } = {}) => {
    if (showSpinner) setLoading(true);
    setLoadError("");
    try {
      const res = await fetch("/api/notes", {
        cache: "no-store",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Failed to load notes (${res.status}).`);
      }
      setDocuments(data.documents || []);
      setStats(
        data.stats || {
          totalDocuments: 0,
          totalResources: 0,
          totalFlashcards: 0,
          totalPracticeSessions: 0,
        }
      );
      setDiagnostics(data.diagnostics || null);
    } catch (err) {
      setLoadError(err?.message || "Unable to load AI Notes Studio.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/notes", { cache: "no-store", credentials: "include" })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || `Failed to load notes (${res.status}).`);
        }
        return data;
      })
      .then((data) => {
        if (!active) return;
        setDocuments(data.documents || []);
        setStats(
          data.stats || {
            totalDocuments: 0,
            totalResources: 0,
            totalFlashcards: 0,
            totalPracticeSessions: 0,
          }
        );
        setDiagnostics(data.diagnostics || null);
        setLoadError("");
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.message || "Unable to load AI Notes Studio.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredDocuments = useMemo(() => {
    const filtered = filterNoteDocuments(documents, filters, subjectMap);
    return sortNoteDocuments(filtered, filters.sortBy);
  }, [documents, filters, subjectMap]);

  const hasActiveFilter =
    filters.subjectId !== "ALL" ||
    filters.fileType !== "ALL" ||
    Boolean(filters.search.trim());

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!renamingDoc || savingAction) return;
    const clean = renameValue.trim();
    if (!clean) return;

    setSavingAction(true);
    try {
      const res = await fetch(`/api/notes/${renamingDoc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: clean }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Failed to rename document.");
      }
      setDocuments((prev) =>
        prev.map((d) => (d.id === renamingDoc.id ? data.document : d))
      );
      notify("Document renamed.");
      setRenamingDoc(null);
    } catch (err) {
      notify(err?.message || "Could not rename document.", "error");
    } finally {
      setSavingAction(false);
    }
  };

  const handleSubjectSubmit = async (e) => {
    e.preventDefault();
    if (!subjectDoc || savingAction) return;
    setSavingAction(true);
    try {
      const res = await fetch(`/api/notes/${subjectDoc.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: subjectValue || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update subject.");
      }
      setDocuments((prev) =>
        prev.map((d) => (d.id === subjectDoc.id ? data.document : d))
      );
      notify("Subject updated.");
      setSubjectDoc(null);
    } catch (err) {
      notify(err?.message || "Could not update subject.", "error");
    } finally {
      setSavingAction(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deletingDoc || savingAction) return;
    setSavingAction(true);
    try {
      const res = await fetch(`/api/notes/${deletingDoc.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Failed to delete document.");
      }
      setDocuments((prev) => prev.filter((d) => d.id !== deletingDoc.id));
      notify("Document and generated study resources deleted.");
      setDeletingDoc(null);
      fetchLibrary();
    } catch (err) {
      notify(err?.message || "Could not delete document.", "error");
    } finally {
      setSavingAction(false);
    }
  };

  const statCards = [
    {
      label: "Total Documents",
      value: stats.totalDocuments,
      icon: FileText,
      accentBg: "bg-[var(--accent-blue)]/12",
      accentText: "text-[var(--accent-blue)]",
    },
    {
      label: "Generated Resources",
      value: stats.totalResources,
      icon: Sparkles,
      accentBg: "bg-[var(--accent-purple)]/14",
      accentText: "text-[var(--accent-indigo)]",
    },
    {
      label: "Flashcards",
      value: stats.totalFlashcards,
      icon: Layers,
      accentBg: "bg-[var(--accent-orange)]/12",
      accentText: "text-[var(--accent-orange)]",
    },
    {
      label: "Practice Sessions",
      value: stats.totalPracticeSessions,
      icon: Target,
      accentBg: "bg-[var(--accent-green)]/12",
      accentText: "text-[var(--accent-green)]",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Studio Header */}
      <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-[var(--card-shadow)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--accent-indigo)]/12 text-[var(--accent-indigo)] text-xs font-semibold mb-2">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Powered by Google Gemini</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight">
            AI Notes Studio
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)] max-w-2xl">
            Upload your study materials and turn them into summaries, revision notes, flashcards, and practice questions.
          </p>
        </div>

        <Button
          onClick={() => setUploadOpen(true)}
          className="shrink-0 self-start sm:self-center"
        >
          <Plus className="h-4 w-4" />
          Upload Notes
        </Button>
      </div>

      {/* Gemini API Key / Storage Notice if unconfigured */}
      {diagnostics && !diagnostics.ai?.configured && (
        <div
          role="status"
          className="rounded-2xl border border-[var(--accent-orange)]/35 bg-[var(--accent-orange)]/10 px-4 py-3 text-xs text-[var(--text-primary)] flex items-start gap-2.5"
        >
          <Info className="h-4 w-4 text-[var(--accent-orange)] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-semibold">
              GEMINI_API_KEY is not configured yet
            </p>
            <p className="text-[var(--text-secondary)]">
              You can upload and extract PDF, DOCX, and TXT materials right now. To generate AI summaries, revision notes, flashcards, and practice questions with{" "}
              <code className="font-mono text-[11px]">{diagnostics.ai?.model}</code>, add{" "}
              <code className="font-mono text-[11px]">GEMINI_API_KEY</code> to your server environment (never{" "}
              <code className="font-mono text-[11px]">NEXT_PUBLIC_</code>).
            </p>
          </div>
        </div>
      )}

      {/* Library Summary Metrics */}
      <section aria-label="AI Notes Studio summary counts">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-4 shadow-[var(--card-shadow)] flex items-center justify-between gap-3"
              >
                <div>
                  <p className="text-xs font-medium text-[var(--text-secondary)]">
                    {card.label}
                  </p>
                  <p className="mt-1.5 text-2xl font-bold text-[var(--text-primary)] tracking-tight">
                    {card.value}
                  </p>
                </div>
                <div
                  className={`h-10 w-10 rounded-xl ${card.accentBg} ${card.accentText} flex items-center justify-center shrink-0`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Search, Filters & View Mode */}
      <div className="bg-[var(--surface)] border border-[var(--border-subtle)] rounded-2xl p-3.5 shadow-[var(--card-shadow)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0">
          <Search className="h-3.5 w-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="Search uploaded notes"
            value={filters.search}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, search: e.target.value }))
            }
            placeholder="Search by document title, filename, or subject..."
            className="w-full h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter notes by subject"
            value={filters.subjectId}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, subjectId: e.target.value }))
            }
            className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--text-primary)]"
          >
            <option value="ALL">All Subjects</option>
            <option value="UNASSIGNED">Unassigned</option>
            {subjects.map((subj) => (
              <option key={subj.id} value={subj.id}>
                {subj.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter notes by file type"
            value={filters.fileType}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, fileType: e.target.value }))
            }
            className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--text-primary)]"
          >
            <option value="ALL">All Formats</option>
            <option value={NOTE_FILE_TYPES.PDF}>PDF</option>
            <option value={NOTE_FILE_TYPES.DOCX}>DOCX</option>
            <option value={NOTE_FILE_TYPES.TXT}>TXT</option>
          </select>

          <select
            aria-label="Sort notes"
            value={filters.sortBy}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, sortBy: e.target.value }))
            }
            className="h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--text-primary)]"
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="title">Title (A–Z)</option>
            <option value="resources">Most Resources</option>
            <option value="size">File Size</option>
          </select>

          <div
            className="inline-flex items-center p-0.5 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)]"
            role="group"
            aria-label="Notes layout"
          >
            <button
              type="button"
              onClick={() => setLayout("grid")}
              aria-label="Grid view"
              aria-pressed={layout === "grid"}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                layout === "grid"
                  ? "bg-[var(--surface)] text-[var(--accent-blue)] shadow-2xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayout("list")}
              aria-label="List view"
              aria-pressed={layout === "list"}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                layout === "list"
                  ? "bg-[var(--surface)] text-[var(--accent-blue)] shadow-2xs"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="h-9 inline-flex items-center gap-1 px-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] hover:bg-[var(--surface-secondary)] text-xs font-medium text-[var(--text-secondary)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <SpeederLoader label="Loading your Notes Library..." />
      ) : loadError ? (
        <div
          role="alert"
          className="bg-[var(--surface)] border border-[#E5486D]/35 rounded-2xl p-6 text-center space-y-3"
        >
          <AlertCircle className="h-8 w-8 text-[#E5486D] mx-auto" />
          <p className="text-sm font-medium text-[var(--text-primary)]">
            {loadError}
          </p>
          <Button size="sm" variant="secondary" onClick={fetchLibrary}>
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      ) : filteredDocuments.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={
            hasActiveFilter
              ? "No study materials match your filters"
              : "Your AI Notes Studio is empty"
          }
          description={
            hasActiveFilter
              ? "Try clearing your search or subject/format filters."
              : "Upload a PDF, DOCX, or TXT lecture file to generate grounded summaries, revision notes, flashcards, and practice quizzes."
          }
          action={
            hasActiveFilter ? (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setFilters(DEFAULT_FILTERS)}
              >
                Clear Filters
              </Button>
            ) : (
              <Button onClick={() => setUploadOpen(true)}>
                <Plus className="h-4 w-4" />
                Upload Your First Notes
              </Button>
            )
          }
        />
      ) : (
        <div
          className={
            layout === "grid"
              ? "grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
              : "space-y-3"
          }
        >
          {filteredDocuments.map((doc) => (
            <NoteDocumentCard
              key={doc.id}
              document={doc}
              subject={subjectMap.get(doc.subjectId)}
              dateFormat={settings.dateFormat}
              timezone={settings.timezone}
              layout={layout}
              onRename={(d) => {
                setRenamingDoc(d);
                setRenameValue(d.title);
              }}
              onChangeSubject={(d) => {
                setSubjectDoc(d);
                setSubjectValue(d.subjectId || "");
              }}
              onDelete={setDeletingDoc}
            />
          ))}
        </div>
      )}

      <UploadNoteModal
        isOpen={uploadOpen}
        onClose={() => setUploadOpen(false)}
        onUploaded={() => fetchLibrary()}
      />

      {/* Rename Modal */}
      <Modal
        isOpen={Boolean(renamingDoc)}
        onClose={() => !savingAction && setRenamingDoc(null)}
        title="Rename Document"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRenameSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="rename-note-input"
              className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Document Title
            </label>
            <input
              id="rename-note-input"
              type="text"
              required
              maxLength={MAX_NOTE_TITLE_LENGTH}
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setRenamingDoc(null)}
              disabled={savingAction}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingAction || !renameValue.trim()}>
              {savingAction ? "Saving..." : "Save Title"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Change Subject Modal */}
      <Modal
        isOpen={Boolean(subjectDoc)}
        onClose={() => !savingAction && setSubjectDoc(null)}
        title="Change Document Subject"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubjectSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="change-note-subject"
              className="block text-xs font-semibold text-[var(--text-primary)] mb-1.5"
            >
              Subject
            </label>
            <select
              id="change-note-subject"
              value={subjectValue}
              onChange={(e) => setSubjectValue(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
            >
              <option value="">Unassigned</option>
              {subjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.name}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setSubjectDoc(null)}
              disabled={savingAction}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={savingAction}>
              {savingAction ? "Updating..." : "Save Subject"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={Boolean(deletingDoc)}
        onClose={() => !savingAction && setDeletingDoc(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Study Material"
        message={
          deletingDoc
            ? `Are you sure you want to delete "${deletingDoc.title}"? This will also permanently delete its extracted chunks and generated AI resources.`
            : ""
        }
        confirmLabel={savingAction ? "Deleting..." : "Delete Document"}
        confirmDisabled={savingAction}
      />
    </div>
  );
}
