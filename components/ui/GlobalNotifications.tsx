"use client";

import { useEffect, useRef, useState } from "react";
import {
    AlertTriangle,
    CheckCircle2,
    Info,
    ArrowRight,
    X,
    XCircle,
    type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { toastSurface } from "@/components/ui/surfaces";

export type ToastType = "success" | "error" | "info" | "warning";

export type ToastAction = {
    label: string;
    onClick: () => void;
};

export interface ToastItem {
    id: string;
    type: ToastType;
    message: string;
    title?: string;
    description?: string;
    duration?: number; // ms
    action?: ToastAction;
}

type NotifyHandler = (toast: ToastItem) => void;

declare global {
    interface Window {
        __GLOBAL_NOTIFY__?: NotifyHandler;
    }
}

type ToastStyle = {
    icon: LucideIcon;
    /** Status colour for the icon and the progress strip (decoration + 3:1 icon; the label text carries the meaning). */
    colour: string;
};

const toastStyles: Record<ToastType, ToastStyle> = {
    success: { icon: CheckCircle2, colour: "text-[var(--success)]" },
    error: { icon: XCircle, colour: "text-[var(--error)]" },
    warning: { icon: AlertTriangle, colour: "text-[var(--warning)]" },
    info: { icon: Info, colour: "text-[var(--info)]" },
};

function getDuration(toast: ToastItem): number {
    if (typeof toast.duration === "number") return toast.duration;

    switch (toast.type) {
        case "error":
            return 7000;
        case "warning":
            return 5500;
        case "info":
            return 4200;
        case "success":
        default:
            return 3500;
    }
}

function getToastLabel(type: ToastType): string {
    switch (type) {
        case "success":
            return "Success";
        case "error":
            return "Error";
        case "warning":
            return "Warning";
        case "info":
        default:
            return "Info";
    }
}

function createId(): string {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }
    return `toast_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

export default function GlobalNotifications() {
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const timersRef = useRef<
        Map<
            string,
            {
                timerId: number;
                remaining: number;
                startedAt: number;
                paused: boolean;
            }
        >
    >(new Map());

    const clearToastTimer = (id: string) => {
        const current = timersRef.current.get(id);
        if (!current) return;

        window.clearTimeout(current.timerId);
        timersRef.current.delete(id);
    };

    const scheduleToastRemoval = (toast: ToastItem, remaining: number) => {
        clearToastTimer(toast.id);

        // eslint-disable-next-line react-hooks/purity
        const startedAt = Date.now();
        const timerId = window.setTimeout(() => {
            setToasts((prev) => prev.filter((t) => t.id !== toast.id));
            timersRef.current.delete(toast.id);
        }, Math.max(0, remaining));

        timersRef.current.set(toast.id, {
            timerId,
            remaining,
            startedAt,
            paused: false,
        });
    };

    const removeToast = (id: string) => {
        clearToastTimer(id);
        setToasts((prev) => prev.filter((t) => t.id !== id));
    };

    const pauseToast = (id: string) => {
        const timer = timersRef.current.get(id);
        if (!timer || timer.paused) return;

        window.clearTimeout(timer.timerId);
        // eslint-disable-next-line react-hooks/purity
        timer.remaining = Math.max(0, timer.remaining - (Date.now() - timer.startedAt));
        timer.paused = true;
        timersRef.current.set(id, timer);
    };

    const resumeToast = (toast: ToastItem) => {
        const timer = timersRef.current.get(toast.id);
        if (!timer || !timer.paused) return;

        scheduleToastRemoval(toast, timer.remaining);
    };

    useEffect(() => {
        const handler: NotifyHandler = (toast) => {
            const nextToast = {
                ...toast,
                id: toast.id || createId(),
            };

            setToasts((prev) => [nextToast, ...prev].slice(0, 5));
            scheduleToastRemoval(nextToast, getDuration(nextToast));
        };

        window.__GLOBAL_NOTIFY__ = handler;

        return () => {
            delete window.__GLOBAL_NOTIFY__;
            timersRef.current.forEach((timer) => {
                window.clearTimeout(timer.timerId);
            });
            timersRef.current.clear();
        };
    }, []);

    return (
        <div className="fixed right-4 top-[calc(var(--header-h)+16px)] z-[9999] flex w-[380px] max-w-[calc(100vw-2rem)] flex-col gap-3 pointer-events-none">
            {toasts.map((toast, index) => {
                const style = toastStyles[toast.type];
                const Icon = style.icon;
                const duration = getDuration(toast);

                return (
                    <div
                        key={toast.id}
                        role="status"
                        aria-live={toast.type === "error" ? "assertive" : "polite"}
                        data-toast-status={toast.type}
                        onMouseEnter={() => pauseToast(toast.id)}
                        onMouseLeave={() => resumeToast(toast)}
                        className={[
                            "group pointer-events-auto relative overflow-hidden",
                            toastSurface(toast.type),
                            "motion-safe:animate-[dialog-rise_150ms_cubic-bezier(0.2,0,0,1)]",
                        ].join(" ")}
                        style={{
                            zIndex: 10000 - index,
                        }}
                    >
                        <div className="relative flex items-start gap-3 px-4 py-4">
                            <Icon size={18} aria-hidden="true" className={["mt-0.5 shrink-0", style.colour].join(" ")} />

                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px]">
                                    <span className="text-[var(--foreground)]">{getToastLabel(toast.type)}</span>

                                    {toast.type === "error" && toast.description ? (
                                        <span className="text-[var(--muted)]">Billing</span>
                                    ) : null}
                                </div>

                                {toast.title ? (
                                    <p className="mt-2 text-[15px] font-semibold leading-5 text-[var(--foreground)]">
                                        {toast.title}
                                    </p>
                                ) : null}

                                <p className={[
                                    toast.title ? "mt-1.5" : "mt-2",
                                    "text-[13px] leading-[19px] text-[var(--foreground)]",
                                ].join(" ")}>
                                    {toast.message}
                                </p>

                                {toast.description ? (
                                    <p className="mt-2 text-[13px] leading-[19px] text-[var(--muted)]">
                                        {toast.description}
                                    </p>
                                ) : null}

                                <div className="mt-3 flex flex-wrap items-center gap-3">
                                    {toast.action ? (
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            onClick={toast.action.onClick}
                                            iconRight={<ArrowRight size={13} aria-hidden="true" />}
                                        >
                                            {toast.action.label}
                                        </Button>
                                    ) : null}

                                    <span className="font-mono text-[11px] leading-[15px] text-[var(--muted)]">
                                        Auto-dismisses in {Math.ceil(duration / 1000)}s
                                    </span>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => removeToast(toast.id)}
                                className="rounded-[var(--radius-press)] border border-transparent p-1.5 text-[var(--muted)] transition-colors duration-[var(--duration-stamp)] hover:border-[var(--outline)] hover:bg-[var(--container)] hover:text-[var(--foreground)]"
                                aria-label="Dismiss notification"
                            >
                                <X size={14} aria-hidden="true" />
                            </button>
                        </div>

                        {/* Countdown strip: status-coloured fill on the container track. Hidden under reduced motion (the
                            "Auto-dismisses in Ns" text carries the same information). */}
                        <div aria-hidden="true" className="relative h-[2px] w-full overflow-hidden bg-[var(--container)] motion-reduce:hidden">
                            <div
                                className={[
                                    "h-full origin-left bg-current",
                                    style.colour,
                                    "group-hover:[animation-play-state:paused]",
                                    "animate-[toastProgress_linear_forwards]",
                                ].join(" ")}
                                style={{
                                    animationDuration: `${duration}ms`,
                                }}
                            />
                        </div>
                    </div>
                );
            })}

            <style jsx global>{`
                @keyframes toastProgress {
                    from {
                        transform: scaleX(1);
                    }
                    to {
                        transform: scaleX(0);
                    }
                }
            `}</style>
        </div>
    );
}