"use client";

import { useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Pencil,
  RotateCcw,
  Save,
} from "lucide-react";
import { useApp } from "@/context/AppProvider";
import { Badge } from "@/components/common/Badge";
import { Button } from "@/components/common/Button";
import { Card } from "@/components/common/Card";

function revisionToMarkdown(data) {
  if (!data) return "";
  const lines = [`# ${data.title || "Revision Notes"}`, ""];
  if (data.overview) lines.push(data.overview, "");

  for (const topic of data.topics || []) {
    lines.push(`## ${topic.heading}`);
    for (const kp of topic.keyPoints || []) lines.push(`- ${kp}`);
    for (const st of topic.subtopics || []) {
      lines.push(`### ${st.subheading}`);
      for (const pt of st.points || []) lines.push(`- ${pt}`);
    }
    for (const def of topic.definitions || []) {
      lines.push(`- **${def.term}:** ${def.definition}`);
    }
    for (const f of topic.formulas || []) {
      lines.push(`- Formula: \`${f}\``);
    }
    for (const ex of topic.examples || []) {
      lines.push(`- Example: ${ex}`);
    }
    lines.push("");
  }

  if (data.shortAnswerPrep?.length) {
    lines.push("## Short-Answer Preparation");
    data.shortAnswerPrep.forEach((q, i) => {
      lines.push(`${i + 1}. **${q.prompt}**`);
      q.answerPoints?.forEach((p) => lines.push(`   - ${p}`));
    });
    lines.push("");
  }

  if (data.longAnswerPrep?.length) {
    lines.push("## Long-Answer Preparation");
    data.longAnswerPrep.forEach((q, i) => {
      lines.push(`${i + 1}. **${q.prompt}**`);
      q.outlinePoints?.forEach((p) => lines.push(`   - ${p}`));
    });
  }

  return lines.join("\n").trim();
}

