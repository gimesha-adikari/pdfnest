"use client";
import { DIALOG_BACKDROP, DIALOG_SURFACE } from "@/components/ui/surfaces";
import { buttonClassName } from "@/components/ui/Button";

import { useEffect, useState } from "react";
import Link from "next/link";
import { X, ShieldCheck } from "lucide-react";
import { useModalFocus } from "@/hooks/useModalFocus";

type PolicyConsentDialogProps = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onAccept: () => void;
};

export default function PolicyConsentDialog({
                                                open,
                                                onOpenChange,
                                                onAccept,
                                            }: PolicyConsentDialogProps) {
    const [checked, setChecked] = useState(false);
    const dialogRef = useModalFocus(open, () => onOpenChange(false));

    useEffect(() => {
        if (!open) {
            setChecked(false);
        }
    }, [open]);

    if (!open) return null;

    const handleAccept = () => {
        if (!checked) return;
        onAccept();
        onOpenChange(false);
    };

    return (
        <div className={`${DIALOG_BACKDROP} z-[130] flex items-center justify-center p-4`}>
            <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Accept account policies" tabIndex={-1} className={`${DIALOG_SURFACE} relative w-full max-w-lg p-6 sm:p-8`}>
                <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    className="absolute right-4 top-4 rounded-[var(--radius-press)] p-2 text-[var(--muted)] transition-colors hover:bg-[var(--container)] hover:text-[var(--foreground)]"
                    aria-label="Close"
                >
                    <X size={18} />
                </button>

                <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-press)] bg-[var(--container)] text-[var(--foreground)]">
                        <ShieldCheck size={22} />
                    </div>

                    <div className="space-y-2">
                        <h2 className="text-2xl font-display font-medium tracking-tight text-[var(--foreground)]">
                            Before you continue
                        </h2>
                        <p className="text-sm leading-6 text-[var(--muted)]">
                            Please read and accept our legal policies to create your account.
                        </p>
                    </div>
                </div>

                <div className="mt-6 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-4">
                    <label className="flex cursor-pointer items-start gap-3">
                        <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => setChecked(e.target.checked)}
                            className="mt-1 h-4 w-4 rounded border-[var(--outline)] accent-[var(--primary)]"
                        />
                        <span className="text-sm leading-6 text-[var(--muted)]">
                            I agree to the{" "}
                            <Link
                                href="/terms"
                                target="_blank"
                                className="font-semibold text-[var(--foreground)] hover:underline"
                            >
                                Terms of Service
                            </Link>{" "}
                            and{" "}
                            <Link
                                href="/privacy"
                                target="_blank"
                                className="font-semibold text-[var(--foreground)] hover:underline"
                            >
                                Privacy Policy
                            </Link>
                            . I understand that uploaded files are processed automatically and deleted
                            according to the policy.
                        </span>
                    </label>
                </div>

                <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={() => onOpenChange(false)}
                        className={`${buttonClassName("secondary","sm")} justify-center disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)] disabled:text-[var(--muted)] disabled:shadow-none`}
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={handleAccept}
                        disabled={!checked}
                        className="inline-flex items-center justify-center rounded-[var(--radius-press)] bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-[var(--on-primary)] transition-colors disabled:cursor-not-allowed disabled:"
                    >
                        Agree & Continue
                    </button>
                </div>
            </div>
        </div>
    );
}
