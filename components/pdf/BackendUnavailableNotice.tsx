"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CloudOff, RefreshCw, ArrowLeft, Cpu, Loader2 } from "lucide-react";
import { useBackendHealth } from "@/context/BackendHealthContext";

interface BackendUnavailableNoticeProps {
    toolName?: string;
    availabilityService?: "backend" | "worker";
    suggestedAlternative?: {
        name: string;
        href: string;
    };
    onRetry?: () => void;
}

/** Raw browser network errors ("Failed to fetch") are noise to users; other messages are kept. */
function plainBackendError(error: string | null | undefined): string {
    if (!error || /failed to fetch|network ?error|load failed|networkerror/i.test(error)) return " Please try again in a moment.";
    return ` ${error}`;
}

export default function BackendUnavailableNotice({
    toolName = "This tool",
    availabilityService = "backend",
    suggestedAlternative,
    onRetry,
}: BackendUnavailableNoticeProps) {
    const { status, error, workerReadiness, checkHealth, checkWorkerHealth } = useBackendHealth();
    const isWorker = availabilityService === "worker";
    const isPending = isWorker
        ? workerReadiness === "checking"
        : status === "unknown" || status === "checking";
    const isDegraded = isWorker ? workerReadiness === "not_ready" : status === "degraded";
    const [isRetrying, setIsRetrying] = useState(false);

    const handleRetry = async () => {
        setIsRetrying(true);
        try {
            await checkHealth(true);
            if (isWorker) await checkWorkerHealth(true);
            onRetry?.();
        } finally {
            setIsRetrying(false);
        }
    };

    if (isWorker ? workerReadiness === "ready" : status === "online") return null;

    return (
        <div
            role="status"
            aria-live="polite"
            aria-atomic="true"
            data-testid="backend-unavailable-execution-panel"
            className={`rounded-[var(--radius-press)] border p-6 sm:p-8 text-center space-y-4 my-6 animate-in fade-in ${isPending ? "border-[var(--outline)] bg-[var(--surface)]" : "border-l-2 border-l-[var(--warning)] border-[var(--outline)] bg-[var(--surface)]"}`}
        >
            <div className={`mx-auto w-12 h-12 rounded-[var(--radius-press)] flex items-center justify-center ${isPending ? "text-[var(--muted)]" : "border border-[var(--outline)] bg-[var(--container)] text-[var(--foreground)]"}`}>
                {isPending ? <Loader2 size={24} className="animate-spin" aria-hidden="true" /> : <CloudOff size={24} aria-hidden="true" />}
            </div>

            <div className="space-y-2 max-w-md mx-auto">
                <h3 className="text-lg font-bold text-[color:var(--foreground)]">
                    {isPending ? "Checking service availability…" : isDegraded ? "Cloud processing is temporarily unavailable" : "Service Temporarily Unavailable"}
                </h3>
                <p className="text-xs text-[var(--muted)] leading-relaxed">
                    {isPending
                        ? `${toolName} requires ${isWorker ? "a Worker document-processing capability" : "backend processing"}. Please wait while availability is checked.`
                        : isWorker
                            ? workerReadiness === "not_ready"
                                ? `${toolName} requires a Worker document-processing capability that is currently not ready. Other Backend services are evaluated separately. Device processing remains available where supported.`
                                : `${toolName} requires a Worker document-processing capability whose readiness could not be confirmed. Other Backend services are evaluated separately. Device processing remains available where supported.`
                            : isDegraded
                                ? `${toolName} requires backend dependencies that are currently not ready. Device processing remains available where supported.`
                                : `${toolName} requires the Platen PDF processing service, which is currently unreachable.${plainBackendError(error)}`}
                </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                <button
                    type="button"
                    onClick={handleRetry}
                    disabled={isRetrying || isPending}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-press)] bg-[var(--primary)] text-[var(--on-primary)] font-semibold text-xs transition hover:brightness-105 disabled:opacity-50 shadow-sm cursor-pointer"
                >
                    <RefreshCw size={13} className={isRetrying ? "animate-spin" : ""} />
                    <span>{isPending ? "Checking…" : isRetrying ? "Reconnecting..." : "Retry Connection"}</span>
                </button>

                <Link
                    href="/tools"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] text-xs font-semibold text-[color:var(--foreground)] hover:bg-[color:var(--background)] transition"
                >
                    <ArrowLeft size={13} />
                    <span>Browse All Tools</span>
                </Link>
            </div>

            {suggestedAlternative && (
                <div className="mt-4 pt-4 border-t border-[var(--outline)] text-xs text-[var(--muted)] flex items-center justify-center gap-2">
                    <Cpu size={14} className="text-[var(--primary)] shrink-0" />
                    <span>
                        Offline alternative available:{" "}
                        <Link
                            href={suggestedAlternative.href}
                            className="text-[var(--primary)] font-semibold hover:underline"
                        >
                            {suggestedAlternative.name}
                        </Link>
                    </span>
                </div>
            )}
        </div>
    );
}
