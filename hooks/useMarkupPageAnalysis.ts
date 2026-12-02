"use client";

import { useEffect, useMemo, useState } from "react";
import { analyzePageTextLayer, type MarkupPageAnalysis, type PdfPageTextSource } from "@/lib/markup/pageAnalysis";

interface PageAnalysisState {
    source: PdfPageTextSource | null;
    pages: Record<number, MarkupPageAnalysis>;
    error: string | null;
}

/**
 * Analyses the current page's text layer locally (no network) and caches the
 * result per page. Shared by the v1 Highlight, Underline and Strikeout tools.
 */
export function useMarkupPageAnalysis(pdfDocument: PdfPageTextSource | null, currentPage: number) {
    const [state, setState] = useState<PageAnalysisState>({ source: null, pages: {}, error: null });

    // Results belong to one document; ignore anything cached for a previous one.
    const pageAnalysisMap = useMemo(
        () => (state.source === pdfDocument ? state.pages : {}),
        [state, pdfDocument],
    );
    const analysisError = state.source === pdfDocument ? state.error : null;
    const analysisLoaded = Boolean(pdfDocument) && currentPage in pageAnalysisMap;
    const isAnalyzing = Boolean(pdfDocument) && !analysisLoaded && analysisError === null;

    useEffect(() => {
        if (!pdfDocument || currentPage < 1) return;
        let cancelled = false;
        analyzePageTextLayer(pdfDocument, currentPage)
            .then((analysis) => {
                if (cancelled) return;
                setState((prev) => ({
                    source: pdfDocument,
                    pages: { ...(prev.source === pdfDocument ? prev.pages : {}), [currentPage]: analysis },
                    error: null,
                }));
            })
            .catch((err: unknown) => {
                if (cancelled) return;
                setState((prev) => ({
                    source: pdfDocument,
                    pages: prev.source === pdfDocument ? prev.pages : {},
                    error: err instanceof Error ? err.message : "Could not read this page's text layer.",
                }));
            });
        return () => {
            cancelled = true;
        };
    }, [pdfDocument, currentPage]);

    return { pageAnalysisMap, analysisLoaded, isAnalyzing, analysisError };
}
