"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { handleClientError } from "@/lib/errorHandler";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { inspectSanitizable, loadForSanitize, type SanitizeInventory, type SanitizeOption } from "@/lib/execution/pdftools/sanitize";

import { Button } from "@/components/ui/Button";
interface OptionRow {
    option: SanitizeOption;
    label: string;
    help: string;
    count: (inventory: SanitizeInventory) => number;
}

const ROWS: OptionRow[] = [
    {
        option: "metadata",
        label: "Document metadata",
        help: "Info dictionary (title, author, dates, producer) and XMP metadata.",
        count: (i) => i.infoFields + i.xmpStreams,
    },
    {
        option: "annotations",
        label: "Annotations and comments",
        help: "Comments, highlights, notes, stamps and other markup. Links and form fields are kept.",
        count: (i) => i.annotations,
    },
    {
        option: "javascript",
        label: "JavaScript and auto-run actions",
        help: "Document scripts, the open action and additional actions on the document, pages, links and form fields.",
        count: (i) => i.javascript,
    },
    {
        option: "attachments",
        label: "Embedded file attachments",
        help: "Files embedded in the PDF, including attachment annotations.",
        count: (i) => i.attachments,
    },
    {
        option: "bookmarks",
        label: "Bookmarks",
        help: "The outline (bookmark) tree.",
        count: (i) => i.bookmarks,
    },
];

export default function SanitizePdfWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [inventory, setInventory] = useState<SanitizeInventory | null>(null);
    const [selected, setSelected] = useState<Set<SanitizeOption>>(new Set());
    const [readError, setReadError] = useState<string | null>(null);
    const [isReading, setIsReading] = useState(false);
    const [isProcessing, setIsProcessing] = useState(false);
    const [result, setResult] = useState<{ after: SanitizeInventory; blob: Blob; fileName: string } | null>(null);

    useEffect(() => {
        if (!file) return;
        let cancelled = false;
        (async () => {
            setIsReading(true);
            setInventory(null);
            setResult(null);
            setReadError(null);
            try {
                const doc = await loadForSanitize(await file.arrayBuffer());
                if (cancelled) return;
                const found = inspectSanitizable(doc);
                setInventory(found);
                setSelected(new Set(ROWS.filter((row) => row.count(found) > 0).map((row) => row.option)));
            } catch (error) {
                console.error(error);
                if (!cancelled) setReadError("This PDF could not be read in your browser. If it is password-protected, unlock it first.");
            } finally {
                if (!cancelled) setIsReading(false);
            }
        })();
        return () => { cancelled = true; };
    }, [file]);

    const toggle = (option: SanitizeOption, on: boolean) => {
        setResult(null);
        setSelected((prev) => {
            const next = new Set(prev);
            if (on) next.add(option);
            else next.delete(option);
            return next;
        });
    };

    const handleSanitize = () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file) return;
            try {
                setIsProcessing(true);
                const out = await ExecutionManager.run({
                    tool: "sanitize_pdf",
                    files: [file],
                    params: { options: Array.from(selected) },
                    mode: "device",
                });
                const after = inspectSanitizable(await loadForSanitize(await out.blob.arrayBuffer()));
                setResult({ after, blob: out.blob, fileName: out.fileName });
            } catch (err) {
                console.error(err);
                handleClientError(err);
            } finally {
                setIsProcessing(false);
            }
        });
    };

    const goDownload = () => {
        if (!result) return;
        setDownloadData({ blob: result.blob, fileName: result.fileName });
        router.push(`/${toolId}/download`);
    };

    if (!file) return null;

    return (
        <>
            <PdfToolHero
                title="Sanitize PDF"
                description="Choose which metadata, comments, scripts, attachments and bookmarks to strip from the PDF file. This page shows what the file contains and what was removed."
            />

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8 ">
                <div className="space-y-6">
                    <PdfFileInfo file={file} onClear={() => { setFile(null); router.push(`/${toolId}`); }} />

                    <section aria-labelledby="sanitize-found" className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-5">
                        <h3 id="sanitize-found" className="mb-3 font-display text-[22px] leading-7 tracking-[-0.25px] font-medium">What to remove</h3>
                        {isReading && (
                            <p className="flex items-center gap-2 text-sm text-[var(--muted)]">
                                <Loader2 size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> Inspecting the file…
                            </p>
                        )}
                        {readError && <p role="alert" className="text-sm text-[var(--foreground)]">{readError}</p>}
                        {inventory && (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm" data-testid="sanitize-table">
                                    <thead>
                                        <tr className="border-b border-[var(--outline)]">
                                            <th scope="col" className="py-2 pr-3">Remove</th>
                                            <th scope="col" className="py-2 pr-3 text-right">Found</th>
                                            <th scope="col" className="py-2 text-right">After</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {ROWS.map((row) => {
                                            const found = row.count(inventory);
                                            const id = `sanitize-${row.option}`;
                                            return (
                                                <tr key={row.option} className="border-b border-[var(--outline)]/50 align-top">
                                                    <td className="py-3 pr-3">
                                                        <label htmlFor={id} className="flex items-start gap-2">
                                                            <input
                                                                id={id}
                                                                type="checkbox" className="mt-1 accent-[var(--primary)]"
                                                                checked={selected.has(row.option)}
                                                                onChange={(e) => toggle(row.option, e.target.checked)}
                                                            />
                                                            <span>
                                                                <span className="font-medium">{row.label}</span>
                                                                <span className="block text-xs text-[var(--muted)]">{row.help}</span>
                                                            </span>
                                                        </label>
                                                    </td>
                                                    <td className="py-3 pr-3 text-right tabular-nums" data-testid={`found-${row.option}`}>{found}</td>
                                                    <td className="py-3 text-right tabular-nums" data-testid={`after-${row.option}`}>
                                                        {result ? row.count(result.after) : "–"}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                        {inventory && inventory.linksAndWidgets > 0 && (
                            <p className="mt-3 text-xs text-[var(--muted)]">
                                {inventory.linksAndWidgets} link or form-field annotation{inventory.linksAndWidgets === 1 ? "" : "s"} stay in the file.
                            </p>
                        )}
                    </section>

                    <div className="rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] p-4 text-xs text-[var(--muted)]">
                        <p className="font-semibold">What this does not do</p>
                        <ul className="mt-1 list-disc pl-5">
                            <li>It does not remove visible content, hidden text or layers. It is not redaction; to permanently remove visible text use <Link className="underline" href="/redact-pdf">Secure Redaction</Link>.</li>
                            <li>It edits the file structure listed above. Metadata inside images or fonts, XFA form scripts and unusual structures may remain; check the After column.</li>
                            <li>The page content is not modified, so the pages look and read the same. This is not a security or anonymization guarantee.</li>
                            <li>Your original file is not changed. The result is written without compression of its structure, so it can be somewhat larger.</li>
                        </ul>
                    </div>

                    <PdfActionButton
                        text="Sanitize PDF"
                        loadingText="Sanitizing in your browser..."
                        loading={isProcessing}
                        disabled={!inventory || selected.size === 0}
                        onClick={handleSanitize}
                    />

                    {result && (
                        <div role="status" className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-4 text-sm">
                            <p data-testid="sanitize-done">Done. The After column shows what is still in the new file.</p>
                            <Button variant="secondary" size="sm" type="button" onClick={goDownload}>
                                Continue to download
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}
