import type {EditorJobRecord} from "@/lib/editorJobs";
import {AlertTriangle, CheckCircle2, Loader2} from "lucide-react";
import {RollerBar} from "@/components/ui/Roller";

export default function JobProgressCard({
                             title,
                             job,
                             active,
                             description,
                             accent = "indigo",
                             phase,
                         }: {
    title: string;
    job: (Pick<EditorJobRecord, "id" | "message"> & { status: EditorJobRecord["status"] | "checking"; progress?: number }) | null;
    active: boolean;
    description: string;
    accent?: "indigo" | "emerald" | "rose";
    phase?: "uploading" | "submitting" | "checking" | "failed";
}) {
    const status = phase === "failed" ? "failed" : job?.status ?? phase ?? (active ? "preparing" : "idle");
    const progress = job?.progress === undefined ? null : Math.max(0, Math.min(100, job.progress));
    const statusLabel = {
        preparing: "Preparing",
        uploading: "Uploading PDF",
        submitting: "Submitting extraction",
        checking: "Checking status",
        queued: "Queued",
        running: "Running",
        cancel_requested: "Cancelling",
        succeeded: "Done",
        failed: "Failed",
        cancelled: "Cancelled",
        idle: "Idle",
    }[status];

    const icon =
        status === "succeeded" ? (
            <CheckCircle2 size={20} />
        ) : status === "failed" || status === "cancelled" ? (
            <AlertTriangle size={20} />
        ) : (
            <Loader2 className={active ? "animate-spin motion-reduce:animate-none" : undefined} size={20} />
        );

    const terminal = status === "succeeded" || status === "failed" || status === "cancelled";
    const failed = status === "failed" || status === "cancelled";
    // Status colour is the left rule and the icon only; text stays foreground/muted on surface (pairs >= 4.5).
    const ruleClass = status === "succeeded" ? "border-l-[var(--success)]" : failed ? "border-l-[var(--error)]" : "border-l-[var(--ink)]";
    const iconClass = status === "succeeded" ? "text-[var(--success)]" : failed ? "text-[var(--error)]" : "text-[var(--foreground)]";
    // accent is kept for API compatibility; the Roller fill is always primary (spec §8).
    void accent;

    return (
        <div role="status" className={`mb-5 rounded-[var(--radius-press)] border border-l-4 border-[var(--outline)] bg-[var(--surface)] p-4 text-[var(--foreground)] ${ruleClass}`}>
            <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                    <div className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] ${iconClass}`}>
                        {icon}
                    </div>
                    <div>
                        <h4 className="font-display text-[17px] font-medium leading-[22px]">{title}</h4>
                        <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">
                            {phase === "failed" ? description : job?.message || description}
                        </p>
                    </div>
                </div>

                <div className="text-right">
                    <p className="font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--foreground)]">
                        {statusLabel}
                    </p>
                    {progress !== null && <p className="mt-1 font-mono text-[17px] font-medium tabular-nums">{progress}%</p>}
                </div>
            </div>

            {progress !== null ? (
                <div className="mt-4"><RollerBar value={progress} state={status === "succeeded" ? "complete" : failed ? "failed" : "active"} /></div>
            ) : active && !terminal ? (
                <div className="mt-4"><RollerBar /></div>
            ) : null}
            {job?.id && <p className="mt-3 text-right font-mono text-[11px] leading-[15px] text-[var(--muted)]" title={job.id}>
                Job {job.id.slice(0, 8)}
            </p>}
        </div>
    );
}
