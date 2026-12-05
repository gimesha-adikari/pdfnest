import * as React from "react";
import clsx from "clsx";
import { Badge } from "@/components/ui/Badge";

/**
 * Receipt result card (spec §8 "Receipt result card"). Surface, 1px outline, 2px radius, max-w-xl, folded corner.
 *
 * <Receipt code="ORG-01" rows={[{ label: "File", value: "merged.pdf" }, { label: "Size", value: "1.2 MB" }]}
 *          summary={{ label: "Size change", value: "-38%" }}
 *          actions={<><Button>Download</Button><Button variant="secondary">Process another</Button></>} />
 *
 * Only data that exists is rendered: a row whose value is null, undefined, false or an empty string is dropped, and the card
 * never adds a row of its own. The perforation is a 1px dashed outline rule (CSS only). The summary row sits under a double
 * rule (1px ink, 4px gap, 1px outline). Values are mono tabular-nums ink; labels are mono muted; dotted outline leader between.
 * Pairs: foreground / muted / success (stamp) on --surface or --background (all >= 4.5).
 */
export interface ReceiptRow {
    label: string;
    value: React.ReactNode;
}

export interface ReceiptProps extends Omit<React.HTMLAttributes<HTMLElement>, "title"> {
    /** Derived tool code (lib/toolCodes.ts). Omitted when the tool has none. */
    code?: string;
    /** Stamp text; defaults to "Done". */
    stamp?: string;
    rows: ReceiptRow[];
    /** Summary row under the double rule (for example size change). Dropped when its value is empty. */
    summary?: ReceiptRow;
    /** Primary Download button and secondary actions. */
    actions?: React.ReactNode;
    /** Accessible name of the region. */
    heading?: string;
}

function hasValue(value: React.ReactNode): boolean {
    return !(value === null || value === undefined || value === false || value === "");
}

export function visibleReceiptRows(rows: ReceiptRow[]): ReceiptRow[] {
    return rows.filter((row) => hasValue(row.value));
}

function Line({ row, strong }: { row: ReceiptRow; strong?: boolean }) {
    return (
        <div className="flex items-baseline gap-2" data-receipt-row>
            <dt className="shrink-0 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--muted)]">{row.label}</dt>
            <span aria-hidden="true" className="min-w-4 flex-1 translate-y-[-3px] border-b border-dotted border-[var(--outline)]" />
            <dd
                className={clsx(
                    "min-w-0 break-words text-right font-mono text-[13px] font-medium leading-[18px] tracking-[0.4px] tabular-nums text-[var(--foreground)]",
                    strong && "uppercase",
                )}
            >
                {row.value}
            </dd>
        </div>
    );
}

export function Receipt({ code, stamp = "Done", rows, summary, actions, heading = "Receipt", className, ...rest }: ReceiptProps) {
    const visible = visibleReceiptRows(rows);
    const showSummary = summary && hasValue(summary.value);

    return (
        <section
            {...rest}
            aria-label={heading}
            data-receipt
            className={clsx(
                "relative mx-auto w-full max-w-xl rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] text-[var(--foreground)]",
                "[clip-path:polygon(0_0,calc(100%-24px)_0,100%_24px,100%_100%,0_100%)]",
                className,
            )}
        >
            <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" className="pointer-events-none absolute right-0 top-0">
                <path d="M0 0 L24 24 L0 24 Z" fill="var(--outline)" fillOpacity="0.35" />
                <path d="M0.5 0 L23.5 23.5" stroke="var(--outline)" strokeWidth="1" fill="none" />
                <path d="M0.5 0 V23.5 H23.5" stroke="var(--outline)" strokeWidth="1" fill="none" />
            </svg>

            <header className="flex items-center justify-between gap-4 p-6 pr-10">
                <span className="font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--muted)]">
                    {code ? `Receipt · ${code}` : "Receipt"}
                </span>
                <Badge variant="stamp" tone="success" className="shrink-0">{stamp}</Badge>
            </header>

            {visible.length > 0 ? (
                <dl className="space-y-2 border-t border-dashed border-[var(--outline)] px-6 py-5">
                    {visible.map((row) => (
                        <Line key={row.label} row={row} />
                    ))}
                </dl>
            ) : null}

            {showSummary ? (
                <div className="px-6 pb-5">
                    <div className="border-t border-[var(--ink)] pt-1">
                        <dl className="border-t border-[var(--outline)] pt-3">
                            <Line row={summary} strong />
                        </dl>
                    </div>
                </div>
            ) : null}

            {actions ? (
                <div className="flex flex-col gap-3 border-t border-dashed border-[var(--outline)] p-6 sm:flex-row sm:flex-wrap sm:items-center">{actions}</div>
            ) : null}
        </section>
    );
}
