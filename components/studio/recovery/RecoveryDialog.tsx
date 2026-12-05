"use client";
import { DIALOG_BACKDROP, DIALOG_SURFACE } from "@/components/ui/surfaces";

interface RecoveryDialogProps {
    open: boolean;
    onResume: () => void;
    onDiscard: () => void;
    message?: string | null;
}

export default function RecoveryDialog({
                                           open,
                                           onResume,
                                           onDiscard,
                                           message,
                                       }: RecoveryDialogProps) {
    if (!open) return null;

    return (
        <>
            <div className={`${DIALOG_BACKDROP} z-[200]`} />

            <div className="fixed inset-0 z-[201] flex items-center justify-center">
                <div className={`${DIALOG_SURFACE} w-full max-w-md p-8`}>

                    <h2 className="text-xl font-bold">
                        Resume previous session?
                    </h2>

                    <p className="mt-3 text-sm text-[color:var(--muted)]">
                        We found a temporary Studio recovery created less than one hour ago.
                    </p>

                    {message && (
                        <p role="status" className="mt-3 text-sm text-[var(--foreground)] ">
                            {message}
                        </p>
                    )}

                    <div className="mt-8 flex justify-end gap-3">

                        <button
                            onClick={onDiscard}
                            className="rounded-[var(--radius-press)] border px-5 py-2"
                        >
                            Discard
                        </button>

                        <button
                            onClick={onResume}
                            className="rounded-[var(--radius-press)] bg-[var(--primary-container)] px-5 py-2 font-semibold text-[var(--accent-foreground)]"
                        >
                            Resume
                        </button>

                    </div>

                </div>
            </div>
        </>
    );
}
