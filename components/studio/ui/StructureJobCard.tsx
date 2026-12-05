"use client";

import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import { RollerBar } from "@/components/ui/Roller";
import type { JobRecord } from "@/lib/structureJobs";

interface StructureJobCardProps {
    title: string;
    job: JobRecord | null;
    progress: number;
    statusLabel: string;
    error: string | null;
    isSubmitting: boolean;
    onReset?: () => void;
}

export default function StructureJobCard({
                                             title,
                                             job,
                                             progress,
                                             statusLabel,
                                             error,
                                             isSubmitting,
                                             onReset,
                                         }: StructureJobCardProps) {
    const message =
        error ||
        job?.message ||
        (isSubmitting ? "Uploading your document..." : "Waiting for processing to start...");

    const rollerState =
        job?.status === "failed" || error
            ? "failed"
            : job?.status === "succeeded"
                ? "complete"
                : "active";

    return (
        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-4 ">
            <div className="flex items-start justify-between gap-4">
                <div>
                    <h3 className="text-sm font-semibold text-[var(--foreground)]">{title}</h3>
                    <p className="mt-1 text-xs text-[var(--muted)]">{message}</p>
                </div>

                {onReset ? (
                    <button
                        type="button"
                        onClick={onReset}
                        className="inline-flex items-center gap-1 rounded-[var(--radius-press)] border border-[var(--outline)] px-3 py-2 text-xs font-medium text-[var(--foreground)] transition hover:bg-background"
                    >
                        <RefreshCw size={13} />
                        Reset
                    </button>
                ) : null}
            </div>

            <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--muted)]">
                    <span className="inline-flex items-center gap-2">
                        {job?.status === "failed" || error ? (
                            <AlertTriangle size={14} className="text-[var(--error)]" />
                        ) : isSubmitting || job?.status === "running" || job?.status === "queued" ? (
                            <Loader2 size={14} className="animate-spin text-[var(--foreground)]" />
                        ) : null}
                        {statusLabel}
                    </span>
                    <span>{Math.round(progress)}%</span>
                </div>

                <div className="" aria-hidden="true"><RollerBar value={Math.max(0, Math.min(100, progress))} state={rollerState} /></div>

                {job?.id ? (
                    <p className="text-[11px] text-[var(--muted)]">
                        Job ID: <span className="font-mono">{job.id}</span>
                    </p>
                ) : null}
            </div>
        </div>
    );
}