export function RevisionResourceView({ generation, onUpdate }) {
  const { notify } = useApp();
  const activeContent = generation.editedContent || generation.generatedContent;

  const [editing, setEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(activeContent?.title || generation.title || "");
  const [draftOverview, setDraftOverview] = useState(activeContent?.overview || "");
  const [draftTopics, setDraftTopics] = useState([]);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!activeContent) return null;

  const startEdit = () => {
    setDraftTitle(activeContent.title || generation.title || "");
    setDraftOverview(activeContent.overview || "");
    setDraftTopics(
      (activeContent.topics || []).map((t) => ({
        ...t,
        keyPointsText: (t.keyPoints || []).join("\n"),
        formulasText: (t.formulas || []).join("\n"),
      }))
    );
    setEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const updatedTopics = draftTopics
        .map((t) => ({
          ...t,
          heading: t.heading.trim(),
          keyPoints: t.keyPointsText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          formulas: t.formulasText
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
        }))
        .map(({ keyPointsText: _k, formulasText: _f, ...rest }) => rest)
        .filter((t) => t.heading);

      const nextEdited = {
        ...activeContent,
        title: draftTitle.trim() || activeContent.title,
        overview: draftOverview.trim(),
        topics: updatedTopics,
      };

      await onUpdate({
        title: nextEdited.title,
        editedContent: nextEdited,
      });
      setEditing(false);
      notify("Revision note edits saved (AI original preserved).");
    } catch (err) {
      notify(err?.message || "Failed to save revision notes.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleRestoreOriginal = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await onUpdate({
        title: generation.generatedContent?.title || generation.title,
        editedContent: null,
      });
      setEditing(false);
      notify("Restored original AI revision notes.");
    } catch (err) {
      notify(err?.message || "Could not restore original notes.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(revisionToMarkdown(activeContent));
      setCopied(true);
      notify("Revision notes copied to clipboard.");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      notify("Could not copy to clipboard.", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {generation.hasUserEdits && (
            <Badge className="bg-[var(--accent-indigo)]/12 text-[var(--accent-indigo)] border-[var(--accent-indigo)]/25">
              Edited Version
            </Badge>
          )}
          {generation.settings?.depth && (
            <Badge className="bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)]">
              Mode: {generation.settings.depth}
            </Badge>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={handleCopy}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy"}
          </Button>
          {!editing && (
            <Button size="sm" variant="secondary" onClick={startEdit}>
              <Pencil className="h-3.5 w-3.5" />
              Edit Notes
            </Button>
          )}
          {generation.hasUserEdits && (
            <Button
              size="sm"
              variant="secondary"
              onClick={handleRestoreOriginal}
              disabled={saving}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore AI Original
            </Button>
          )}
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="space-y-4">
          <Card>
            <div className="space-y-3">
              <div>
                <label
                  htmlFor="rev-edit-title"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                >
                  Revision Title
                </label>
                <input
                  id="rev-edit-title"
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label
                  htmlFor="rev-edit-overview"
                  className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
                >
                  Overview
                </label>
                <textarea
                  id="rev-edit-overview"
                  rows={2}
                  value={draftOverview}
                  onChange={(e) => setDraftOverview(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>
          </Card>

          {draftTopics.map((topic, idx) => (
            <Card key={idx}>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                    Topic Heading #{idx + 1}
                  </label>
                  <input
                    type="text"
                    value={topic.heading}
                    onChange={(e) =>
                      setDraftTopics((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, heading: e.target.value } : item
                        )
                      )
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                    Key Points (one per line)
                  </label>
                  <textarea
                    rows={4}
                    value={topic.keyPointsText}
                    onChange={(e) =>
                      setDraftTopics((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, keyPointsText: e.target.value }
                            : item
                        )
                      )
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-primary)] mb-1">
                    Formulas (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={topic.formulasText}
                    onChange={(e) =>
                      setDraftTopics((prev) =>
                        prev.map((item, i) =>
                          i === idx
                            ? { ...item, formulasText: e.target.value }
                            : item
                        )
                      )
                    }
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2 font-mono text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>
            </Card>
          ))}

          <div className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => setEditing(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save Edits"}
            </Button>
          </div>
        </form>
      ) : (
        <>
          {activeContent.overview && (
            <Card>
              <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                {activeContent.overview}
              </p>
            </Card>
          )}

          {(activeContent.topics || []).map((topic, idx) => (
            <Card key={`${topic.heading}-${idx}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="text-base font-bold text-[var(--text-primary)]">
                  {idx + 1}. {topic.heading}
                </h3>
                {topic.pageRefs?.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {topic.pageRefs.map((p) => (
                      <Badge
                        key={p}
                        className="bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)] text-[10px]"
                      >
                        p. {p}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-4">
                {topic.keyPoints?.length > 0 && (
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-[var(--text-primary)]">
                    {topic.keyPoints.map((pt, pIdx) => (
                      <li key={pIdx}>{pt}</li>
                    ))}
                  </ul>
                )}

                {topic.subtopics?.length > 0 && (
                  <div className="space-y-3">
                    {topic.subtopics.map((st, sIdx) => (
                      <div
                        key={sIdx}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/55 p-3.5 space-y-1.5"
                      >
                        <h4 className="text-xs font-bold text-[var(--text-primary)]">
                          {st.subheading}
                        </h4>
                        <ul className="list-disc pl-4 space-y-1 text-xs text-[var(--text-secondary)]">
                          {st.points.map((pt, i) => (
                            <li key={i}>{pt}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}

                {topic.definitions?.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {topic.definitions.map((d, dIdx) => (
                      <div
                        key={dIdx}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/70 p-3 text-xs"
                      >
                        <p className="font-semibold text-[var(--text-primary)]">
                          {d.term}
                        </p>
                        <p className="mt-1 text-[var(--text-secondary)]">
                          {d.definition}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {topic.formulas?.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Key Formulas
                    </p>
                    {topic.formulas.map((f, fIdx) => (
                      <div
                        key={fIdx}
                        className="rounded-xl border border-[var(--accent-indigo)]/25 bg-[var(--accent-indigo)]/6 px-3 py-2 font-mono text-xs text-[var(--text-primary)] overflow-x-auto"
                      >
                        {f}
                      </div>
                    ))}
                  </div>
                )}

                {topic.comparisons?.length > 0 &&
                  topic.comparisons.map((cmp, cIdx) => (
                    <div key={cIdx} className="space-y-1.5">
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        {cmp.title}
                      </p>
                      <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)]">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-[var(--surface-secondary)] border-b border-[var(--border-subtle)]">
                              {cmp.headers.map((h, hIdx) => (
                                <th
                                  key={hIdx}
                                  className="px-3 py-2 font-semibold text-[var(--text-primary)]"
                                >
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[var(--border-divider)]">
                            {cmp.rows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                {row.map((cell, cellIdx) => (
                                  <td
                                    key={cellIdx}
                                    className="px-3 py-2 text-[var(--text-secondary)]"
                                  >
                                    {cell}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ))}

                {topic.examples?.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                      Worked / Source Examples
                    </p>
                    {topic.examples.map((ex, eIdx) => (
                      <div
                        key={eIdx}
                        className="rounded-xl bg-[var(--surface-secondary)]/65 px-3 py-2 text-xs text-[var(--text-primary)]"
                      >
                        {ex}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </Card>
          ))}

          {(activeContent.shortAnswerPrep?.length > 0 ||
            activeContent.longAnswerPrep?.length > 0) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {activeContent.shortAnswerPrep?.length > 0 && (
                <Card>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] mb-3">
                    Short-Answer Preparation
                  </h3>
                  <div className="space-y-3">
                    {activeContent.shortAnswerPrep.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/60 p-3 text-xs space-y-1.5"
                      >
                        <p className="font-semibold text-[var(--text-primary)]">
                          {item.prompt}
                        </p>
                        <ul className="list-disc pl-4 space-y-0.5 text-[var(--text-secondary)]">
                          {item.answerPoints.map((p, i) => (
                            <li key={i}>{p}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {activeContent.longAnswerPrep?.length > 0 && (
                <Card>
                  <h3 className="text-sm font-bold text-[var(--text-primary)] mb-3">
                    Long-Answer Preparation
                  </h3>
                  <div className="space-y-3">
                    {activeContent.longAnswerPrep.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/60 p-3 text-xs space-y-1.5"
                      >
                        <p className="font-semibold text-[var(--text-primary)]">
                          {item.prompt}
                        </p>
                        <ol className="list-decimal pl-4 space-y-0.5 text-[var(--text-secondary)]">
                          {item.outlinePoints.map((p, i) => (
                            <li key={i}>{p}</li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                </Card>
              )}
            </div>
          )}

          {activeContent.missingInformation?.length > 0 && (
            <div className="rounded-2xl border border-[var(--accent-orange)]/35 bg-[var(--accent-orange)]/10 p-4 text-xs space-y-1.5">
              <p className="font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
                <AlertCircle className="h-4 w-4 text-[var(--accent-orange)]" />
                Not Covered in Source Document
              </p>
              <ul className="list-disc pl-5 space-y-1 text-[var(--text-secondary)]">
                {activeContent.missingInformation.map((m, idx) => (
                  <li key={idx}>{m}</li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}
