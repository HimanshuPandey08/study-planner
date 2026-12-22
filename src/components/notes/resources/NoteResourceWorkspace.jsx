"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { formatDisplayDate, toDateKeyInTimezone } from "@/lib/date-utils";
import {
  NOTE_GENERATION_META,
  NOTE_GENERATION_TYPES,
} from "@/lib/notes/note-utils";
import { useApp } from "@/context/AppProvider";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { SpeederLoader } from "@/components/common/SpeederLoader";
import { SummaryResourceView } from "./SummaryResourceView";
import { RevisionResourceView } from "./RevisionResourceView";
import { FlashcardStudyView } from "./FlashcardStudyView";
import { PracticeQuizView } from "./PracticeQuizView";

export function NoteResourceWorkspace({ generationId }) {
  const router = useRouter();
  const { subjectMap, settings, notify } = useApp();

  const [generation, setGeneration] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [regenerating, setRegenerating] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/note-generations/${generationId}`, {
      cache: "no-store",
      credentials: "include",
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.error || `Failed to load resource (${res.status}).`);
        }
        return data;
      })
      .then((data) => {
        if (!active) return;
        setGeneration(data.generation);
        setLoadError("");
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err?.message || "Unable to load this study resource.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [generationId]);

  const handleUpdateResource = async (patch) => {
    const res = await fetch(`/api/note-generations/${generationId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data?.error || "Failed to update study resource.");
    }
    setGeneration(data.generation);
    return data.generation;
  };

  const handleRegenerate = async () => {
    if (!generation || regenerating) return;
    setRegenerating(true);
    const segment =
      generation.type === NOTE_GENERATION_TYPES.SUMMARY
        ? "summary"
        : generation.type === NOTE_GENERATION_TYPES.REVISION
        ? "revision"
        : generation.type === NOTE_GENERATION_TYPES.FLASHCARDS
        ? "flashcards"
        : "questions";

    try {
      const res = await fetch(
        `/api/notes/${generation.documentId}/generate/${segment}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(generation.settings || {}),
        }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Failed to regenerate resource.");
      }
      notify("Fresh study resource generated.");
      router.push(`/notes/resources/${data.generation.id}`);
    } catch (err) {
      notify(err?.message || "Could not regenerate resource.", "error");
      setRegenerating(false);
    }
  };

  const handleDelete = async () => {
    if (!generation || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/note-generations/${generation.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data?.error || "Failed to delete resource.");
      }
      notify("Study resource deleted.");
      router.push(`/notes/${generation.documentId}`);
    } catch (err) {
      notify(err?.message || "Could not delete resource.", "error");
      setDeleting(false);
    }
  };

  if (loading) {
    return <SpeederLoader label="Opening saved study resource..." />;
  }

  if (loadError || !generation) {
    return (
      <Card>
        <EmptyState
          icon={AlertCircle}
          title="Could not open study resource"
          description={loadError || "Resource not found or access denied."}
          action={
            <Link href="/notes">
              <Button size="sm" variant="secondary">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to AI Notes Studio
              </Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const typeMeta =
    NOTE_GENERATION_META[generation.type] || NOTE_GENERATION_META.SUMMARY;
  const subject = subjectMap.get(generation.documentSubjectId);
  const createdKey = toDateKeyInTimezone(generation.createdAt, settings.timezone);
  const createdLabel = createdKey
    ? formatDisplayDate(createdKey, settings.dateFormat)
    : "";

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
          <Link
            href="/notes"
            className="font-semibold hover:text-[var(--accent-blue)]"
          >
            AI Notes Studio
          </Link>
          <span>/</span>
          <Link
            href={`/notes/${generation.documentId}`}
            className="inline-flex items-center gap-1 font-semibold hover:text-[var(--accent-blue)]"
          >
            <ArrowLeft className="h-3 w-3" />
            {generation.documentTitle || "Document"}
          </Link>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={handleRegenerate}
            disabled={regenerating}
          >
            {regenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            {regenerating ? "Regenerating..." : "Regenerate"}
          </Button>
          <Button
            size="sm"
            variant="subtleDanger"
            onClick={() => setConfirmDeleteOpen(true)}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>

      {/* Resource Header Card */}
      <Card>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className={typeMeta.badgeClass}>{typeMeta.label}</Badge>
            {subject && (
              <Badge
                dotColor={subject.color}
                className="bg-[var(--surface-secondary)] text-[var(--text-primary)] border-[var(--border-subtle)]"
              >
                {subject.name}
              </Badge>
            )}
            <Badge className="bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)]">
              {generation.model}
            </Badge>
          </div>

          <h2 className="text-xl font-bold text-[var(--text-primary)] tracking-tight break-words">
            {generation.title}
          </h2>

          <p className="text-xs text-[var(--text-secondary)]">
            Generated {createdLabel}
            {generation.inputTokens !== null && generation.outputTokens !== null
              ? ` • ${generation.inputTokens.toLocaleString()} in / ${generation.outputTokens.toLocaleString()} out tokens`
              : ""}
            {generation.sourceReferences?.length
              ? ` • Pages referenced: ${generation.sourceReferences
                  .map((r) => r.page)
                  .filter(Boolean)
                  .join(", ")}`
              : ""}
          </p>
        </div>
      </Card>

      {/* Reusable View Switcher */}
      {generation.type === NOTE_GENERATION_TYPES.SUMMARY && (
        <SummaryResourceView
          generation={generation}
          onUpdate={handleUpdateResource}
        />
      )}

      {generation.type === NOTE_GENERATION_TYPES.REVISION && (
        <RevisionResourceView
          generation={generation}
          onUpdate={handleUpdateResource}
        />
      )}

      {generation.type === NOTE_GENERATION_TYPES.FLASHCARDS && (
        <FlashcardStudyView
          generation={generation}
          onFlashcardUpdated={(updatedCard) =>
            setGeneration((prev) =>
              prev
                ? {
                    ...prev,
                    flashcards: (prev.flashcards || []).map((c) =>
                      c.id === updatedCard.id ? updatedCard : c
                    ),
                  }
                : prev
            )
          }
        />
      )}

      {generation.type === NOTE_GENERATION_TYPES.QUESTIONS && (
        <PracticeQuizView
          generation={generation}
          onAttemptSaved={(attempt) =>
            setGeneration((prev) =>
              prev
                ? {
                    ...prev,
                    attempts: [attempt, ...(prev.attempts || [])],
                  }
                : prev
            )
          }
        />
      )}

      <ConfirmDialog
        isOpen={confirmDeleteOpen}
        onClose={() => !deleting && setConfirmDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Study Resource"
        message={`Delete "${generation.title}"? Your uploaded document and other resources remain untouched.`}
        confirmLabel={deleting ? "Deleting..." : "Delete Resource"}
        confirmDisabled={deleting}
      />
    </div>
  );
}
