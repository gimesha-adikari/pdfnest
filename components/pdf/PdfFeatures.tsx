import Link from "next/link";
import { MarginNote } from "@/components/ui/Card";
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

/**
 * The processing, retention and account notes of a tool page, as margin-note cards (left rule in primary, mono title).
 * Every string comes from lib/processingCopy.ts (getToolFeatureCards) and lib/fileRetentionCopy.ts; nothing is added here.
 */
export default function PdfFeatures({ toolId }: PdfFeaturesProps) {
    const href = (toolId.startsWith("/") ? toolId : `/${toolId}`).toLowerCase();
    const features = getToolFeatureCards(DISCLOSURE_BY_HREF.get(href), {
        href,
        retentionSummary: getRetentionSummaryForHref(href),
    });

    return (
        <div className="mt-14 grid gap-6 md:grid-cols-3">
            {features.map((feature) => (
                <MarginNote key={feature.key} title={feature.title} data-note={feature.key}>
                    <p>{feature.description}</p>

                    {feature.linkHref && (
                        <Link
                            href={feature.linkHref}
                            className="mt-2 inline-block text-[13px] font-semibold text-[var(--primary)] underline underline-offset-2 hover:text-[var(--foreground)]"
                        >
                            {feature.linkLabel ?? "Retention details"}
                        </Link>
                    )}
                </MarginNote>
            ))}
        </div>
    );
}
