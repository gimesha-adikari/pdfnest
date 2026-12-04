"use client";

import React from "react";
import { Loader2, Redo2, Trash2, Undo2, X, ScanText, Sparkles, Wand2, PencilLine, Palette, SquareStack, ShieldCheck } from "lucide-react";
import {
  StudioJobDTO,
  StudioMarkupAction,
  StudioMarkupBox,
  StudioMarkupMode,
  StudioMarkupAnalysis,
} from "@/lib/studio-v2/api";
import { StudioV2ColorPicker } from "./StudioV2ColorPicker";

interface StudioV2MarkupPanelProps {
  action: StudioMarkupAction;
  mode: StudioMarkupMode;
  boxes: StudioMarkupBox[];
  analysis: StudioMarkupAnalysis | null;
  analysisLoading?: boolean;
  analysisError?: string | null;
  job: StudioJobDTO | null;
  error: string | null;
  disabled?: boolean;
  onActionChange: (action: StudioMarkupAction) => void;
  onModeChange: (mode: StudioMarkupMode) => void;
  color: string;
  onColorChange: (color: string) => void;
  onClear: () => void;
  onRemoveBox: (boxId: string) => void;
  onApply: () => void;
  onCancel: () => void;
  onCancelJob: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
}

const actionLabels: Record<StudioMarkupAction, string> = {
  highlight: "Highlight",
  underline: "Underline",
  strikeout: "Strikeout",
};

const actionDefaultColors: Record<StudioMarkupAction, string> = {
  highlight: "#FFFF00",
  underline: "#FF4D4D",
  strikeout: "#FF0000",
};

function isTerminal(job: StudioJobDTO | null) {
  return Boolean(job && ["succeeded", "failed", "cancelled"].includes(job.status));
}

