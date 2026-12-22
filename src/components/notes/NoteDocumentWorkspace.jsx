"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  HelpCircle,
  Layers,
  Loader2,
  NotebookPen,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { formatDisplayDate, toDateKeyInTimezone } from "@/lib/date-utils";
import {
  FLASHCARD_DIFFICULTIES,
  NOTE_FILE_TYPE_META,
  NOTE_GENERATION_META,
  NOTE_GENERATION_TYPES,
  NOTE_PROCESSING_META,
  NOTE_PROCESSING_STATUS,
  QUESTION_TYPES,
  REVISION_DEPTHS,
  SUMMARY_LENGTHS,
  formatFileSize,
} from "@/lib/notes/note-utils";
import { useApp } from "@/context/AppProvider";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardHeader } from "@/components/common/Card";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { SpeederLoader } from "@/components/common/SpeederLoader";

const GEN_TABS = [
  { id: NOTE_GENERATION_TYPES.SUMMARY, label: "Summary", icon: FileText },
  {
    id: NOTE_GENERATION_TYPES.REVISION,
    label: "Revision Notes",
    icon: NotebookPen,
  },
  { id: NOTE_GENERATION_TYPES.FLASHCARDS, label: "Flashcards", icon: Layers },
  {
    id: NOTE_GENERATION_TYPES.QUESTIONS,
    label: "Practice Questions",
    icon: HelpCircle,
  },
];

