"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Repeat,
  Shuffle,
  AlertCircle,
} from "lucide-react";
import { FLASHCARD_REVIEW_STATUS } from "@/lib/notes/note-utils";
import { useApp } from "@/context/AppProvider";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";
import { EmptyState } from "@/components/common/EmptyState";
import { ProgressBar } from "@/components/common/ProgressBar";

const DIFF_CLASS = {
  EASY: "bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25",
  MEDIUM:
    "bg-[var(--accent-orange)]/12 text-[var(--accent-orange-text)] border-[var(--accent-orange)]/28",
  HARD: "bg-[#E5486D]/12 text-[#C92A4E] dark:text-[#FF8FA3] border-[#E5486D]/28",
};

export function FlashcardStudyView({ generation, onFlashcardUpdated }) {
  const { notify } = useApp();
  const cards = useMemo(() => generation.flashcards || [], [generation.flashcards]);

  const [filter, setFilter] = useState("ALL"); // ALL | KNOWN | NEEDS_REVISION
  const [shuffledIds, setShuffledIds] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [savingId, setSavingId] = useState(null);

  const counts = useMemo(() => {
    let known = 0;
    let needsRevision = 0;
    for (const c of cards) {
      if (c.reviewStatus === FLASHCARD_REVIEW_STATUS.KNOWN) known += 1;
      else if (c.reviewStatus === FLASHCARD_REVIEW_STATUS.NEEDS_REVISION)
        needsRevision += 1;
    }
    return {
      all: cards.length,
      known,
      needsRevision,
    };
  }, [cards]);

  const deck = useMemo(() => {
    const base =
      filter === "ALL"
        ? cards
        : cards.filter((c) => c.reviewStatus === filter);

    if (!shuffledIds) return base;
    const orderMap = new Map(shuffledIds.map((id, i) => [id, i]));
    return [...base].sort(
      (a, b) => (orderMap.get(a.id) ?? 9999) - (orderMap.get(b.id) ?? 9999)
    );
  }, [cards, filter, shuffledIds]);

  const safeIndex = deck.length > 0 ? Math.min(currentIndex, deck.length - 1) : 0;
  const activeCard = deck[safeIndex] || null;
  const progressPercent =
    deck.length > 0 ? Math.round(((safeIndex + 1) / deck.length) * 100) : 0;

  const handleFilterChange = (nextFilter) => {
    setFilter(nextFilter);
    setCurrentIndex(0);
    setFlipped(false);
  };

  const handleShuffle = () => {
    const ids = cards.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setShuffledIds(ids);
    setCurrentIndex(0);
    setFlipped(false);
    notify("Flashcards shuffled.");
  };

  const handleRestart = () => {
    setShuffledIds(null);
    setCurrentIndex(0);
    setFlipped(false);
  };

  const handleMarkStatus = async (reviewStatus) => {
    if (!activeCard || savingId) return;
    setSavingId(activeCard.id);
    try {
      const res = await fetch(`/api/flashcards/${activeCard.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewStatus }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Failed to update flashcard status.");
      }
      onFlashcardUpdated?.(data.flashcard);
      notify(
        reviewStatus === FLASHCARD_REVIEW_STATUS.KNOWN
          ? "Marked as Known."
          : "Marked as Needs Revision."
      );
      if (safeIndex + 1 < deck.length) {
        setCurrentIndex((prev) => prev + 1);
        setFlipped(false);
      }
    } catch (err) {
      notify(err?.message || "Could not save review progress.", "error");
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Controls & Progress Header */}
      <Card>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--surface-secondary)] border border-[var(--border-subtle)]"
            role="tablist"
            aria-label="Filter flashcards by review status"
          >
            {[
              { value: "ALL", label: `All (${counts.all})` },
              {
                value: FLASHCARD_REVIEW_STATUS.KNOWN,
                label: `Known (${counts.known})`,
              },
              {
                value: FLASHCARD_REVIEW_STATUS.NEEDS_REVISION,
                label: `Needs Revision (${counts.needsRevision})`,
              },
            ].map((tab) => {
              const active = filter === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleFilterChange(tab.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--surface)] text-[var(--accent-blue)] shadow-2xs border border-[var(--border-subtle)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={handleShuffle}>
              <Shuffle className="h-3.5 w-3.5" />
              Shuffle
            </Button>
            <Button size="sm" variant="secondary" onClick={handleRestart}>
              <RotateCcw className="h-3.5 w-3.5" />
              Restart
            </Button>
          </div>
        </div>

        {deck.length > 0 && (
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--text-primary)]">
                Card {safeIndex + 1} of {deck.length}
              </span>
              <span>
                {counts.known} / {counts.all} mastered
              </span>
            </div>
            <ProgressBar
              value={progressPercent}
              color="var(--accent-blue)"
              height="h-2"
              label="Flashcard deck progress"
            />
          </div>
        )}
      </Card>

      {deck.length === 0 ? (
        <Card>
          <EmptyState
            compact
            icon={CheckCircle2}
            title="No flashcards match this filter"
            description="Switch to All cards to review your full deck."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => handleFilterChange("ALL")}
              >
                Show All Cards
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {/* Interactive Flip Card */}
          <button
            type="button"
            onClick={() => setFlipped((prev) => !prev)}
            aria-label={
              flipped
                ? "Showing answer. Click to flip back to question."
                : "Showing question. Click to flip to answer."
            }
            className="w-full text-left bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-blue)]/50 rounded-2xl p-6 sm:p-8 shadow-[var(--card-shadow)] min-h-[250px] flex flex-col justify-between transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-blue)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge className="bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25">
                  {flipped ? "Back · Answer" : "Front · Question"}
                </Badge>
                <Badge className={DIFF_CLASS[activeCard.difficulty] || DIFF_CLASS.MEDIUM}>
                  {activeCard.difficulty}
                </Badge>
                {activeCard.sourcePage && (
                  <Badge className="bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)]">
                    Page {activeCard.sourcePage}
                  </Badge>
                )}
              </div>

              <Badge
                className={
                  activeCard.reviewStatus === FLASHCARD_REVIEW_STATUS.KNOWN
                    ? "bg-[var(--accent-green)]/12 text-[var(--accent-green-text)] border-[var(--accent-green)]/25"
                    : activeCard.reviewStatus ===
                      FLASHCARD_REVIEW_STATUS.NEEDS_REVISION
                    ? "bg-[var(--accent-orange)]/12 text-[var(--accent-orange-text)] border-[var(--accent-orange)]/28"
                    : "bg-[var(--surface-secondary)] text-[var(--text-muted)] border-[var(--border-subtle)]"
                }
              >
                {activeCard.reviewStatus === FLASHCARD_REVIEW_STATUS.KNOWN
                  ? "Known"
                  : activeCard.reviewStatus ===
                    FLASHCARD_REVIEW_STATUS.NEEDS_REVISION
                  ? "Needs Revision"
                  : "Unreviewed"}
              </Badge>
            </div>

            <div className="py-6 text-center max-w-2xl mx-auto">
              <p className="text-base sm:text-lg font-semibold text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
                {flipped ? activeCard.back : activeCard.front}
              </p>
            </div>

            <div className="flex items-center justify-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
              <Repeat className="h-3.5 w-3.5" />
              <span>Click card to flip to {flipped ? "question" : "answer"}</span>
            </div>
          </button>

          {/* Navigation + Review Progress Buttons */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={safeIndex === 0}
                onClick={() => {
                  setCurrentIndex((prev) => Math.max(0, prev - 1));
                  setFlipped(false);
                }}
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setFlipped((prev) => !prev)}
              >
                <Repeat className="h-3.5 w-3.5" />
                Flip Card
              </Button>
              <Button
                size="sm"
                variant="secondary"
                disabled={safeIndex >= deck.length - 1}
                onClick={() => {
                  setCurrentIndex((prev) =>
                    Math.min(deck.length - 1, prev + 1)
                  );
                  setFlipped(false);
                }}
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                disabled={savingId === activeCard.id}
                onClick={() =>
                  handleMarkStatus(FLASHCARD_REVIEW_STATUS.NEEDS_REVISION)
                }
              >
                <AlertCircle className="h-3.5 w-3.5 text-[var(--accent-orange)]" />
                Needs Revision
              </Button>
              <Button
                size="sm"
                disabled={savingId === activeCard.id}
                onClick={() => handleMarkStatus(FLASHCARD_REVIEW_STATUS.KNOWN)}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Mark Known
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
