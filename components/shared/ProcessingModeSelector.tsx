"use client";

import { Cpu, HardDrive, Zap, CloudOff } from "lucide-react";
import { useEffect, useLayoutEffect } from "react";
import { ProcessingMode, ToolPolicy } from "@/lib/execution/types";
import { useBackendHealth } from "@/context/BackendHealthContext";
import {useAuth} from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import { hasCloudSubmissionInitiated } from "@/lib/security/pdfInputPreparation";

interface ProcessingModeSelectorProps {
    mode: ProcessingMode;
    onChange: (mode: ProcessingMode) => void;
    toolPolicy?: ToolPolicy;
    disabled?: boolean;
    cloudSubmissionInitiated?: boolean;
}

export function ProcessingModeSelector({
    mode,
    onChange,
    toolPolicy = "CLIENT_PREFERRED",
    disabled = false,
    cloudSubmissionInitiated,
}: ProcessingModeSelectorProps) {
    const { status } = useBackendHealth();
    const {billingPolicy, cancelPendingAction} = useAuth();
    const { file } = useSharedTool();
    const submissionStarted = cloudSubmissionInitiated ?? hasCloudSubmissionInitiated(file);
    const effectiveMode = submissionStarted && mode === "device" ? "cloud" : mode;
    const isCloudOffline = status === "offline";
    const isCloudOnly = toolPolicy === "BACKEND_ONLY" || toolPolicy === "SECURITY_CRITICAL_BACKEND";

    useLayoutEffect(() => cancelPendingAction, [cancelPendingAction]);

    useEffect(() => {
        if (submissionStarted && mode === "device") onChange("cloud");
    }, [submissionStarted, mode, onChange]);

    const requestModeChange = (nextMode: ProcessingMode) => {
        if (nextMode === "device" && submissionStarted) return;
        if (nextMode !== mode) cancelPendingAction();
        onChange(nextMode);
    };

    const segment = (active: boolean) =>
        `flex items-center justify-center gap-1.5 rounded-[var(--radius-press)] border px-3 py-2 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] transition-colors duration-[var(--duration-stamp)] disabled:cursor-not-allowed disabled:opacity-60 ${
            active
                ? "border-[var(--ink)] bg-[var(--foreground)] text-[var(--background)]"
                : "border-transparent text-[var(--muted)] hover:bg-[var(--container)] hover:text-[var(--foreground)]"
        }`;
    const note = "rounded-[var(--radius-press)] border border-l-2 border-[var(--outline)] border-l-[var(--warning)] bg-[var(--warning-subtle)] p-3 text-[13px] leading-[19px] text-[var(--foreground)]";

    if (isCloudOnly) {
        return (
            <div data-mode-selector="cloud-only" className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-4">
                <div className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--foreground)]">
                    {isCloudOffline ? (
                        <CloudOff size={16} aria-hidden="true" className="text-[var(--warning)]" />
                    ) : (
                        <Zap size={16} aria-hidden="true" className="text-[var(--warning)]" />
                    )}
                    <span>
                        {isCloudOffline ? "Cloud Server Engine Offline" : "Cloud Server Engine Required"}
                    </span>
                </div>
                <p className="mt-2 text-[13px] leading-[19px] text-[var(--muted)]">
                    {isCloudOffline
                        ? "This tool requires server-side binary processing, but the Platen PDF backend is currently unavailable."
                        : "This tool requires server-side binary processing and runs on Platen Cloud."}
                </p>
            </div>
        );
    }

    return (
        <div data-mode-selector className="space-y-3 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--foreground)]">
                    <Cpu size={16} aria-hidden="true" className="text-[var(--primary)]" />
                    Execution Venue
                </label>
                <span className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] px-2 py-0.5 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--foreground)]">
                    {effectiveMode === "auto" ? "Auto (Recommended)" : effectiveMode === "device" ? "My Device (Free)" : billingPolicy?.mode === "free" ? "Cloud Server (Free)" : "Cloud Server"}
                </span>
            </div>

            <div className="grid grid-cols-3 gap-1 rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--background)] p-1">
                <button
                    type="button"
                    aria-pressed={effectiveMode === "auto"}
                    disabled={disabled}
                    onClick={() => requestModeChange("auto")}
                    className={segment(effectiveMode === "auto")}
                >
                    <Zap size={13} aria-hidden="true" />
                    <span>Auto</span>
                </button>

                <button
                    type="button"
                    aria-pressed={effectiveMode === "device"}
                    disabled={disabled || submissionStarted}
                    title={submissionStarted ? "A Cloud request was started for this input; bytes may have been sent." : undefined}
                    onClick={() => requestModeChange("device")}
                    className={segment(effectiveMode === "device")}
                >
                    <Cpu size={13} aria-hidden="true" />
                    <span>Device</span>
                </button>

                <button
                    type="button"
                    aria-pressed={effectiveMode === "cloud"}
                    disabled={disabled}
                    onClick={() => requestModeChange("cloud")}
                    className={segment(effectiveMode === "cloud")}
                >
                    <HardDrive size={13} aria-hidden="true" />
                    <span>Cloud</span>
                </button>
            </div>

            {submissionStarted && (
                <p role="status" className={note}>
                    A Cloud request was started for this input. File delivery may have occurred; Device-only mode is unavailable, and changing the mode cannot recall a request.
                </p>
            )}

            {effectiveMode === "cloud" && isCloudOffline ? (
                <div className={`${note} space-y-2`}>
                    <div className="flex items-center gap-1.5 font-semibold">
                        <CloudOff size={14} aria-hidden="true" className="shrink-0 text-[var(--warning)]" />
                        <span>Cloud processing is currently unavailable.</span>
                    </div>
                    <p className="text-[13px] leading-[19px] text-[var(--muted)]">
                        {submissionStarted
                            ? "The backend service is offline or unreachable. A Cloud request was started for this input and may have sent data, so Device mode remains unavailable. You can switch to Auto or cancel."
                            : "The backend service is offline or unreachable. Switch to Auto or Device mode to process locally in your browser."}
                    </p>
                    <div className="flex gap-2 pt-1">
                        <button
                            type="button"
                            disabled={submissionStarted || disabled}
                            onClick={() => requestModeChange("device")}
                            className="rounded-[var(--radius-press)] border border-[var(--ink)] bg-transparent px-3 py-1.5 text-[13px] font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--container)] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            Switch to Device
                        </button>
                        <button
                            type="button"
                            onClick={() => requestModeChange("auto")}
                            className="rounded-[var(--radius-press)] border border-[var(--ink)] bg-transparent px-3 py-1.5 text-[13px] font-semibold text-[var(--foreground)] transition-colors hover:bg-[var(--container)]"
                        >
                            Switch to Auto
                        </button>
                    </div>
                </div>
            ) : (
                <p className="text-[13px] leading-[19px] text-[var(--muted)]">
                    {effectiveMode === "auto" && "Runs locally on your device for free when safe; automatically uses cloud for large files."}
                    {effectiveMode === "device" && (billingPolicy?.mode === "free"
                        ? "Runs entirely in your browser. Your file stays on your device."
                        : "Runs 100% locally in your browser. Uses 0 server credits and keeps data private.")}
                    {effectiveMode === "cloud" && (billingPolicy?.mode === "free"
                        ? "Executes on Platen cloud processing. Processing is currently free; technical limits still apply."
                        : billingPolicy?.processing_unit_limits_enforced
                            ? "Executes on Platen high-performance cloud engine. Consumes account plan credits."
                            : "Executes on Platen cloud processing. Billing policy is currently unavailable.")}
                </p>
            )}
        </div>
    );
}
