import Link from "next/link";
import { getRetentionSummaryForHref } from "@/lib/fileRetentionCopy";
import { getToolFeatureCards } from "@/lib/processingCopy";
import { NAV_TOOLS_FALLBACK } from "@/lib/toolsData";

const DISCLOSURE_BY_HREF = new Map(
    NAV_TOOLS_FALLBACK.map((tool) => [tool.href.toLowerCase(), tool.processingDisclosure] as const),
);

interface PdfFeaturesProps {
    /** Tool route id, e.g. "merge-pdf" (leading slash optional). */
    toolId: string;
}

export default function PdfFeatures({ toolId }: PdfFeaturesProps) {
    const href = (toolId.startsWith("/") ? toolId : `/${toolId}`).toLowerCase();
    const features = getToolFeatureCards(DISCLOSURE_BY_HREF.get(href), {
        href,
        retentionSummary: getRetentionSummaryForHref(href),
    });

    return (
        <div className="mt-14 grid gap-4 md:grid-cols-3">
            {features.map((feature) => (
                <div
                    key={feature.key}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface-card)] p-5 hover:border-[var(--muted)] transition-colors shadow-sm"
                >
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--foreground)] font-mono">
                        {feature.title}
                    </h3>

                    <p className="mt-2 text-xs text-[var(--muted)] leading-relaxed">
                        {feature.description}
                    </p>

                    {feature.linkHref && (
                        <Link
                            href={feature.linkHref}
                            className="mt-2 inline-block text-xs font-medium text-[var(--primary)] underline-offset-2 hover:underline"
                        >
                            {feature.linkLabel ?? "Retention details"}
                        </Link>
                    )}
                </div>
            ))}
        </div>
    );
}
