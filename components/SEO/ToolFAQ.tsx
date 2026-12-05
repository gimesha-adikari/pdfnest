"use client";
import { useState, useMemo } from "react";
import { ChevronDown } from "lucide-react";
import { useTools } from "@/context/ToolContext";

interface FAQItem {
    question: string;
    answer: string;
}

export default function ToolFAQ({
    toolHref
}: {
    toolHref: string;
}) {
    const { getToolByHref } = useTools();
    const [open, setOpen] = useState<number | null>(null);

    const tool = getToolByHref(toolHref);

    const faqList: FAQItem[] = useMemo(() => {
        if (tool?.faq && Array.isArray(tool.faq) && tool.faq.length > 0) {
            return tool.faq;
        }
        const rawJsonString = (tool as any)?.FaqJson || (tool as any)?.faqJson;
        if (rawJsonString && typeof rawJsonString === "string" && rawJsonString.trim() !== "[]") {
            try {
                const parsed = JSON.parse(rawJsonString);
                if (Array.isArray(parsed) && parsed.length > 0) {
                    return parsed.map((item: any) => ({
                        question: item.question || item.Question || item.q || "",
                        answer: item.answer || item.Answer || item.a || ""
                    })).filter(item => item.question && item.answer);
                }
            } catch (err) {
                console.warn(`Ignoring malformed FaqJson for tool "${toolHref}":`, err);
            }
        }
        return [];
    }, [tool, toolHref]);

    if (!faqList || faqList.length === 0) return null;

    return (
        <section className="mx-auto mt-16 mb-20 max-w-4xl px-4">
            <h2 className="mb-8 border-b border-[var(--outline)] pb-4 font-display text-[28px] font-medium leading-9 tracking-[-0.25px] text-[var(--foreground)]">
                Frequently Asked Questions
            </h2>
            <div className="divide-y divide-[var(--outline)] rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)]">
                {faqList.map((item, index) => (
                    <div key={index}>
                        <button
                            onClick={() => setOpen(open === index ? null : index)}
                            className="flex w-full items-center justify-between gap-4 p-5 text-left text-[15px] font-semibold leading-[22px] text-[var(--foreground)] transition-colors duration-[var(--duration-stamp)] hover:bg-[var(--container)]"
                        >
                            <span>{item.question}</span>
                            <ChevronDown
                                aria-hidden
                                className={`shrink-0 text-[var(--muted)] transition-transform duration-200 ${
                                    open === index ? "rotate-180" : ""
                                }`}
                            />
                        </button>
                        {open === index && (
                            <div className="border-t border-[var(--outline)] bg-[var(--background)] px-5 pb-5 pt-4 text-[14px] leading-[21px] text-[var(--muted)]">
                                {item.answer}
                            </div>
                        )}
                    </div>
                ))}
            </div>
        </section>
    );
}
