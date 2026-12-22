"use client";

import { useState } from "react";
import {
  AlertCircle,
  BookMarked,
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

function summaryToMarkdown(data) {
  if (!data) return "";
  const lines = [`# ${data.title || "Study Summary"}`, "", data.overview || "", ""];
  for (const sec of data.sections || []) {
    lines.push(`## ${sec.heading}`);
    for (const p of sec.paragraphs || []) lines.push(p, "");
    for (const b of sec.bullets || []) lines.push(`- ${b}`);
    for (const d of sec.definitions || []) lines.push(`- **${d.term}:** ${d.definition}`);
    for (const f of sec.formulas || []) lines.push(`- Formula: \`${f}\``);
    for (const ex of sec.examples || []) lines.push(`- Example: ${ex}`);
    if (sec.pageRefs?.length) {
      lines.push(`_Pages: ${sec.pageRefs.join(", ")}_`);
    }
    lines.push("");
  }
  if (data.keyTakeaways?.length) {
    lines.push("## Main Takeaways");
    data.keyTakeaways.forEach((t, i) => lines.push(`${i + 1}. ${t}`));
  }
  return lines.join("\n").trim();
}

export function SummaryResourceView({ generation, onUpdate }) {
  const { notify } = useApp();
  const activeContent = generation.editedContent || generation.generatedContent;

  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState(activeContent?.title || generation.title || "");
  const [overviewDraft, setOverviewDraft] = useState(activeContent?.overview || "");
  const [takeawaysDraft, setTakeawaysDraft] = useState(
    (activeContent?.keyTakeaways || []).join("\n")
  );
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!activeContent) return null;

  const startEdit = () => {
    setTitleDraft(activeContent.title || generation.title || "");
    setOverviewDraft(activeContent.overview || "");
    setTakeawaysDraft((activeContent.keyTakeaways || []).join("\n"));
    setEditing(true);
  };

  const handleSaveEdits = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const nextEdited = {
        ...activeContent,
        title: titleDraft.trim() || activeContent.title,
        overview: overviewDraft.trim() || activeContent.overview,
        keyTakeaways: takeawaysDraft
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      await onUpdate({
        title: nextEdited.title,
        editedContent: nextEdited,
      });
      setEditing(false);
      notify("Summary edits saved (original AI version preserved).");
    } catch (err) {
      notify(err?.message || "Failed to save summary edits.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleResetOriginal = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await onUpdate({
        title: generation.generatedContent?.title || generation.title,
        editedContent: null,
      });
      setEditing(false);
      notify("Restored original AI-generated summary.");
    } catch (err) {
      notify(err?.message || "Failed to restore original.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(summaryToMarkdown(activeContent));
      setCopied(true);
      notify("Summary copied to clipboard.");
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
          {generation.settings?.length && (
            <Badge className="bg-[var(--surface-secondary)] text-[var(--text-secondary)] border-[var(--border-subtle)]">
              Length: {generation.settings.length}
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
              Edit Summary
            </Button>
          )}
          {generation.hasUserEdits && (
            <Button
              size="sm"
              variant="secondary"
              onClick={handleResetOriginal}
              disabled={saving}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore AI Original
            </Button>
          )}
        </div>
      </div>

      {editing ? (
        <Card>
          <form onSubmit={handleSaveEdits} className="space-y-4">
            <div>
              <label
                htmlFor="edit-sum-title"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                Title
              </label>
              <input
                id="edit-sum-title"
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-sum-overview"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                Overview
              </label>
              <textarea
                id="edit-sum-overview"
                rows={4}
                value={overviewDraft}
                onChange={(e) => setOverviewDraft(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label
                htmlFor="edit-sum-takeaways"
                className="block text-xs font-semibold text-[var(--text-primary)] mb-1"
              >
                Main Takeaways (one per line)
              </label>
              <textarea
                id="edit-sum-takeaways"
                rows={4}
                value={takeawaysDraft}
                onChange={(e) => setTakeawaysDraft(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] dark:bg-[var(--surface-secondary)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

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
        </Card>
      ) : (
        <>
          <Card>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--accent-blue)] mb-2">
              Overview
            </h3>
            <p className="text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">
              {activeContent.overview}
            </p>
          </Card>

          <div className="space-y-4">
            {(activeContent.sections || []).map((sec, idx) => (
              <Card key={`${sec.heading}-${idx}`}>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {sec.heading}
                  </h3>
                  {sec.pageRefs?.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {sec.pageRefs.map((p) => (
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

                <div className="space-y-3 text-sm text-[var(--text-secondary)] leading-relaxed">
                  {sec.paragraphs?.map((p, pIdx) => (
                    <p key={pIdx} className="text-[var(--text-primary)]">
                      {p}
                    </p>
                  ))}

                  {sec.bullets?.length > 0 && (
                    <ul className="list-disc pl-5 space-y-1.5 text-[var(--text-primary)]">
                      {sec.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  )}

                  {sec.definitions?.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Important Definitions
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {sec.definitions.map((def, dIdx) => (
                          <div
                            key={dIdx}
                            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-secondary)]/70 p-3 text-xs"
                          >
                            <p className="font-semibold text-[var(--text-primary)]">
                              {def.term}
                            </p>
                            <p className="mt-1 text-[var(--text-secondary)] leading-relaxed">
                              {def.definition}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {sec.formulas?.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Formulas &amp; Equations
                      </p>
                      <div className="space-y-1.5">
                        {sec.formulas.map((f, fIdx) => (
                          <div
                            key={fIdx}
                            className="rounded-xl border border-[var(--accent-indigo)]/25 bg-[var(--accent-indigo)]/6 px-3 py-2 font-mono text-xs text-[var(--text-primary)] overflow-x-auto"
                          >
                            {f}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {sec.examples?.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        Examples
                      </p>
                      <ul className="space-y-1.5">
                        {sec.examples.map((ex, eIdx) => (
                          <li
                            key={eIdx}
                            className="rounded-xl bg-[var(--surface-secondary)]/65 px-3 py-2 text-xs text-[var(--text-primary)]"
                          >
                            {ex}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </Card>
            ))}
          </div>

          {activeContent.keyTakeaways?.length > 0 && (
            <Card>
              <h3 className="text-sm font-bold text-[var(--text-primary)] mb-3 flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-[var(--accent-green)]" />
                Main Takeaways
              </h3>
              <ol className="list-decimal pl-5 space-y-2 text-sm text-[var(--text-primary)]">
                {activeContent.keyTakeaways.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ol>
            </Card>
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
