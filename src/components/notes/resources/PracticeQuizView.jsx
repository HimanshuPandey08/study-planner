"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  History,
  Loader2,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { formatDisplayDate, toDateKeyInTimezone } from "@/lib/date-utils";
import { QUESTION_TYPES } from "@/lib/notes/note-utils";
import { useApp } from "@/context/AppProvider";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card, CardHeader } from "@/components/common/Card";
import { ProgressBar } from "@/components/common/ProgressBar";

export function PracticeQuizView({ generation, onAttemptSaved }) {
  const { settings, notify } = useApp();
  const content = generation.generatedContent || {};
  const questions = useMemo(() => content.questions || [], [content.questions]);
  const questionType = content.questionType || QUESTION_TYPES.MCQ;
  const isMcq = questionType === QUESTION_TYPES.MCQ;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [submittedIds, setSubmittedIds] = useState({});
  const [selfCheckedIds, setSelfCheckedIds] = useState([]);
  const [aiFeedbackById, setAiFeedbackById] = useState({});
  const [feedbackLoadingId, setFeedbackLoadingId] = useState(null);
  const [savingAttempt, setSavingAttempt] = useState(false);
  const [completedAttempt, setCompletedAttempt] = useState(null);

  const attempts = generation.attempts || [];
  const activeQ = questions[currentIndex] || null;
  const totalCount = questions.length;
  const progressPct =
    totalCount > 0 ? Math.round(((currentIndex + 1) / totalCount) * 100) : 0;

  const incorrectReviewItems = useMemo(() => {
    if (!completedAttempt || !isMcq) return [];
    return questions.filter((q) => Number(answers[q.id]) !== q.correctOptionIndex);
  }, [completedAttempt, isMcq, questions, answers]);

  if (!activeQ) return null;

  const isSubmitted = Boolean(submittedIds[activeQ.id]);
  const currentAnswer = answers[activeQ.id];

  const handleSubmitQuestion = () => {
    if (isMcq && (currentAnswer === undefined || currentAnswer === null)) {
      notify("Please select an option before submitting.", "error");
      return;
    }
    setSubmittedIds((prev) => ({ ...prev, [activeQ.id]: true }));
  };

  const handleRequestAiFeedback = async (q) => {
    const userAnswer = String(answers[q.id] || "").trim();
    if (!userAnswer) {
      notify("Write your answer first to request AI feedback.", "error");
      return;
    }
    setFeedbackLoadingId(q.id);
    try {
      const res = await fetch(`/api/note-generations/${generation.id}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionId: q.id, userAnswer }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Could not get AI study feedback.");
      }
      setAiFeedbackById((prev) => ({ ...prev, [q.id]: data.feedback }));
    } catch (err) {
      notify(err?.message || "Failed to evaluate subjective answer.", "error");
    } finally {
      setFeedbackLoadingId(null);
    }
  };

  const handleFinishSession = async () => {
    if (savingAttempt) return;
    setSavingAttempt(true);
    try {
      const res = await fetch(`/api/note-generations/${generation.id}/attempts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers, selfCheckedIds }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save practice results.");
      }
      setCompletedAttempt(data.attempt);
      onAttemptSaved?.(data.attempt);
      notify("Practice session saved.");
    } catch (err) {
      notify(err?.message || "Could not save practice attempt.", "error");
    } finally {
      setSavingAttempt(false);
    }
  };

  const handleRestart = () => {
    setCurrentIndex(0);
    setAnswers({});
    setSubmittedIds({});
    setSelfCheckedIds([]);
    setAiFeedbackById({});
    setCompletedAttempt(null);
  };

  return (
    <div className="space-y-5">
      {completedAttempt ? (
        <Card>
          <CardHeader
            title="Practice Session Complete"
            subtitle={
              isMcq
                ? "Results are saved separately and do not affect academic Study Planner streaks."
                : "Subjective answers are self-reviewed against model key points (not objectively auto-graded)."
            }
            action={
              <Button size="sm" variant="secondary" onClick={handleRestart}>
                <RotateCcw className="h-3.5 w-3.5" />
                Practice Again
              </Button>
            }
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)] p-3 text-center">
              <p className="text-xs text-[var(--text-secondary)]">Total</p>
              <p className="text-2xl font-bold text-[var(--text-primary)] mt-1">
                {completedAttempt.totalQuestions}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--accent-green)]/25 bg-[var(--accent-green)]/10 p-3 text-center">
              <p className="text-xs text-[var(--text-secondary)]">
                {isMcq ? "Correct" : "Key Points Met"}
              </p>
              <p className="text-2xl font-bold text-[var(--accent-green-text)] mt-1">
                {completedAttempt.score}
              </p>
            </div>
            <div className="rounded-xl border border-[#E5486D]/25 bg-[#E5486D]/10 p-3 text-center">
              <p className="text-xs text-[var(--text-secondary)]">
                {isMcq ? "Incorrect" : "To Review"}
              </p>
              <p className="text-2xl font-bold text-[#C92A4E] dark:text-[#FF8FA3] mt-1">
                {completedAttempt.totalQuestions - completedAttempt.score}
              </p>
            </div>
            <div className="rounded-xl border border-[var(--accent-blue)]/25 bg-[var(--accent-blue)]/10 p-3 text-center">
              <p className="text-xs text-[var(--text-secondary)]">Accuracy</p>
              <p className="text-2xl font-bold text-[var(--accent-blue)] mt-1">
                {completedAttempt.accuracy}%
              </p>
            </div>
          </div>

          {isMcq && incorrectReviewItems.length > 0 && (
            <div className="space-y-3 pt-4 border-t border-[var(--border-divider)]">
              <h4 className="text-sm font-bold text-[var(--text-primary)]">
                Incorrect Answer Review ({incorrectReviewItems.length})
              </h4>
              {incorrectReviewItems.map((q) => {
                const chosenIdx = answers[q.id];
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[#E5486D]/30 bg-[#E5486D]/[0.04] p-4 space-y-2 text-xs"
                  >
                    <p className="font-semibold text-sm text-[var(--text-primary)]">
                      {q.question}
                    </p>
                    <p className="text-[#C92A4E] dark:text-[#FF8FA3]">
                      Your answer:{" "}
                      {chosenIdx !== undefined && chosenIdx !== null
                        ? q.options[Number(chosenIdx)]
                        : "Unanswered"}
                    </p>
                    <p className="text-[var(--accent-green-text)] font-medium">
                      Correct answer: {q.options[q.correctOptionIndex]}
                    </p>
                    {q.explanation && (
                      <p className="text-[var(--text-secondary)] leading-relaxed">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      ) : (
        <Card>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge className="bg-[var(--accent-blue)]/12 text-[var(--accent-blue)] border-[var(--accent-blue)]/25">
                  Question {currentIndex + 1} of {totalCount}
                </Badge>
                <Badge className="bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)]">
                  {activeQ.difficulty || "MEDIUM"}
                </Badge>
                {activeQ.sourcePage && (
                  <Badge className="bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)]">
                    Page {activeQ.sourcePage}
                  </Badge>
                )}
              </div>

              <span className="text-xs font-medium text-[var(--text-secondary)]">
                {Object.keys(submittedIds).length} / {totalCount} answered
              </span>
            </div>

            <ProgressBar
              value={progressPct}
              color="var(--accent-blue)"
              height="h-2"
              label="Practice question progress"
            />

            <h3 className="text-base sm:text-lg font-semibold text-[var(--text-primary)] leading-snug pt-2">
              {activeQ.question}
            </h3>

            {isMcq ? (
              <div className="space-y-2.5" role="radiogroup" aria-label="Answer options">
                {activeQ.options.map((opt, idx) => {
                  const selected = Number(currentAnswer) === idx;
                  const isCorrectOpt = idx === activeQ.correctOptionIndex;

                  let styleClass =
                    "border-[var(--border-subtle)] bg-[var(--surface-secondary)]/55 hover:border-[var(--accent-blue)]/50";
                  if (isSubmitted) {
                    if (isCorrectOpt) {
                      styleClass =
                        "border-[var(--accent-green)] bg-[var(--accent-green)]/12 text-[var(--text-primary)]";
                    } else if (selected && !isCorrectOpt) {
                      styleClass =
                        "border-[#E5486D] bg-[#E5486D]/10 text-[#C92A4E] dark:text-[#FF8FA3]";
                    }
                  } else if (selected) {
                    styleClass =
                      "border-[var(--accent-blue)] bg-[var(--accent-blue)]/10 ring-1 ring-[var(--accent-blue)]/30";
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      disabled={isSubmitted}
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, [activeQ.id]: idx }))
                      }
                      className={`w-full text-left rounded-xl border p-3.5 text-sm flex items-start justify-between gap-3 transition-colors ${styleClass} ${
                        isSubmitted ? "cursor-default" : "cursor-pointer"
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="h-5 w-5 rounded-full border border-current flex items-center justify-center text-[11px] font-bold shrink-0 mt-0.5">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="text-[var(--text-primary)]">{opt}</span>
                      </div>

                      {isSubmitted && isCorrectOpt && (
                        <CheckCircle2 className="h-4 w-4 text-[var(--accent-green)] shrink-0 mt-0.5" />
                      )}
                      {isSubmitted && selected && !isCorrectOpt && (
                        <XCircle className="h-4 w-4 text-[#E5486D] shrink-0 mt-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3">
                <label
                  htmlFor="subjective-answer-input"
                  className="block text-xs font-semibold text-[var(--text-secondary)]"
                >
                  Your Written Answer
                </label>
                <textarea
                  id="subjective-answer-input"
                  rows={questionType === QUESTION_TYPES.LONG_ANSWER ? 6 : 3}
                  value={currentAnswer || ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [activeQ.id]: e.target.value,
                    }))
                  }
                  placeholder="Write your response before revealing the expected answer..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-blue)]/35"
                />
              </div>
            )}

            {isSubmitted && (
              <div
                className={`rounded-xl border p-4 space-y-2.5 text-xs ${
                  isMcq
                    ? Number(currentAnswer) === activeQ.correctOptionIndex
                      ? "border-[var(--accent-green)]/35 bg-[var(--accent-green)]/8"
                      : "border-[#E5486D]/35 bg-[#E5486D]/8"
                    : "border-[var(--accent-blue)]/30 bg-[var(--accent-blue)]/6"
                }`}
              >
                {isMcq ? (
                  <>
                    <p className="font-bold text-sm text-[var(--text-primary)]">
                      {Number(currentAnswer) === activeQ.correctOptionIndex
                        ? "Correct!"
                        : `Incorrect — Correct option is ${String.fromCharCode(
                            65 + activeQ.correctOptionIndex
                          )}`}
                    </p>
                    <p className="text-[var(--text-secondary)] leading-relaxed">
                      {activeQ.explanation}
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-bold text-xs uppercase tracking-wider text-[var(--accent-blue)]">
                      Expected Reference Answer
                    </p>
                    <p className="text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">
                      {activeQ.expectedAnswer || activeQ.modelAnswer}
                    </p>

                    {activeQ.keyPoints?.length > 0 && (
                      <div className="pt-1">
                        <p className="font-semibold text-[var(--text-primary)] mb-1">
                          Important Key Points:
                        </p>
                        <ul className="list-disc pl-5 space-y-1 text-[var(--text-secondary)]">
                          {activeQ.keyPoints.map((kp, kIdx) => (
                            <li key={kIdx}>{kp}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-divider)]">
                      <label className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selfCheckedIds.includes(activeQ.id)}
                          onChange={(e) => {
                            setSelfCheckedIds((prev) =>
                              e.target.checked
                                ? [...prev, activeQ.id]
                                : prev.filter((id) => id !== activeQ.id)
                            );
                          }}
                          className="h-4 w-4 rounded accent-[var(--accent-green)]"
                        />
                        <span>My response covered the key points</span>
                      </label>

                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={feedbackLoadingId === activeQ.id}
                        onClick={() => handleRequestAiFeedback(activeQ)}
                      >
                        {feedbackLoadingId === activeQ.id ? (
                          <>
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            Reviewing...
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-3.5 w-3.5" />
                            Get AI Study Feedback
                          </>
                        )}
                      </Button>
                    </div>

                    {aiFeedbackById[activeQ.id] && (
                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] p-3 space-y-1.5">
                        <p className="text-[11px] font-semibold text-[var(--accent-indigo)]">
                          Qualitative AI Study Guidance (not an exact numeric grade)
                        </p>
                        {aiFeedbackById[activeQ.id].strengths?.length > 0 && (
                          <p className="text-[var(--accent-green-text)]">
                            Strengths: {aiFeedbackById[activeQ.id].strengths.join("; ")}
                          </p>
                        )}
                        {aiFeedbackById[activeQ.id].missingPoints?.length > 0 && (
                          <p className="text-[var(--accent-orange-text)]">
                            Missing points:{" "}
                            {aiFeedbackById[activeQ.id].missingPoints.join("; ")}
                          </p>
                        )}
                        <p className="text-[var(--text-secondary)]">
                          {aiFeedbackById[activeQ.id].suggestion}
                        </p>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border-divider)]">
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={currentIndex === 0}
                  onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={currentIndex >= totalCount - 1}
                  onClick={() =>
                    setCurrentIndex((prev) => Math.min(totalCount - 1, prev + 1))
                  }
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {!isSubmitted && (
                  <Button size="sm" onClick={handleSubmitQuestion}>
                    {isMcq ? "Submit Answer" : "Reveal Expected Answer"}
                  </Button>
                )}
                {(currentIndex === totalCount - 1 ||
                  Object.keys(submittedIds).length === totalCount) && (
                  <Button
                    size="sm"
                    variant={isSubmitted ? "primary" : "secondary"}
                    disabled={savingAttempt}
                    onClick={handleFinishSession}
                  >
                    {savingAttempt ? "Saving Results..." : "Finish & Save Session"}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Card>
      )}

      {content.missingInformation?.length > 0 && (
        <div className="rounded-2xl border border-[var(--accent-orange)]/35 bg-[var(--accent-orange)]/10 p-4 text-xs space-y-1">
          <p className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4 text-[var(--accent-orange)]" />
            Source Coverage Note
          </p>
          <ul className="list-disc pl-5 text-[var(--text-secondary)]">
            {content.missingInformation.map((m, idx) => (
              <li key={idx}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Saved Attempts History */}
      {attempts.length > 0 && (
        <Card>
          <CardHeader
            title={`Saved Practice Attempts (${attempts.length})`}
            subtitle="Previous sessions recorded for this question set"
          />
          <div className="space-y-2">
            {attempts.map((att) => {
              const dk = toDateKeyInTimezone(att.completedAt, settings.timezone);
              const dLabel = dk ? formatDisplayDate(dk, settings.dateFormat) : "";
              return (
                <div
                  key={att.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/65 px-3.5 py-2.5 text-xs"
                >
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                    <History className="h-3.5 w-3.5 text-[var(--accent-blue)]" />
                    {att.score} / {att.totalQuestions} ({att.accuracy}%)
                  </span>
                  <span className="text-[var(--text-secondary)]">{dLabel}</span>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
