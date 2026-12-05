import * as React from "react";
import Link from "next/link";
import clsx from "clsx";
import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Roller } from "@/components/ui/Roller";

/**
 * Press Room "form on paper" pieces shared by the auth pages (login, register, forgot / reset password, verify email).
 * Presentational only: no auth logic lives here. Pairs: foreground / muted / primary on --surface and --background (checked in
 * tests/unit/pressRoomPagesContrast.test.ts). Vermilion (--primary) appears as the error rule colour and the text-link colour only;
 * an error always carries an icon and text.
 */

/** Centered column on the page background. */
export function AuthPage({ children, className }: { children: React.ReactNode; className?: string }) {
    return (
        <div className={clsx("flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 py-10 text-[var(--foreground)] sm:px-6", className)}>
            {children}
        </div>
    );
}

/** The paper card: surface, 1px outline, 2px radius, serif title, mono eyebrow, rule under the head. */
export function AuthCard({
    eyebrow,
    title,
    description,
    children,
    className,
    center,
    titleAs: Title = "h1",
}: {
    eyebrow?: string;
    title: React.ReactNode;
    description?: React.ReactNode;
    children?: React.ReactNode;
    className?: string;
    center?: boolean;
    titleAs?: "h1" | "h2";
}) {
    return (
        <Card className={clsx("w-full max-w-md p-6 sm:p-8", className)}>
            <header className={clsx("mb-6 border-b border-[var(--outline)] pb-5", center && "text-center")}>
                {eyebrow ? (
                    <p className="mb-2 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--muted)]">{eyebrow}</p>
                ) : null}
                <Title className="font-display text-[28px] font-medium leading-9 tracking-[-0.25px] text-[var(--foreground)]">{title}</Title>
                {description ? <p className="mt-2 text-[14px] leading-[21px] text-[var(--muted)]">{description}</p> : null}
            </header>
            {children}
        </Card>
    );
}

/** Success or error message: margin-note with a status rule, icon + text always. Text stays ink. */
export function AuthNotice({ tone, children, className }: { tone: "success" | "error"; children: React.ReactNode; className?: string }) {
    const error = tone === "error";
    const Icon = error ? AlertCircle : CheckCircle2;
    return (
        <div
            className={clsx(
                "mb-4 flex items-start gap-2.5 rounded-[var(--radius-press)] border border-l-2 border-[var(--outline)] bg-[var(--surface)] p-3 text-[14px] leading-[21px] text-[var(--foreground)]",
                error ? "border-l-[var(--primary)]" : "border-l-[var(--success)]",
                className,
            )}
        >
            <Icon size={16} aria-hidden className={clsx("mt-[3px] shrink-0", error ? "text-[var(--primary)]" : "text-[var(--success)]")} />
            <div className="min-w-0 break-words">{children}</div>
        </div>
    );
}

/** Back link: muted, ink on hover, underlined on focus and hover. */
export function AuthBackLink({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) {
    return (
        <Link
            href={href}
            className={clsx(
                "inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--muted)] transition-colors duration-[var(--duration-stamp)] hover:text-[var(--foreground)] hover:underline underline-offset-2",
                className,
            )}
        >
            <ArrowLeft size={16} aria-hidden /> {children}
        </Link>
    );
}

/** Rule with a mono label ("Or continue with"). */
export function AuthDivider({ children }: { children: React.ReactNode }) {
    return (
        <div className="relative my-6 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[var(--outline)]" />
            </div>
            <span className="relative bg-[var(--surface)] px-3 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--muted)]">{children}</span>
        </div>
    );
}

/** Text link inside a card: primary, underlined (spec §8 links; primary on surface >= 4.5). */
export const AUTH_LINK =
    "font-semibold text-[var(--primary)] underline decoration-1 underline-offset-2 transition-colors hover:text-[var(--foreground)]";

/** Quiet text-style button (resend). */
export const AUTH_TEXT_BUTTON =
    "text-[14px] font-semibold text-[var(--primary)] underline decoration-1 underline-offset-2 transition-colors hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:text-[var(--muted)] disabled:no-underline";

/** Page-level loading placeholder (auth redirect or Suspense fallback): the indeterminate roller. */
export function AuthLoading() {
    return (
        <AuthPage>
            <div className="w-full max-w-xs">
                <Roller label="Loading" />
            </div>
        </AuthPage>
    );
}