export function NoteDocumentWorkspace({ documentId }) {
  const router = useRouter();
  const { subjects, subjectMap, settings, notify } = useApp();

  const [document, setDocument] = useState(null);
  const [chunksPreview, setChunksPreview] = useState([]);
  const [generations, setGenerations] = useState([]);
  const [fileAccess, setFileAccess] = useState(null);
  const [aiInfo, setAiInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [activeTab, setActiveTab] = useState(NOTE_GENERATION_TYPES.SUMMARY);
  const [summaryLength, setSummaryLength] = useState(SUMMARY_LENGTHS.MEDIUM);
  const [revisionDepth, setRevisionDepth] = useState(REVISION_DEPTHS.STANDARD);
  const [flashcardCount, setFlashcardCount] = useState(10);
  const [flashcardDiff, setFlashcardDiff] = useState(FLASHCARD_DIFFICULTIES.MIXED);
  const [flashcardTopic, setFlashcardTopic] = useState("");
  const [questionType, setQuestionType] = useState(QUESTION_TYPES.MCQ);
  const [questionCount, setQuestionCount] = useState(8);
  const [questionDiff, setQuestionDiff] = useState(FLASHCARD_DIFFICULTIES.MIXED);
  const [questionTopic, setQuestionTopic] = useState("");

  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState("");
  const [reprocessing, setReprocessing] = useState(false);
  const [showChunks, setShowChunks] = useState(false);
  const [deletingDoc, setDeletingDoc] = useState(false);
  const [deletingGen, setDeletingGen] = useState(null);
  const [busyAction, setBusyAction] = useState(false);

  const loadDocument = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch(`/api/notes/${documentId}`, {
        cache: "no-store",
        credentials: "include",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Failed to load document (${res.status}).`);
      }
      setDocument(data.document);
      setChunksPreview(data.chunksPreview || []);
      setGenerations(data.generations || []);
      setFileAccess(data.fileAccess || null);
      setAiInfo(data.ai || null);
    } catch (err) {
      setLoadError(err?.message || "Unable to load this note document.");
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    let active = true;
    fetch(`/api/notes/${documentId}`, {
      cache: "no-store",
      credentials: "include",
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || `Failed to load document (${res.status}).`);
        }
        return data;
      })
      .then((data) => {
        if (!active) return;
        setDocument(data.document);
        setChunksPreview(data.chunksPreview || []);
        setGenerations(data.generations || []);
        setFileAccess(data.fileAccess || null);
        setAiInfo(data.ai || null);
        setLoadError("");
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.message || "Unable to load this note document.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [documentId]);

  const handleSubjectChange = async (newSubjectId) => {
    try {
      const res = await fetch(`/api/notes/${documentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subjectId: newSubjectId || null }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to update subject.");
      setDocument(data.document);
      notify("Document subject updated.");
    } catch (err) {
      notify(err?.message || "Could not update subject.", "error");
    }
  };

  const handleReprocess = async () => {
    if (reprocessing) return;
    setReprocessing(true);
    try {
      const res = await fetch(`/api/notes/${documentId}/process`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Failed to reprocess file.");
      await loadDocument();
      notify("Document processing finished.");
    } catch (err) {
      notify(err?.message || "Reprocessing failed.", "error");
    } finally {
      setReprocessing(false);
    }
  };

  const handleDownloadOriginal = async () => {
    try {
      const res = await fetch(`/api/notes/${documentId}/status`, {
        cache: "no-store",
      });
      const data = await res.json().catch(() => ({}));
      const url = data?.fileAccess?.url || fileAccess?.url;
      if (url) {
        window.open(url, "_blank", "noopener,noreferrer");
      }
    } catch {
      if (fileAccess?.url) {
        window.open(fileAccess.url, "_blank", "noopener,noreferrer");
      }
    }
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (generating) return;

    setGenerating(true);
    setGenError("");

    let endpoint = "";
    let body = {};

    if (activeTab === NOTE_GENERATION_TYPES.SUMMARY) {
      endpoint = `/api/notes/${documentId}/generate/summary`;
      body = { length: summaryLength };
    } else if (activeTab === NOTE_GENERATION_TYPES.REVISION) {
      endpoint = `/api/notes/${documentId}/generate/revision`;
      body = { depth: revisionDepth };
    } else if (activeTab === NOTE_GENERATION_TYPES.FLASHCARDS) {
      endpoint = `/api/notes/${documentId}/generate/flashcards`;
      body = {
        count: Number(flashcardCount),
        difficulty: flashcardDiff,
        topic: flashcardTopic,
      };
    } else {
      endpoint = `/api/notes/${documentId}/generate/questions`;
      body = {
        questionType,
        count: Number(questionCount),
        difficulty: questionDiff,
        topic: questionTopic,
      };
    }

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || `Generation failed (${res.status}).`);
      }

      notify("AI study resource generated and saved.");
      router.push(`/notes/resources/${data.generation.id}`);
    } catch (err) {
      const msg = err?.message || "Failed to generate AI resource.";
      setGenError(msg);
      notify(msg, "error");
      await loadDocument();
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteDocument = async () => {
    if (busyAction) return;
    setBusyAction(true);
    try {
      const res = await fetch(`/api/notes/${documentId}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to delete document.");
      }
      notify("Document deleted.");
      router.push("/notes");
      router.refresh();
    } catch (err) {
      notify(err?.message || "Could not delete document.", "error");
      setBusyAction(false);
    }
  };

  const handleDeleteGeneration = async () => {
    if (!deletingGen || busyAction) return;
    setBusyAction(true);
    try {
      const res = await fetch(`/api/note-generations/${deletingGen.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to delete resource.");
      }
      setGenerations((prev) => prev.filter((g) => g.id !== deletingGen.id));
      notify("Generated resource deleted.");
      setDeletingGen(null);
    } catch (err) {
      notify(err?.message || "Could not delete resource.", "error");
    } finally {
      setBusyAction(false);
    }
  };

  if (loading) {
    return <SpeederLoader label="Loading document workspace..." />;
  }

  if (loadError || !document) {
    return (
      <Card>
        <EmptyState
          icon={AlertCircle}
          title="Could not open note document"
          description={loadError || "Document not found or access denied."}
          action={
            <Link href="/notes">
              <Button size="sm" variant="secondary">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Notes Studio
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const subject = subjectMap.get(document.subjectId);
  const fileMeta = NOTE_FILE_TYPE_META[document.fileType] || NOTE_FILE_TYPE_META.TXT;
  const statusMeta =
    NOTE_PROCESSING_META[document.processingStatus] || NOTE_PROCESSING_META.READY;
  const isReady = document.processingStatus === NOTE_PROCESSING_STATUS.READY;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/notes"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--accent-blue)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to AI Notes Studio
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={handleDownloadOriginal}>
            <Download className="h-3.5 w-3.5" />
            Private Download
          </Button>
          <Button
            size="sm"
            variant="subtleDanger"
            onClick={() => setDeletingDoc(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete Document
          </Button>
        </div>
      </div>

      {/* Document Info Header */}
      <Card>
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className={fileMeta.badgeClass}>{fileMeta.label}</Badge>
              <Badge className={statusMeta.badgeClass}>{statusMeta.label}</Badge>
              {subject && (
                <Badge
                  dotColor={subject.color}
                  className="bg-[var(--surface-secondary)] text-[var(--text-primary)] border-[var(--border-subtle)]"
                >
                  {subject.name}
                </Badge>
              )}
            </div>

            <h2 className="text-xl font-bold text-[var(--text-primary)] tracking-tight break-words">
              {document.title}
            </h2>

            <p className="text-xs text-[var(--text-secondary)]">
              {document.originalFileName} • {formatFileSize(document.fileSize)}
              {document.pageCount ? ` • ${document.pageCount} pages` : ""}
              {document.wordCount ? ` • ${document.wordCount.toLocaleString()} words` : ""}
              {document.chunkCount ? ` • ${document.chunkCount} chunks` : ""}
            </p>
          </div>

          <div className="w-full lg:w-64 shrink-0">
            <label
              htmlFor="doc-subject-select"
              className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1"
            >
              Associated Subject
            </label>
            <select
              id="doc-subject-select"
              value={document.subjectId || ""}
              onChange={(e) => handleSubjectChange(e.target.value)}
              className="w-full h-9 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs font-medium text-[var(--text-primary)]"
            >
              <option value="">Unassigned</option>
              {subjects.map((subj) => (
                <option key={subj.id} value={subj.id}>
                  {subj.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {!isReady && (
          <div className="mt-4 rounded-xl border border-[#E5486D]/30 bg-[#E5486D]/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2 text-xs text-[#C84B7F] dark:text-[#F7A6CA]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  {document.isScannedPdf
                    ? "OCR Required for Scanned PDF"
                    : "Text Processing Issue"}
                </p>
                <p className="mt-0.5">
                  {document.processingError ||
                    "Document text is not ready for AI generation yet."}
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onClick={handleReprocess}
              disabled={reprocessing}
              className="shrink-0"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${reprocessing ? "animate-spin" : ""}`}
              />
              {reprocessing ? "Retrying..." : "Retry Extraction"}
            </Button>
          </div>
        )}

        {chunksPreview.length > 0 && (
          <div className="mt-4 pt-3 border-t border-[var(--border-divider)]">
            <button
              type="button"
              onClick={() => setShowChunks((prev) => !prev)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-blue)] hover:underline cursor-pointer"
            >
              {showChunks ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
              {showChunks
                ? "Hide Extracted Text Preview"
                : `Inspect Extracted Chunks (${document.chunkCount})`}
            </button>

            {showChunks && (
              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {chunksPreview.map((chunk) => (
                  <div
                    key={chunk.id}
                    className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/65 p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[var(--text-secondary)]">
                      <span>Chunk #{chunk.chunkIndex + 1}</span>
                      {chunk.pageStart && (
                        <span>
                          {chunk.pageEnd && chunk.pageEnd !== chunk.pageStart
                            ? `Pages ${chunk.pageStart}–${chunk.pageEnd}`
                            : `Page ${chunk.pageStart}`}
                        </span>
                      )}
                    </div>
                    <p className="text-[var(--text-secondary)] line-clamp-3 leading-relaxed">
                      {chunk.excerpt}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      {/* AI Generation Studio */}
      <Card id="generate">
        <CardHeader
          title="Generate Study Resources"
          subtitle={
            aiInfo?.configured
              ? `Using ${aiInfo.model} — strictly grounded in your uploaded document.`
              : `Configure GEMINI_API_KEY in server environment (${aiInfo?.model || "gemini-3.8-flash"}).`
          }
        />

        {!isReady ? (
          <EmptyState
            compact
            icon={Sparkles}
            title="Document must be Ready before generating AI resources"
            description="Only documents with extracted text chunks can be used with Gemini."
          />
        ) : (
          <form onSubmit={handleGenerate} className="space-y-4">
            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)]"
              role="tablist"
              aria-label="AI resource generator types"
            >
              {GEN_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setGenError("");
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? "bg-[var(--surface)] text-[var(--accent-blue)] shadow-2xs border border-[var(--border-subtle)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {genError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#E5486D]/35 bg-[#E5486D]/10 px-3.5 py-2.5 text-xs text-[#C84B7F] dark:text-[#F7A6CA]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{genError}</span>
              </div>
            )}

            {activeTab === NOTE_GENERATION_TYPES.SUMMARY && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    value: SUMMARY_LENGTHS.SHORT,
                    title: "Short Summary",
                    desc: "Quick 2–4 section core takeaways",
                  },
                  {
                    value: SUMMARY_LENGTHS.MEDIUM,
                    title: "Medium Summary",
                    desc: "Balanced concepts, definitions & examples",
                  },
                  {
                    value: SUMMARY_LENGTHS.DETAILED,
                    title: "Detailed Summary",
                    desc: "Thorough breakdown with formulas & citations",
                  },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSummaryLength(opt.value)}
                    className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                      summaryLength === opt.value
                        ? "border-[var(--accent-blue)] bg-[var(--accent-blue)]/8 ring-1 ring-[var(--accent-blue)]/25"
                        : "border-[var(--border-subtle)] bg-[var(--surface-secondary)]/50 hover:border-[var(--border-hover)]"
                    }`}
                  >
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {opt.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {opt.desc}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {activeTab === NOTE_GENERATION_TYPES.REVISION && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    value: REVISION_DEPTHS.QUICK,
                    title: "Quick Revision",
                    desc: "Rapid definitions, formulas & bullet recall",
                  },
                  {
                    value: REVISION_DEPTHS.STANDARD,
                    title: "Standard Revision",
                    desc: "Topics, subtopics, comparisons & prep points",
                  },
                  {
                    value: REVISION_DEPTHS.DETAILED,
                    title: "Detailed Revision",
                    desc: "Full exam-oriented notes & answer outlines",
                  },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRevisionDepth(opt.value)}
                    className={`text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                      revisionDepth === opt.value
                        ? "border-[var(--accent-blue)] bg-[var(--accent-blue)]/8 ring-1 ring-[var(--accent-blue)]/25"
                        : "border-[var(--border-subtle)] bg-[var(--surface-secondary)]/50 hover:border-[var(--border-hover)]"
                    }`}
                  >
                    <p className="text-xs font-semibold text-[var(--text-primary)]">
                      {opt.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {opt.desc}
                    </p>
                  </button>
                ))}
              </div>
            )}

            {activeTab === NOTE_GENERATION_TYPES.FLASHCARDS && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="fc-count"
                    className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                  >
                    Number of Cards
                  </label>
                  <select
                    id="fc-count"
                    value={flashcardCount}
                    onChange={(e) => setFlashcardCount(Number(e.target.value))}
                    className="w-full h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs text-[var(--text-primary)]"
                  >
                    {[5, 10, 15, 20, 25].map((n) => (
                      <option key={n} value={n}>
                        {n} flashcards
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="fc-diff"
                    className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                  >
                    Difficulty
                  </label>
                  <select
                    id="fc-diff"
                    value={flashcardDiff}
                    onChange={(e) => setFlashcardDiff(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs text-[var(--text-primary)]"
                  >
                    <option value={FLASHCARD_DIFFICULTIES.MIXED}>Mixed</option>
                    <option value={FLASHCARD_DIFFICULTIES.EASY}>Easy</option>
                    <option value={FLASHCARD_DIFFICULTIES.MEDIUM}>Medium</option>
                    <option value={FLASHCARD_DIFFICULTIES.HARD}>Hard</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="fc-topic"
                    className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                  >
                    Optional Topic Focus
                  </label>
                  <input
                    id="fc-topic"
                    type="text"
                    maxLength={120}
                    value={flashcardTopic}
                    onChange={(e) => setFlashcardTopic(e.target.value)}
                    placeholder="e.g., Memory scheduling"
                    className="w-full h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>
            )}

            {activeTab === NOTE_GENERATION_TYPES.QUESTIONS && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label
                    htmlFor="pq-type"
                    className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                  >
                    Question Format
                  </label>
                  <select
                    id="pq-type"
                    value={questionType}
                    onChange={(e) => setQuestionType(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs text-[var(--text-primary)]"
                  >
                    <option value={QUESTION_TYPES.MCQ}>MCQs (4 options)</option>
                    <option value={QUESTION_TYPES.SHORT_ANSWER}>
                      Short Answer
                    </option>
                    <option value={QUESTION_TYPES.LONG_ANSWER}>
                      Long Answer
                    </option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pq-count"
                    className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                  >
                    Question Count
                  </label>
                  <select
                    id="pq-count"
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="w-full h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs text-[var(--text-primary)]"
                  >
                    {[3, 5, 8, 10, 15].map((n) => (
                      <option key={n} value={n}>
                        {n} questions
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pq-diff"
                    className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                  >
                    Difficulty
                  </label>
                  <select
                    id="pq-diff"
                    value={questionDiff}
                    onChange={(e) => setQuestionDiff(e.target.value)}
                    className="w-full h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs text-[var(--text-primary)]"
                  >
                    <option value={FLASHCARD_DIFFICULTIES.MIXED}>Mixed</option>
                    <option value={FLASHCARD_DIFFICULTIES.EASY}>Easy</option>
                    <option value={FLASHCARD_DIFFICULTIES.MEDIUM}>Medium</option>
                    <option value={FLASHCARD_DIFFICULTIES.HARD}>Hard</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="pq-topic"
                    className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                  >
                    Optional Topic
                  </label>
                  <input
                    id="pq-topic"
                    type="text"
                    maxLength={120}
                    value={questionTopic}
                    onChange={(e) => setQuestionTopic(e.target.value)}
                    placeholder="e.g., Sorting algorithms"
                    className="w-full h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3 text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-[11px] text-[var(--text-muted)]">
                Saved resources open instantly from Neon without re-calling Gemini.
              </p>
              <Button type="submit" disabled={generating}>
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating with Gemini...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate {NOTE_GENERATION_META[activeTab]?.label}
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* Saved Generated Resources */}
      <Card>
        <CardHeader
          title={`Saved Study Resources (${generations.length})`}
          subtitle="Open any saved resource anytime without consuming additional Gemini API quota."
        />

        {generations.length === 0 ? (
          <EmptyState
            compact
            icon={BookOpen}
            title="No AI resources generated yet"
            description="Choose Summary, Revision Notes, Flashcards, or Practice Questions above to create your first study resource."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {generations.map((gen) => {
              const typeMeta =
                NOTE_GENERATION_META[gen.type] || NOTE_GENERATION_META.SUMMARY;
              const isGenReady = gen.status === "READY";
              const dateKey = toDateKeyInTimezone(gen.createdAt, settings.timezone);
              const dateLabel = dateKey
                ? formatDisplayDate(dateKey, settings.dateFormat)
                : "";

              return (
                <div
                  key={gen.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/65 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge className={typeMeta.badgeClass}>{typeMeta.label}</Badge>
                      <Badge
                        className={
                          isGenReady
                            ? "bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25"
                            : "bg-[#E5486D]/12 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/28"
                        }
                      >
                        {gen.status}
                      </Badge>
                    </div>

                    <p className="text-sm font-semibold text-[var(--text-primary)] line-clamp-1">
                      {gen.title}
                    </p>

                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {gen.model} • {dateLabel}
                      {gen.flashcardCount ? ` • ${gen.flashcardCount} cards` : ""}
                      {gen.attemptCount ? ` • ${gen.attemptCount} attempts` : ""}
                    </p>

                    {gen.errorMessage && (
                      <p className="text-[11px] text-[#C84B7F] dark:text-[#F7A6CA]">
                        {gen.errorMessage}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-divider)]">
                    {isGenReady ? (
                      <Link href={`/notes/resources/${gen.id}`}>
                        <Button size="sm">Open Resource</Button>
                      </Link>
                    ) : (
                      <span className="text-[11px] text-[var(--text-muted)]">
                        Generation did not complete
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeletingGen(gen)}
                      aria-label={`Delete resource "${gen.title}"`}
                      className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--accent-pink-text)] hover:bg-[var(--accent-pink)]/12 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <ConfirmDialog
        isOpen={deletingDoc}
        onClose={() => !busyAction && setDeletingDoc(false)}
        onConfirm={handleDeleteDocument}
        title="Delete Study Material"
        message={`Are you sure you want to delete "${document.title}"? This permanently deletes the stored file, text chunks, and all generated resources.`}
        confirmLabel={busyAction ? "Deleting..." : "Delete Document"}
        confirmDisabled={busyAction}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingGen)}
        onClose={() => !busyAction && setDeletingGen(null)}
        onConfirm={handleDeleteGeneration}
        title="Delete Generated Resource"
        message={
          deletingGen
            ? `Delete "${deletingGen.title}"? This removes the saved resource without affecting your uploaded document.`
            : ""
        }
        confirmLabel={busyAction ? "Deleting..." : "Delete Resource"}
        confirmDisabled={busyAction}
      />
    </div>
  );
}
