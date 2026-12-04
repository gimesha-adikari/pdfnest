"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Hash, Loader2, FileText } from "lucide-react";
import { getFriendlyErrorMessage } from "@/lib/errorHandler";
import { FileWithPassword } from "@/lib/types";
import { useAuth } from "@/context/AuthContext";
import PdfFileInfo from "@/components/pdf/PdfFileInfo";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";

import { usePreview } from "@/lib/preview/usePreview";
import { ExecutionManager } from "@/lib/execution/ExecutionManager";
import { ProcessingModeSelector } from "@/components/shared/ProcessingModeSelector";
import { ProcessingMode } from "@/lib/execution/types";
import { getInitialProcessingMode } from "@/lib/security/pdfInputPreparation";

import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
const STYLISTIC_FONTS = [
    { id: "Helvetica", name: "Sans-Serif Modern (Helvetica)", cssClass: "font-sans font-semibold" },
    { id: "Times-Roman", name: "Classic Editorial (Times Roman)", cssClass: "font-serif font-medium" },
    { id: "Courier", name: "Monospace Tech (Courier)", cssClass: "font-mono font-normal" }
];

export default function PageNumbersWorkspace() {
    const { requireAuth } = useAuth();
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [fontFamily, setFontFamily] = useState<string>("Helvetica");
    const [fontSize, setFontSize] = useState<number>(12);
    const [position, setPosition] = useState<string>("bc");
    const [processingMode, setProcessingMode] = useState<ProcessingMode>(() => getInitialProcessingMode(file));

    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const preview = usePreview({
        file,
        page: 1,
        scale: 0.4,
        mode: "thumbnail",
        renderer: "client",
    });

    const handleNumberingProcessing = async () => {
        setDownloadData(null);
        requireAuth(async () => {
            if (!file) return;

            setIsProcessing(true);
            setError(null);

            try {
                const response = await ExecutionManager.run({
                    tool: "add_page_numbers",
                    files: [file],
                    params: {
                        fontFamily,
                        fontSize,
                        position,
                    },
                    mode: processingMode,
                    password: (file as FileWithPassword).originalPassword,
                });

                setDownloadData({
                    blob: response.blob,
                    fileName: `numbered_${file.name}`,
                });

                router.push(`/${toolId}/download`);

            } catch (err) {
                console.error(err);
                setError(getFriendlyErrorMessage(err));
            } finally {
                setIsProcessing(false);
            }
        });
    };

    if (!file) return null;

    return (
        <>
            <PdfToolHero
                title="Configure Page Numbers"
                description="Embed automatic sequential pagination elements across your document frames with absolute typeface alignment control."
                icon={<Hash size={32} className="text-[var(--foreground)]" />}
            />

            <div className="mx-auto max-w-5xl px-4 py-8">
                <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6 lg:col-span-7">
                        <h3 className="text-sm font-medium text-[var(--muted)]">Stylistic Typeface Profiles</h3>

                        <div className="mt-4 space-y-3">
                            {STYLISTIC_FONTS.map((font) => (
                                <button
                                    key={font.id}
                                    onClick={() => setFontFamily(font.id)}
                                    className={`flex w-full items-center justify-between rounded-[var(--radius-press)] border p-4 text-left transition-all ${
                                        fontFamily === font.id
                                            ? "border-[var(--info)] bg-[var(--info-subtle)] text-[var(--foreground)]"
                                            : "border-[var(--outline)] bg-[var(--container)]/50 text-[var(--muted)] hover:bg-[var(--container)]"
                                    }`}
                                >
                                    <span className={font.cssClass}>{font.name}</span>
                                    {fontFamily === font.id && <div className="h-2 w-2 rounded-full bg-[var(--primary)]" />}
                                </button>
                            ))}
                        </div>

                        <div className="mt-6 grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-semibold text-[var(--muted)]">Font Scale (Points)</label>
                                <Input type="number" min={6} max={72} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-[var(--muted)]">Vector Coordinates</label>
                                <Select value={position} onChange={(e) => setPosition(e.target.value)}>
                                    <option value="bc">Bottom Center (Standard)</option>
                                    <option value="bl">Bottom Left</option>
                                    <option value="br">Bottom Right</option>
                                    <option value="tc">Top Center</option>
                                    <option value="tl">Top Left</option>
                                    <option value="tr">Top Right</option>
                                </Select>
                            </div>
                        </div>

                        {error && (
                            <div className="mt-4 rounded-[var(--radius-press)] border border-[var(--error)] bg-[var(--error-subtle)]/50 p-3 text-xs text-[var(--foreground)]">{error}</div>
                        )}

                        <div className="w-full mt-6">
                            <PdfActionButton
                                text="Insert Sequence Tracking"
                                loadingText="Compiling Vector Pages on Server..."
                                loading={isProcessing}
                                disabled={!file}
                                onClick={handleNumberingProcessing}
                            />
                        </div>
                    </div>

                    <div className="flex flex-col items-center justify-between rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)]/50 p-6 lg:col-span-5 space-y-6">
                        <div className="w-full">
                            <PdfFileInfo file={file} onClear={() => { setFile(null); router.push(`/${toolId}`); }} />
                        </div>

                        <div className="w-full">
                            <ProcessingModeSelector
                                mode={processingMode}
                                onChange={setProcessingMode}
                                disabled={isProcessing}
                            />
                        </div>

                        <div className="relative my-auto flex h-64 w-full items-center justify-center rounded-[var(--radius-press)] bg-[var(--page-paper)]/50 p-4">
                            {preview.isLoading ? (
                                <div className="flex flex-col items-center gap-2">
                                    <Loader2 className="animate-spin motion-reduce:animate-none text-[var(--foreground)]" size={24} />
                                    <span className="text-xs text-[var(--muted)]">Rasterizing structural layers...</span>
                                </div>
                            ) : preview.src ? (
                                <div className="relative border border-[var(--outline)] bg-[var(--page-paper)]">
                                    <img src={preview.src} alt="Document Preview Frame" className="max-h-56 object-contain" />
                                    <div className={`absolute inset-x-0 p-2 text-[11px] font-semibold text-[var(--foreground)] flex ${position.startsWith('t') ? 'top-0' : 'bottom-0'} ${position.endsWith('l') ? 'justify-start pl-4' : position.endsWith('r') ? 'justify-end pr-4' : 'justify-center'}`}>
                                        <span className="bg-[var(--page-overlay-fill)] px-1 rounded-[var(--radius-press)] border border-[var(--page-overlay)]  text-[var(--page-overlay-ink)]">Page 1</span>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center gap-2 text-[var(--muted)]">
                                    <FileText size={32} strokeWidth={1.5} />
                                    <span className="text-xs">No active preview grid structural context</span>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