export const StudioV2MarkupPanel: React.FC<StudioV2MarkupPanelProps> = ({
  action,
  mode,
  boxes,
  analysis,
  analysisLoading = false,
  analysisError = null,
  job,
  error,
  disabled = false,
  onActionChange,
  onModeChange,
  color,
  onColorChange,
  onClear,
  onRemoveBox,
  onApply,
  onCancel,
  onCancelJob,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
}) => {
  const busy = Boolean(job && !isTerminal(job));
  const canApply = boxes.length > 0 && !busy && !disabled;

  return (
    <section className="studio-v2-markup-panel space-y-3" aria-label="Markup tools">
      <div className="studio-v2-markup-section-heading"><span><Wand2 size={14} />Markup tool</span><em>{boxes.length ? `${boxes.length} pending` : "Ready"}</em></div>
      <div className="studio-v2-markup-intro">
        <p className="mt-1 text-[11px] leading-4 text-[var(--muted)]">
          Choose Highlight, Underline, or Strikeout, then drag a region on the canvas. Smart uses native text first and OCR only when needed.
        </p>
      </div>

      <div className="studio-v2-markup-section-heading"><span><Wand2 size={14} />Detection mode</span></div>
      <div className="studio-v2-markup-card studio-v2-markup-mode-card flex items-center justify-between gap-2">
        <div className="grid flex-1 grid-cols-3 gap-1" role="radiogroup" aria-label="Markup mode">
          {(["smart", "manual", "ocr"] as StudioMarkupMode[]).map((candidate) => (
            <button
              key={candidate}
              type="button"
              onClick={() => onModeChange(candidate)}
              disabled={busy || disabled}
              role="radio"
              aria-checked={mode === candidate}
              data-testid={`studio-markup-mode-${candidate}`}
              className={`rounded-[var(--radius-press)] border px-1 py-2 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                mode === candidate
                  ? "border-[var(--ink)] bg-[var(--container)] text-[var(--foreground)]"
                  : "border-[var(--outline)] text-[var(--foreground)] hover:border-[var(--ink)]"
              }`}
            >{candidate === "smart" ? "Smart" : candidate === "manual" ? "Manual" : "OCR"}</button>
          ))}
        </div>
        <div className="flex items-center gap-1" aria-label="Pending markup history">
          <button type="button" onClick={onUndo} disabled={!canUndo || busy || disabled} title="Undo pending markup (Ctrl+Z)" data-testid="studio-markup-undo" className="rounded-[var(--radius-press)] p-1.5 text-[var(--foreground)] hover:bg-[var(--container)] disabled:opacity-30"><Undo2 className="h-3.5 w-3.5" /></button>
          <button type="button" onClick={onRedo} disabled={!canRedo || busy || disabled} title="Redo pending markup (Ctrl+Y)" data-testid="studio-markup-redo" className="rounded-[var(--radius-press)] p-1.5 text-[var(--foreground)] hover:bg-[var(--container)] disabled:opacity-30"><Redo2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>

      <div className="studio-v2-markup-section-heading"><span><PencilLine size={14} />Markup action</span></div>
      <div className="studio-v2-markup-card grid grid-cols-3 gap-1" role="group" aria-label="Markup action">
        {(Object.keys(actionLabels) as StudioMarkupAction[]).map((candidate) => (
          <button
            key={candidate}
            type="button"
            onClick={() => onActionChange(candidate)}
            disabled={busy || disabled}
            aria-pressed={action === candidate}
            data-testid={`studio-markup-action-${candidate}`}
            className={`rounded-[var(--radius-press)] border px-1 py-2 text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
              action === candidate
                ? "border-[var(--ink)] bg-[var(--container)] text-[var(--foreground)]"
                : "border-[var(--outline)] text-[var(--foreground)] hover:border-[var(--ink)]"
            }`}
          >
            <span className="mx-auto mb-1 block h-1.5 w-6 rounded-[var(--radius-press)]" style={{ backgroundColor: candidate === action ? color : actionDefaultColors[candidate] }} />
            {actionLabels[candidate]}
          </button>
        ))}
      </div>

      <div className="studio-v2-markup-section-heading"><span><Palette size={14} />Appearance</span></div>
      <div className="studio-v2-markup-card studio-v2-markup-appearance"><StudioV2ColorPicker value={color} onChange={onColorChange} label={`${actionLabels[action]} color`} disabled={busy || disabled} testId="studio-markup-color" /></div>

      <div className="studio-v2-markup-card rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-2 text-[11px] text-[var(--foreground)]" data-testid="studio-markup-guidance" aria-live="polite">
        <div className="flex items-start gap-2">
          {mode === "ocr" ? <ScanText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--foreground)]" /> : <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--success)]" />}
          <span>{mode === "manual" ? "Manual marks the exact rectangle you draw." : mode === "ocr" ? "OCR explicitly analyzes the selected page region, including scanned content." : "Smart snaps to native PDF text first and falls back to OCR for scanned or textless regions."}</span>
        </div>
        {analysisLoading && <div className="mt-1 text-[var(--muted)]">Checking page structure…</div>}
        {analysisError && <div className="mt-1 text-[var(--foreground)]">Page analysis unavailable; Smart will still use its worker text-first fallback.</div>}
        {analysis && boxes.length > 0 && (() => {
          const page = analysis.pages.find((candidate) => candidate.page === boxes[boxes.length - 1].page);
          if (!page) return null;
          return <div className="mt-1 text-[var(--muted)]">Page {page.page}: {page.kind === "scanned" ? "scanned content; Smart will use OCR" : page.kind === "mixed" ? "mixed content; Smart prefers native text" : page.kind === "text" ? "selectable text detected" : `${page.kind} page`}</div>;
        })()}
      </div>

      <div className="studio-v2-markup-section-heading"><span><SquareStack size={14} />Pending regions</span><em>{boxes.length ? `${boxes.length} total` : "None"}</em></div>
      <div className="studio-v2-markup-card rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-2 text-[11px] text-[var(--foreground)]" aria-live="polite">
        <div className="flex items-center justify-between">
          <span>{boxes.length} region{boxes.length === 1 ? "" : "s"} selected</span>
          <button type="button" onClick={onClear} disabled={boxes.length === 0 || busy} className="text-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-40" aria-label="Clear markup regions" data-testid="studio-markup-clear">
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
        {boxes.length > 0 && (
          <div className="mt-2 max-h-20 space-y-1 overflow-y-auto border-t border-[var(--outline)] pt-2">
            {boxes.map((box, index) => (
              <div key={box.id} className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--muted)]" data-testid={`studio-markup-region-${index + 1}`}>
                <span className="truncate">Page {box.page}: {Math.round(box.x)},{Math.round(box.y)} {Math.round(box.width)}×{Math.round(box.height)}</span>
                <button type="button" onClick={() => onRemoveBox(box.id)} disabled={busy} aria-label={`Remove markup region ${index + 1}`} className="shrink-0 text-[var(--muted)] hover:text-[var(--foreground)] disabled:opacity-40">
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="studio-v2-markup-card studio-v2-markup-guidance rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-2 text-[11px] text-[var(--foreground)]"><div className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--foreground)]" /><div><strong className="block text-xs text-[var(--foreground)]">Pending markup stays editable</strong><p className="mt-1 text-[11px] leading-4 text-[var(--muted)]">Apply creates a new production version. Cancel asks before discarding a draft.</p></div></div></div>

      {job && (
        <div className={`rounded-[var(--radius-press)] border px-2 py-2 text-[11px] ${job.status === "failed" ? "border-[var(--error)] bg-[var(--error-subtle)] text-[var(--foreground)]" : "border-[var(--outline)] bg-[var(--surface)] text-[var(--foreground)]"}`} data-testid="studio-markup-job-status" aria-live="polite">
          <div className="flex items-center justify-between gap-2">
            <span>{job.status === "succeeded" ? "Markup applied" : job.status === "cancelled" ? "Markup cancelled" : job.status === "failed" ? "Markup failed" : `Markup ${job.status}`}</span>
            {!isTerminal(job) && <button type="button" onClick={onCancelJob} className="text-[var(--foreground)] hover:underline" data-testid="studio-markup-cancel">Cancel</button>}
          </div>
          {job.status !== "succeeded" && job.status !== "failed" && job.status !== "cancelled" && <div className="mt-1 text-[var(--muted)]">{job.progress}%{job.message ? ` · ${job.message}` : ""}</div>}
          {job.error && <div className="mt-1 text-[var(--foreground)]">{job.error}</div>}
        </div>
      )}
      {error && <p className="text-[11px] text-[var(--foreground)]" role="status">{error}</p>}

      <div className="flex gap-2">
        <button type="button" onClick={onCancel} disabled={busy} className="flex-1 rounded-[var(--radius-press)] border border-[var(--outline)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:border-[var(--outline)] disabled:opacity-40">Cancel</button>
        <button type="button" onClick={onApply} disabled={!canApply} data-testid="studio-markup-apply" className="flex-[2] rounded-[var(--radius-press)] border border-[var(--primary)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:bg-[var(--container)] disabled:cursor-not-allowed disabled:opacity-40">
          {busy ? <><Loader2 className="mr-1 inline h-3.5 w-3.5 animate-spin" />Applying…</> : `Apply ${actionLabels[action]}`}
        </button>
      </div>
    </section>
  );
};
