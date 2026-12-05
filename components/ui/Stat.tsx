/**
 * Ledger cell (spec §4 "Ledger stats"): Fraunces number (headline-lg, tabular-nums) over a mono-sm muted label.
 * The label is first in the DOM (dt) and shown below the number; the parent supplies the border-y / divide-x ledger rules.
 */
export default function Stat({
                                 title,
                                 value,
                             }: {
    title: string;
    value: number;
}) {
    return (
        <div data-stat={title} className="flex flex-col-reverse border-l border-[var(--outline)] px-4 py-4 first:border-l-0 max-sm:odd:border-l-0 sm:max-lg:nth-[4n+1]:border-l-0">
            <dt className="mt-1 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--muted)]">
                {title}
            </dt>
            <dd className="font-display text-[32px] font-medium leading-[38px] tracking-[-0.5px] tabular-nums text-[var(--foreground)]">{value}</dd>
        </div>
    );
}
