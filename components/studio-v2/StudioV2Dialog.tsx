"use client";

import React, { useEffect, useRef } from "react";
import { AlertTriangle, X } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { DIALOG_BACKDROP, DIALOG_SURFACE, DIALOG_TITLE } from "@/components/ui/surfaces";

interface StudioV2DialogProps {
  open: boolean;
  title: string;
  labelledBy?: string;
  onClose: () => void;
  children: React.ReactNode;
  initialFocusRef?: React.RefObject<HTMLButtonElement | null>;
}

export const StudioV2Dialog: React.FC<StudioV2DialogProps> = ({
  open,
  title,
  labelledBy,
  onClose,
  children,
  initialFocusRef,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const titleId = labelledBy ?? `studio-dialog-title-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  useEffect(() => {
    if (!open) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const focusTarget = initialFocusRef?.current;
    (focusTarget ?? dialogRef.current?.querySelector<HTMLElement>("button, [href], input, textarea, select"))?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>("button, [href], input, textarea, select, [tabindex]:not([tabindex='-1'])")]
        .filter((element) => !element.hasAttribute("disabled"));
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, [initialFocusRef, onClose, open]);

  if (!open) return null;

  return (
    <div className={`${DIALOG_BACKDROP} z-[70] flex items-center justify-center p-4`} onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} className={`w-full max-w-md p-5 ${DIALOG_SURFACE}`}>
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className={`flex-1 ${DIALOG_TITLE}`}>{title}</h2>
          <IconButton size="sm" onClick={onClose} aria-label={`Close ${title}`} icon={<X className="h-4 w-4" aria-hidden="true" />} />
        </div>
        {children}
      </div>
    </div>
  );
};

interface StudioV2ConfirmDialogProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  confirmDisabled?: boolean;
  cancelDisabled?: boolean;
  destructive?: boolean;
  error?: string | null;
}

export const StudioV2ConfirmDialog: React.FC<StudioV2ConfirmDialogProps> = ({
  open,
  title,
  description,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
  confirmDisabled = false,
  cancelDisabled = false,
  destructive = false,
  error = null,
}) => {
  const cancelRef = useRef<HTMLButtonElement>(null);
  return (
    <StudioV2Dialog open={open} title={title} onClose={onCancel} initialFocusRef={cancelRef}>
      <p className="mt-3 text-[13px] leading-[19px] text-[var(--foreground)]">{description}</p>
      {error && <p role="alert" className="mt-3 flex items-start gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] border-l-2 border-l-[var(--error)] bg-[var(--surface)] p-2 text-[13px] leading-[19px] text-[var(--foreground)]"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--error)]" aria-hidden="true" /><span>{error}</span></p>}
      <div className="mt-5 flex justify-end gap-2">
        <button ref={cancelRef} type="button" onClick={onCancel} disabled={cancelDisabled} className="studio-v2-focus inline-flex min-h-9 items-center justify-center rounded-[var(--radius-press)] border border-[var(--ink)] bg-transparent px-4 py-2 text-[14px] font-semibold leading-[18px] text-[var(--foreground)] hover:bg-[var(--container)] disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)] disabled:text-[var(--muted)]">{cancelLabel}</button>
        <button type="button" onClick={onConfirm} disabled={confirmDisabled} className={`studio-v2-focus ${destructive ? "inline-flex min-h-9 items-center justify-center rounded-[var(--radius-press)] border border-[var(--primary)] bg-transparent px-4 py-2 text-[14px] font-semibold leading-[18px] text-[var(--primary)] hover:bg-[var(--surface)] disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)] disabled:text-[var(--muted)]" : "studio-v2-primary inline-flex min-h-9 items-center justify-center rounded-[var(--radius-press)] px-4 py-2 text-[14px] font-semibold leading-[18px] text-[var(--on-primary)] disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)] disabled:text-[var(--muted)] disabled:shadow-none"}`}>{confirmLabel}</button>
      </div>
    </StudioV2Dialog>
  );
};
