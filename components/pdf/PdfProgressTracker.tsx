"use client";

import React, { useEffect, useState } from "react";
import { Loader2, RefreshCw, XCircle, AlertCircle, CheckCircle2, Upload } from "lucide-react";
import type { TaskStatus } from "@/hooks/useAsyncTask";
import { Button } from "@/components/ui/Button";
import { Roller } from "@/components/ui/Roller";

export interface PdfProgressTrackerProps {
    taskId: string;
    status?: TaskStatus | string;
    progress?: number;
    error?: string | null;
    isCancelling?: boolean;
    canRestart?: boolean;
    onCancel?: () => void;
    onRestart?: () => void;
    onReupload?: () => void;
    onComplete?: (downloadUrl: string) => void;
}

export function PdfProgressTracker({
    taskId,
    status: externalStatus,
    progress: externalProgress,
    error: externalError,
    isCancelling = false,
    canRestart = false,
    onCancel,
    onRestart,
    onReupload,
    onComplete,
}: PdfProgressTrackerProps) {
    const [internalProgress, setInternalProgress] = useState(0);
    const [internalStatus, setInternalStatus] = useState<string>("Initializing task execution...");
    const [internalError, setInternalError] = useState<string | null>(null);

    // Fallback WebSocket/polling if external status is not provided
    useEffect(() => {
        if (externalStatus) return;
        if (!taskId) return;

        const baseApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
        const baseWsUrl = baseApiUrl.replace(/^http/, "ws");

        const ws = new WebSocket(`${baseWsUrl}/api/v1/tasks/${taskId}/progress`);

        ws.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                setInternalProgress(data.progress || 0);
                setInternalStatus(data.status || "Processing task...");
                if (data.error) {
                    setInternalError(data.error);
                }

                if (data.status === "COMPLETED" || data.progress === 100) {
                    const downloadUrl = data.downloadToken
                        ? `/api/v1/download/${taskId}?token=${encodeURIComponent(data.downloadToken)}`
                        : `/api/v1/download/${taskId}`;
                    onComplete?.(downloadUrl);
                    ws.close();
                }
            } catch (err) {
                console.error("Failed to parse websocket frame context:", err);
            }
        };

        ws.onerror = () => {
            setInternalStatus("Workspace socket loop disconnected unexpectedly.");
        };

        return () => {
            ws.close();
        };
    }, [taskId, externalStatus, onComplete]);

    const status = (externalStatus || internalStatus) as TaskStatus | string;
    const progress = externalProgress !== undefined ? externalProgress : internalProgress;
    const error = externalError !== undefined ? externalError : internalError;

    const isPending = status === "PENDING";
    const isProcessing = status === "PROCESSING" || status === "Initializing task execution..." || status === "Processing task...";
    const isCompleted = status === "COMPLETED";
    const isFailed = status === "FAILED";
    const isCancelled = status === "CANCELLED";

    const rollerLabel = isCancelling
        ? "Cancelling"
        : isPending
            ? "Queued"
            : isCompleted
                ? "Done"
                : isFailed
                    ? "Failed"
                    : isCancelled
                        ? "Cancelled"
                        : "Pressing";
    // Pending has no measurable progress yet, so its roller is indeterminate; every other state shows the real percentage.
    const rollerValue = isPending || isCancelling ? undefined : progress;

    return (
        <div data-progress-tracker className="w-full max-w-md rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6 text-[var(--foreground)]">
            {/* Header & Status message */}
            <div className="mb-4 flex items-center space-x-2">
                {isCancelling && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-[var(--warning)] motion-reduce:animate-none" />}
                {(isPending || isProcessing) && !isCancelling && (
                    <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-[var(--primary)] motion-reduce:animate-none" />
                )}
                {isCompleted && <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-[var(--success)]" />}
                {isFailed && <AlertCircle aria-hidden="true" className="h-4 w-4 text-[var(--error)]" />}
                {isCancelled && <XCircle aria-hidden="true" className="h-4 w-4 text-[var(--warning)]" />}

                <span className="text-[15px] font-semibold leading-[22px] text-[var(--foreground)]">
                    {isCancelling
                        ? "Cancelling task..."
                        : isPending
                        ? "Pending in queue..."
                        : isProcessing
                        ? `Processing task (${progress}%)`
                        : isCompleted
                        ? "Task completed!"
                        : isFailed
                        ? "Task failed"
                        : isCancelled
                        ? "Task cancelled"
                        : String(status)}
                </span>
            </div>

            {/* Roller progress: determinate with the real percentage, indeterminate while queued; hatch removed on failure. */}
            <Roller
                value={rollerValue}
                label={rollerLabel}
                state={isFailed || isCancelled ? "failed" : isCompleted ? "complete" : "active"}
            />

            {/* Error detail: icon + mono label + message */}
            {(isFailed || isCancelled) && error && (
                <div className="mt-4 flex items-start gap-2 border-l-2 border-[var(--error)] bg-[var(--surface)] py-1 pl-2">
                    <XCircle aria-hidden="true" size={14} className="mt-0.5 shrink-0 text-[var(--error)]" />
                    <span aria-hidden="true" className="mt-px shrink-0 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px]">Error</span>
                    <p className="min-w-0 break-words text-[13px] leading-[19px] text-[var(--foreground)]">{error}</p>
                </div>
            )}

            {/* Action Buttons */}
            <div className="mt-4 flex items-center justify-end space-x-2">
                {(isPending || isProcessing) && onCancel && (
                    <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={onCancel}
                        disabled={isCancelling}
                        iconLeft={isCancelling ? <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" /> : <XCircle aria-hidden="true" className="h-3.5 w-3.5" />}
                    >
                        {isCancelling ? "Cancelling..." : "Cancel Task"}
                    </Button>
                )}

                {(isFailed || isCancelled) && canRestart && onRestart && (
                    <Button
                        type="button"
                        size="sm"
                        onClick={onRestart}
                        disabled={isCancelling}
                        iconLeft={<RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />}
                    >
                        Restart Task
                    </Button>
                )}

                {(isFailed || isCancelled) && !canRestart && onReupload && (
                    <Button
                        type="button"
                        size="sm"
                        onClick={onReupload}
                        iconLeft={<Upload aria-hidden="true" className="h-3.5 w-3.5" />}
                    >
                        Re-upload File to Retry
                    </Button>
                )}
            </div>
        </div>
    );
}
