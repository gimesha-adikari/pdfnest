import * as React from "react";

/**
 * Minimal Press Room page for a whole-page state (404, error, loading). The masthead and footer come from the site layout;
 * this is only the centered column: mono code, serif message, one muted sentence, then the actions.
 * Pairs: foreground / muted on --background (checked in tests/unit/pressRoomPagesContrast.test.ts).
 */
export function StatePage({
    code,
    title,
    description,
    children,
}: {
    code?: string;
    title: React.ReactNode;
    description?: React.ReactNode;
    children?: React.ReactNode;
}) {
    return (
        <main className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-start justify-center px-6 py-16 text-[var(--foreground)]">
            {code ? (
                <p className="mb-3 font-mono text-[12px] font-medium uppercase leading-4 tracking-[0.8px] tabular-nums text-[var(--muted)]">{code}</p>
            ) : null}
            <h1 className="font-display text-[40px] font-medium leading-[48px] tracking-[-0.5px]">{title}</h1>
            {description ? <p className="mt-3 text-[15px] leading-[24px] text-[var(--muted)]">{description}</p> : null}
            {children ? <div className="mt-8 flex w-full flex-wrap items-center gap-3 border-t border-[var(--outline)] pt-6">{children}</div> : null}
        </main>
    );
}
