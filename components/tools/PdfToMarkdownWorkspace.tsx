"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
    FileText,
    FileCode2,
    ArrowRight,
    Sparkles,
    Check,
    AlertTriangle,
    RotateCcw,
    X,
    Loader2,
    Braces,
    Languages,
    ChevronDown,
} from "lucide-react";

import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import { notify } from "@/lib/notify";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { useAsyncTask } from "@/hooks/useAsyncTask";
import { assertCloudProcessingAuthorized } from "@/lib/security/pdfInputPreparation";
import { getOCRLanguages, OCRLanguage } from "@/lib/ocr";

import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Roller } from "@/components/ui/Roller";
export default function PdfToMarkdownWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    // Reusable OCR Language State (Scoped to English 'eng' default for PDF to Markdown, excluding 'auto')
    const [languages, setLanguages] = useState<OCRLanguage[]>([
        { code: "eng", name: "English" },
    ]);
    const [lang, setLang] = useState("eng");
    const [isLoadingLanguages, setIsLoadingLanguages] = useState(true);
    const [isLanguageOpen, setIsLanguageOpen] = useState(false);
    const [languageSearch, setLanguageSearch] = useState("");

    const languagePickerRef = useRef<HTMLDivElement | null>(null);

    const currentFileRef = useRef<File | null>(file);
    useEffect(() => {
        if (file) {
            currentFileRef.current = file;
        }
    }, [file]);

    // Fetch centralized OCR languages on mount (excluding 'auto' and defaulting to 'eng')
    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                setIsLoadingLanguages(true);
                const data = await getOCRLanguages();

                if (cancelled) return;

                const rawLanguages = data.languages?.length
                    ? data.languages
                    : [{ code: "eng", name: "English" }];

                const filteredLanguages = rawLanguages.filter((item) => item.code !== "auto");

                setLanguages(filteredLanguages);
                setLang((prev) => (prev && prev !== "auto" ? prev : "eng"));
            } catch (err) {
                // Gracefully fallback to default languages if offline or backend error
                if (!cancelled) {
                    setLanguages([
                        { code: "eng", name: "English" },
                    ]);
                    setLang("eng");
                }
            } finally {
                if (!cancelled) setIsLoadingLanguages(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, []);

    // Dismiss language dropdown on click outside
    useEffect(() => {
        const onMouseDown = (event: MouseEvent) => {
            if (!languagePickerRef.current) return;
            if (!languagePickerRef.current.contains(event.target as Node)) {
                setIsLanguageOpen(false);
                setLanguageSearch("");
            }
        };

        document.addEventListener("mousedown", onMouseDown);
        return () => document.removeEventListener("mousedown", onMouseDown);
    }, []);

    const selectedLanguage = useMemo(() => {
        return (
            languages.find((item) => item.code === lang) ?? {
                code: lang,
                name: lang,
            }
        );
    }, [lang, languages]);

    const filteredLanguages = useMemo(() => {
        const q = languageSearch.trim().toLowerCase();
        if (!q) return languages;

        return languages.filter(
            (item) =>
                item.name.toLowerCase().includes(q) ||
                item.code.toLowerCase().includes(q)
        );
    }, [languageSearch, languages]);

    const handleTaskComplete = async (downloadUrl: string) => {
        try {
            const res = await fetch(downloadUrl, { credentials: "include" });
            if (res.ok) {
                const responseBlob = await res.blob();
                const activeFile = currentFileRef.current || file;
                const stem = activeFile?.name ? activeFile.name.replace(/\.pdf$/i, "") : "document";
                const mdDownloadName = `${stem}.md`;

                setDownloadData({
                    blob: responseBlob,
                    fileName: mdDownloadName,
                });

                notify("PDF successfully converted to Markdown!", "success");
                router.push(`/${toolId}/download`);
            } else {
                notify("Failed to download converted Markdown artifact.", "error");
            }
        } catch {
            notify("Error fetching completed Markdown output.", "error");
        }
    };

    const {
        taskId,
        submitTask,
        isSubmitting,
        progress,
        status,
        error,
        cancelTask,
        isCancelling,
        resetTask,
    } = useAsyncTask("pdf-to-markdown", handleTaskComplete);

    const handleConvert = async () => {
        if (!file) return;
        resetTask();

        try {
            assertCloudProcessingAuthorized(file, toolId || "pdf-to-markdown");
            const formData = new FormData();
            formData.append("file", file);
            formData.append("lang", lang);

            const typedFile = file as File & { originalPassword?: string };
            if (typedFile.originalPassword) {
                formData.append("password", typedFile.originalPassword);
                formData.append("file_password", typedFile.originalPassword);
            }

            await submitTask("/api/conversion/pdf-to-markdown-async", formData);
        } catch (error: unknown) {
            notify(error instanceof Error ? error.message : "PDF to Markdown conversion failed.", "error");
        }
    };

    const handleClearOrReset = () => {
        resetTask();
        setFile(null);
        setDownloadData(null);
        router.push(`/${toolId}`);
    };

    if (!file) {
        return (
            <PdfToolHero
                title="Convert PDF to Markdown"
                description="Convert PDF documents into clean, formatted GitHub-Flavored Markdown text."
            />
        );
    }

    const isPolling = isSubmitting || status === "PENDING" || status === "PROCESSING";

    return (
        <div className="w-full max-w-3xl mx-auto px-4 py-8 md:py-12 space-y-8 min-h-[520px] flex flex-col justify-center">
            {/* 1. Selected Document Card Panel */}
            <div className="bg-[var(--surface)] border border-[var(--outline)] rounded-[var(--radius-press)] p-5 md:p-6  relative overflow-hidden transition-all">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--outline)]/60">
                    <div className="flex items-center gap-2">
                        <span className="flex h-2 w-2 rounded-full bg-[var(--success)] motion-safe:animate-pulse" />
                        <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                            Document Ready
                        </span>
                    </div>
                    <span className="text-xs font-medium text-[var(--muted)] bg-[var(--container)] px-2.5 py-1 rounded-[var(--radius-press)] border border-[var(--outline)]/40">
                        PDF Input
                    </span>
                </div>

                <PdfFileInfo file={file} onClear={handleClearOrReset} />
            </div>

            {/* 2. Conversion Visual Transformation Node */}
            {!isPolling && (
                <div className="bg-[var(--surface)] border border-[var(--outline)] rounded-[var(--radius-press)] p-6  relative">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                        {/* Source Format */}
                        <div className="flex items-center gap-4 w-full md:w-auto">
                            <div className="w-12 h-12 rounded-[var(--radius-press)] bg-[var(--error-subtle)] border border-[var(--error)] flex items-center justify-center text-[var(--foreground)] shrink-0">
                                <FileText size={24} />
                            </div>
                            <div>
                                <h4 className="text-sm font-medium text-[var(--foreground)]">
                                    PDF Document
                                </h4>
                                <p className="text-xs text-[var(--muted)] mt-0.5">
                                    Source binary document
                                </p>
                            </div>
                        </div>

                        {/* Arrow Transformation Connector */}
                        <div className="flex items-center justify-center my-1 md:my-0">
                            <div className="flex items-center justify-center w-10 h-10 rounded-[var(--radius-press)] bg-[var(--container)] border border-[var(--primary)] text-[var(--foreground)]">
                                <ArrowRight size={18} className="hidden md:block" />
                                <ArrowRight size={18} className="block md:hidden rotate-90" />
                            </div>
                        </div>

                        {/* Target Format */}
                        <div className="flex items-center gap-4 w-full md:w-auto">
                            <div className="w-12 h-12 rounded-[var(--radius-press)] bg-[var(--container)] border border-[var(--outline)] flex items-center justify-center text-[var(--primary)] shrink-0">
                                <FileCode2 size={24} />
                            </div>
                            <div>
                                <h4 className="text-sm font-medium text-[var(--foreground)]">
                                    Markdown Output
                                </h4>
                                <p className="text-xs text-[var(--muted)] mt-0.5">
                                    GitHub-Flavored (.md)
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* OCR Language Selector (Reusing Centralized System) */}
                    <div className="mt-6 pt-5 border-t border-[var(--outline)]/40">
                        <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--muted)] flex items-center gap-1.5">
                            <Languages size={14} className="text-[var(--primary)]" />
                            OCR Language (for scanned pages)
                        </label>

                        <div ref={languagePickerRef} className="relative" data-testid="pdf-to-markdown-language-selector">
                            <Button variant="secondary" size="sm"
                                type="button"
                                onClick={() => {
                                    setIsLanguageOpen((prev) => !prev);
                                    setLanguageSearch("");
                                }}
                                aria-expanded={isLanguageOpen}
                                aria-haspopup="listbox"
                            >
                                <div className="min-w-0">
                                    <div className="truncate font-semibold">
                                        {selectedLanguage.name}
                                    </div>
                                    <div className="truncate text-[11px] text-[var(--muted)]">
                                        {selectedLanguage.code}
                                    </div>
                                </div>
                                <ChevronDown
                                    size={16}
                                    className={`shrink-0 transition ${isLanguageOpen ? "rotate-180" : ""}`}
                                />
                            </Button>

                            {isLanguageOpen && (
                                <div className="absolute left-0 top-[calc(100%+8px)] z-50 w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] ">
                                    <div className="border-b border-[var(--outline)] p-3">
                                        <div className="relative">
                                            <Input
                                                value={languageSearch}
                                                onChange={(e) => setLanguageSearch(e.target.value)}
                                                placeholder="Search language..."
                                                autoComplete="off"
                                            />
                                        </div>
                                    </div>

                                    <div className="max-h-60 overflow-y-auto p-2">
                                        {isLoadingLanguages ? (
                                            <div className="px-3 py-4 text-sm text-[var(--muted)]">
                                                Loading languages...
                                            </div>
                                        ) : filteredLanguages.length === 0 ? (
                                            <div className="px-3 py-4 text-sm text-[var(--muted)]">
                                                No languages match your search.
                                            </div>
                                        ) : (
                                            filteredLanguages.map((item) => {
                                                const active = item.code === lang;

                                                return (
                                                    <button
                                                        key={item.code}
                                                        type="button"
                                                        onClick={() => {
                                                            setLang(item.code);
                                                            setIsLanguageOpen(false);
                                                            setLanguageSearch("");
                                                        }}
                                                        className={`flex w-full items-center justify-between gap-3 rounded-[var(--radius-press)] px-3 py-2 text-left transition ${
                                                            active
                                                                ? "bg-[var(--container)] text-[var(--foreground)]"
                                                                : "hover:bg-[var(--background)]"
                                                        }`}
                                                    >
                                                        <div className="min-w-0">
                                                            <div className="truncate font-semibold text-sm">
                                                                {item.name}
                                                            </div>
                                                            <div className="truncate text-[11px] text-[var(--muted)]">
                                                                {item.code}
                                                            </div>
                                                        </div>
                                                        {active && <Check size={14} className="text-[var(--primary)] shrink-0" />}
                                                    </button>
                                                );
                                            })
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Primary Action Button */}
                    <div className="mt-6">
                        <PdfActionButton
                            onClick={handleConvert}
                            loading={isSubmitting}
                            disabled={isSubmitting}
                            text="Convert to Markdown"
                            loadingText="Converting to Markdown..."
                        />
                    </div>

                    {/* Subtle Capability Hints */}
                    <div className="mt-6 pt-4 border-t border-[var(--outline)]/40 flex flex-wrap items-center justify-center gap-4 text-xs text-[var(--muted)]">
                        <span className="flex items-center gap-1.5">
                            <Check size={14} className="text-[var(--foreground)]" />
                            GitHub-Flavored Markdown
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Check size={14} className="text-[var(--foreground)]" />
                            Structured layout extraction
                        </span>
                        <span className="flex items-center gap-1.5">
                            <Check size={14} className="text-[var(--foreground)]" />
                            Preserves document hierarchy
                        </span>
                    </div>
                </div>
            )}

            {/* 3. Dedicated Error Card Panel */}
            {error && !isPolling && (
                <div
                    data-testid="pdf-to-markdown-error-banner"
                    className="bg-[var(--error-subtle)] border border-[var(--error)] rounded-[var(--radius-press)] p-5 md:p-6 text-[var(--foreground)] space-y-4 "
                >
                    <div className="flex items-start gap-3">
                        <div className="p-2 rounded-[var(--radius-press)] bg-[var(--error-subtle)] text-[var(--foreground)] shrink-0 mt-0.5">
                            <AlertTriangle size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                            <h4 className="text-sm font-medium text-[var(--foreground)]">
                                Conversion couldn&apos;t be completed
                            </h4>
                            <p className="text-sm text-[var(--foreground)]/90 mt-1 leading-relaxed">
                                {error}
                            </p>
                            <p className="text-xs text-[var(--foreground)]/70 mt-2">
                                Your PDF file remains safely loaded in the workspace.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 pt-2 border-t border-[var(--error)]">
                        <Button variant="primary" size="sm"
                            type="button"
                            onClick={handleConvert}
                        >
                            <RotateCcw size={14} />
                            Try Again
                        </Button>
                        <Button variant="ghost" size="sm"
                            type="button"
                            onClick={handleClearOrReset}
                        >
                            Remove File
                        </Button>
                    </div>
                </div>
            )}

            {/* 4. Dedicated Processing State Panel */}
            {isPolling && (
                <div className="bg-[var(--surface)] border border-[var(--outline)] rounded-[var(--radius-press)] p-6 md:p-8 space-y-6  relative overflow-hidden">
                    <div className="flex flex-col items-center justify-center text-center space-y-3">
                        <div className="relative flex items-center justify-center w-16 h-16 rounded-[var(--radius-press)] bg-[var(--container)] border border-[var(--primary)]">
                            <FileText size={28} className="text-[var(--primary)] motion-safe:animate-pulse" />
                            <div className="absolute -bottom-1 -right-1 p-1 rounded-[var(--radius-press)] bg-[var(--primary)] text-[var(--on-primary)] ">
                                <Braces size={14} />
                            </div>
                        </div>

                        <div>
                            <h3 className="text-base font-medium text-[var(--foreground)]">
                                Converting your document
                            </h3>
                            <p className="text-xs text-[var(--muted)] mt-1">
                                {status === "PENDING"
                                    ? "Preparing document for conversion..."
                                    : "Extracting structure and generating Markdown..."}
                            </p>
                        </div>
                    </div>

                    {/* Progress Bar & Percentage */}
                    <div className="space-y-2 max-w-md mx-auto">
                        <Roller value={Math.min(100, Math.max(0, progress || 0))} label="Processing task" />
                    </div>

                    {/* Secondary Cancel Action */}
                    <div className="flex justify-center pt-2">
                        <Button variant="ghost" size="sm"
                            type="button"
                            onClick={cancelTask}
                            disabled={isCancelling}
                        >
                            {isCancelling ? (
                                <>
                                    <Loader2 size={14} className="animate-spin motion-reduce:animate-none text-[var(--foreground)]" />
                                    Cancelling conversion...
                                </>
                            ) : (
                                <>
                                    <X size={14} />
                                    Cancel conversion
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
