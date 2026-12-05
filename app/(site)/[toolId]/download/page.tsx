"use client";

import { useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, ArrowRight, Sparkles } from "lucide-react";

import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import { useWorkflow } from "@/context/WorkflowContext";
import { useTools } from "@/context/ToolContext";
import PdfToolLayout from "@/components/pdf/PdfToolLayout";
import { getSuggestedNextTools } from "@/lib/toolSuggestions";
import RepositoryAnalyzerDownload from "@/components/tools/RepositoryAnalyzerDownload";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Receipt } from "@/components/ui/Receipt";
import { getToolCode } from "@/lib/toolCodes";
import { buildReceiptRows } from "@/lib/receiptData";

export default function SharedDownloadPage() {
    const router = useRouter();
    const { toolId, toolConfig, file, downloadData: storedDownload, conversionGeneration, setFile, setDownloadData } = useSharedTool();
    // Markdown and Code results must carry the current input and execution identity.
    // Other tool download contracts are deliberately unchanged.
    const source = storedDownload?.source;
    const downloadData = (toolId !== "markdown-to-pdf" && toolId !== "code-to-pdf") || Boolean(
        source && file && conversionGeneration &&
        source.file === file && source.generation === conversionGeneration
    ) ? storedDownload : null;
    const { setPendingTransfer, clearTransfer } = useWorkflow();
    const { tools } = useTools();

    const leavingForNextToolRef = useRef(false);
    const suggestedTools = useMemo(
        () => getSuggestedNextTools(`/${toolId}`, 3, tools),
        [toolId, tools]
    );


    useEffect(() => {
        if (leavingForNextToolRef.current) return;
        if (toolId === "repository-analyzer") return;

        if (!downloadData) {
            router.replace(`/${toolId}`);
        }
    }, [downloadData, router, toolId]);

    if (toolId === "repository-analyzer") {
        return <RepositoryAnalyzerDownload />;
    }

    if (!downloadData) return null;

    const triggerDownload = () => {
        const downloadUrl = window.URL.createObjectURL(downloadData.blob);
        const link = document.createElement("a");
        link.href = downloadUrl;
        link.download = downloadData.fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(downloadUrl);
    };

    const startOver = () => {
        leavingForNextToolRef.current = false;
        clearTransfer();
        setFile(null);
        setDownloadData(null);
        router.push(`/${toolId}`);
    };

    const continueWithTool = (nextHref: string) => {
        leavingForNextToolRef.current = true;

        setPendingTransfer({
            blob: downloadData.blob,
            fileName: downloadData.fileName,
            mimeType: downloadData.blob.type || "application/pdf",
            sourceToolHref: `/${toolId}`,
            targetToolHref: nextHref,
            provenance: downloadData.provenance,
        });

        setFile(null);
        setDownloadData(null);

        router.push(nextHref);
    };

    // Only real result fields reach the receipt: file name, result size and, for single-input tools, the source size.
    const receipt = buildReceiptRows({
        fileName: downloadData.fileName,
        resultBytes: downloadData.blob.size,
        sourceBytes: !toolConfig.multiple && file ? file.size : undefined,
    });

    return (
        <PdfToolLayout>
            <div className="mx-auto max-w-4xl py-8">
                <div className="mb-8 text-center">
                    <h2 className="font-display text-[32px] font-medium leading-[38px] tracking-[-0.5px] text-[var(--foreground)]">
                        Task completed successfully!
                    </h2>

                    <p className="mt-2 text-[15px] leading-[22px] text-[var(--muted)]">
                        Your document is ready. Download it now or send it straight into the next tool.
                    </p>
                </div>

                <Receipt
                    code={getToolCode(`/${toolId}`)}
                    rows={receipt.rows}
                    summary={receipt.summary}
                    actions={
                        <>
                            <Button
                                size="lg"
                                onClick={triggerDownload}
                                iconLeft={<Download size={18} aria-hidden="true" />}
                            >
                                Download File
                            </Button>

                            <Button
                                variant="secondary"
                                size="lg"
                                onClick={startOver}
                                iconLeft={<ArrowLeft size={18} aria-hidden="true" />}
                            >
                                Process Another
                            </Button>
                        </>
                    }
                />

                {suggestedTools.length > 0 && (
                    <section className="mt-14 border border-[var(--outline)] bg-[var(--surface)] p-6">
                        <div className="flex items-center gap-2">
                            <Sparkles size={18} aria-hidden="true" className="text-[var(--primary)]" />
                            <h3 className="font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)]">
                                Continue with the next step
                            </h3>
                        </div>

                        <p className="mt-2 text-[13px] leading-[19px] text-[var(--muted)]">
                            Open one of these tools and your current file will load automatically.
                        </p>

                        <div className="mt-6 grid gap-4 md:grid-cols-3">
                            {suggestedTools.map((tool) => (
                                <Card key={tool.href} className="flex flex-col bg-[var(--background)] p-5">
                                    <h4 className="text-[15px] font-semibold leading-[22px] text-[var(--foreground)]">
                                        {tool.title}
                                    </h4>
                                    <p className="mt-2 flex-1 text-[13px] leading-[19px] text-[var(--muted)]">
                                        {tool.description}
                                    </p>

                                    <Button
                                        size="sm"
                                        className="mt-4 self-start"
                                        onClick={() => continueWithTool(tool.href)}
                                        iconRight={<ArrowRight size={16} aria-hidden="true" />}
                                    >
                                        Open tool
                                    </Button>
                                </Card>
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </PdfToolLayout>
    );
}
