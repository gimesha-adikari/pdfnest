"use client";

import React, { useEffect, useMemo, useState } from "react";
import { FileText, Clock, RotateCcw, RotateCw, Trash2, Info, Loader2, ArrowUp, ArrowDown, Copy, Crop, Type, Plus, PenTool, PanelRight, ChevronLeft, ChevronRight, LayoutGrid, AlertTriangle } from "lucide-react";
import SignaturePad from "@/components/pdf/SignaturePad";
import { StudioV2MarkupPanel } from "./StudioV2MarkupPanel";
import { StudioV2ColorPicker, normalizeStudioV2Hex } from "./StudioV2ColorPicker";
import { studioMetadataDefaults } from "./metadata";
import { DocumentInfo, HistoryItem, InspectorTab, StudioV2OverlayDraft, ToolCategory } from "./types";
import { studioV2CategoryHasSection } from "./studioV2ToolTaxonomy";
import { StudioJobDTO, StudioMarkupAction, StudioMarkupAnalysis, StudioMarkupBox, StudioMarkupMode, StudioMetadataParameters, StudioSignatureOverlayParameters, StudioTextOverlayParameters, StudioUpdateSignatureOverlayParameters, StudioUpdateTextOverlayParameters, VDMPageDescriptorDTO } from "@/lib/studio-v2/api";

interface StudioV2InspectorProps {
  /** Presentation wrapper only. The inspector always receives the same Studio state. */
  presentation?: "desktop" | "drawer" | "sheet";
  onRequestClose?: () => void;
  document: DocumentInfo;
  activeTab: InspectorTab;
  history: HistoryItem[];
  onSelectTab: (tab: InspectorTab) => void;
  onCheckoutVersion?: (versionId: string) => void;
  metadata?: Record<string, string> | null;
  onUpdateMetadata?: (metadata: StudioMetadataParameters) => void | Promise<void>;
  selectedPage?: VDMPageDescriptorDTO | null;
  onSelectPage?: (pageId: string) => void;
  onOpenPageNavigator?: () => void;
  onRotateClockwise?: () => void;
  onRotateCounterClockwise?: () => void;
  onDeletePage?: () => void;
  onMovePageEarlier?: () => void;
  onMovePageLater?: () => void;
  onDuplicatePage?: () => void;
  onAddNewPage?: () => void;
  onCropPage?: (cropBox: number[], pageIds?: string[]) => void | Promise<void>;
  pages?: VDMPageDescriptorDTO[];
  cropDraft?: number[] | null;
  onCropDraftChange?: (cropBox: number[]) => void;
  cropTargetMode?: "current" | "all" | "custom";
  cropCustomPages?: string;
  onCropTargetModeChange?: (mode: "current" | "all" | "custom") => void;
  onCropCustomPagesChange?: (value: string) => void;
  selectedOverlayId?: string | null;
  onSelectOverlay?: (overlayId: string | null) => void;
  onAddText?: (parameters: StudioTextOverlayParameters) => void | Promise<void>;
  onUpdateText?: (parameters: StudioUpdateTextOverlayParameters) => void | Promise<void>;
  onRemoveText?: (target: { page_id: string; overlay_id: string }) => void | Promise<void>;
  onAddSignature?: (blob: Blob, parameters: StudioSignatureOverlayParameters) => void | Promise<void>;
  onUpdateSignature?: (parameters: StudioUpdateSignatureOverlayParameters) => void | Promise<void>;
  onRemoveSignature?: (target: { page_id: string; overlay_id: string }) => void | Promise<void>;
  overlayDraft?: StudioV2OverlayDraft | null;
  onOverlayDraftChange?: (draft: StudioV2OverlayDraft) => void;
  canMovePageEarlier?: boolean;
  canMovePageLater?: boolean;
  isCommandLoading?: boolean;
  activeTool?: ToolCategory;
  markupAction?: StudioMarkupAction;
  markupMode?: StudioMarkupMode;
  markupAnalysis?: StudioMarkupAnalysis | null;
  markupAnalysisLoading?: boolean;
  markupAnalysisError?: string | null;
  markupColor?: string;
  markupBoxes?: StudioMarkupBox[];
  markupJob?: StudioJobDTO | null;
  markupError?: string | null;
  onMarkupActionChange?: (action: StudioMarkupAction) => void;
  onMarkupModeChange?: (mode: StudioMarkupMode) => void;
  onMarkupColorChange?: (color: string) => void;
  onRemoveMarkupBox?: (boxId: string) => void;
  onClearMarkup?: () => void;
  onApplyMarkup?: () => void;
  onCancelMarkup?: () => void;
  onCancelMarkupJob?: () => void;
  markupCanUndo?: boolean;
  markupCanRedo?: boolean;
  onMarkupUndo?: () => void;
  onMarkupRedo?: () => void;
}

function StudioV2OrganizePanel({
  pages,
  selectedPage,
  selectedPageIndex,
  onSelectPage,
  onMovePageEarlier,
  onMovePageLater,
  onRotateClockwise,
  onDuplicatePage,
  onDeletePage,
  onAddNewPage,
  isCommandLoading,
}: {
  pages: VDMPageDescriptorDTO[];
  selectedPage?: VDMPageDescriptorDTO | null;
  selectedPageIndex: number;
  onSelectPage?: (pageId: string) => void;
  onMovePageEarlier?: () => void;
  onMovePageLater?: () => void;
  onRotateClockwise?: () => void;
  onDuplicatePage?: () => void;
  onDeletePage?: () => void;
  onAddNewPage?: () => void;
  isCommandLoading: boolean;
}) {
  return (
    <div className="studio-v2-organize-panel" data-testid="studio-inspector-section-organize">
      <section className="studio-v2-organize-section">
        <div className="studio-v2-organize-section-heading"><span><strong>Arrange pages</strong><small>Organize changes page order. Pages is for navigation.</small></span><em>{pages.length} pages</em></div>
        <div className="studio-v2-organize-selection"><strong>{selectedPage ? "1 selected" : "0 selected"}</strong><span>Click a page to focus its real canvas context.</span></div>
      </section>
      <section className="studio-v2-organize-section">
        <div className="studio-v2-organize-section-heading"><span><strong>Page arrangement</strong><small>Current VDM order · real PageIDs</small></span></div>
        <div className="studio-v2-organize-grid" role="listbox" aria-label="Arrange document pages">
          {pages.map((page, index) => {
            const selected = page.page_id === selectedPage?.page_id;
            return <button type="button" key={page.page_id} role="option" aria-selected={selected} className={`studio-v2-organize-page ${selected ? "selected" : ""}`} onClick={() => onSelectPage?.(page.page_id)}>
              <span className="studio-v2-organize-paper">{String(index + 1).padStart(2, "0")}</span>
              <strong>Page {index + 1}</strong>
              <small>{page.rotation ? `${page.rotation}° · ` : ""}{page.overlays.length} objects</small>
            </button>;
          })}
        </div>
      </section>
      <section className="studio-v2-organize-section">
        <div className="studio-v2-organize-section-heading"><span><strong>Selection actions</strong><small>Actions are applied to the selected real page.</small></span></div>
        <div className="studio-v2-organize-actions">
          <button type="button" onClick={onMovePageEarlier} disabled={isCommandLoading || selectedPageIndex <= 0}><ArrowUp size={14}/>Earlier</button>
          <button type="button" onClick={onMovePageLater} disabled={isCommandLoading || selectedPageIndex < 0 || selectedPageIndex >= pages.length - 1}><ArrowDown size={14}/>Later</button>
          <button type="button" onClick={onRotateClockwise} disabled={isCommandLoading || !selectedPage}><RotateCw size={14}/>Rotate</button>
          <button type="button" onClick={onDuplicatePage} disabled={isCommandLoading || !selectedPage}><Copy size={14}/>Duplicate</button>
        </div>
        <button type="button" className="studio-v2-organize-danger" onClick={onDeletePage} disabled={isCommandLoading || !selectedPage}><Trash2 size={14}/>Delete selected page</button>
        <button type="button" className="studio-v2-organize-add" onClick={onAddNewPage} disabled={isCommandLoading || !onAddNewPage}><Plus size={14}/>Add blank page</button>
      </section>
    </div>
  );
}

function StudioV2PagesPanel({
  document,
  pages,
  selectedPage,
  selectedPageIndex,
  onSelectPage,
  onOpenPageNavigator,
  onAddNewPage,
  onRotateClockwise,
  onRotateCounterClockwise,
  onDeletePage,
  isCommandLoading,
}: {
  document: DocumentInfo;
  pages: VDMPageDescriptorDTO[];
  selectedPage?: VDMPageDescriptorDTO | null;
  selectedPageIndex: number;
  onSelectPage?: (pageId: string) => void;
  onOpenPageNavigator?: () => void;
  onAddNewPage?: () => void;
  onRotateClockwise?: () => void;
  onRotateCounterClockwise?: () => void;
  onDeletePage?: () => void;
  isCommandLoading: boolean;
}) {
  const orientation = selectedPage?.dimensions
    ? selectedPage.dimensions.width > selectedPage.dimensions.height ? "Landscape" : "Portrait"
    : "—";
  return <div className="studio-v2-pages-properties">
    <div data-testid="studio-inspector-section-document" className="studio-v2-pages-section">
      <div className="studio-v2-pages-section-heading"><span><FileText size={14} />Document overview</span></div>
      <div className="studio-v2-pages-overview-card"><div><span>PAGES</span><strong>{document.pageCount}</strong></div><div><span>SIZE</span><strong>{document.fileSize}</strong></div><div><span>VERSION</span><strong>{document.version}</strong></div><p>{document.name} · {document.saved ? "Saved" : "Unsaved"}</p></div>
    </div>
    <div data-testid="studio-inspector-section-pages-selection" className="studio-v2-pages-section">
      <div className="studio-v2-pages-section-heading"><span><RotateCw size={14} />Selected Page</span><em>{selectedPage ? `Page ${selectedPageIndex + 1} of ${pages.length}` : "None"}</em></div>
      {!selectedPage ? <p className="studio-v2-pages-empty">Select a page in the canvas to inspect its real context.</p> : <div className="studio-v2-pages-selected-card"><strong>Page {selectedPageIndex + 1}</strong><span>Page identity · {orientation}{selectedPage.rotation ? ` · ${selectedPage.rotation}°` : ""}</span><span>{selectedPage.overlays.length} real overlay{selectedPage.overlays.length === 1 ? "" : "s"}</span><div className="studio-v2-pages-action-row"><button type="button" onClick={onRotateCounterClockwise} disabled={isCommandLoading}><RotateCcw size={14}/>Left</button><button type="button" onClick={onRotateClockwise} disabled={isCommandLoading}><RotateCw size={14}/>Right</button></div><div className="studio-v2-pages-action-row"><button type="button" onClick={() => selectedPageIndex > 0 && onSelectPage?.(pages[selectedPageIndex - 1].page_id)} disabled={isCommandLoading || selectedPageIndex <= 0}><ChevronLeft size={14}/>Previous</button><button type="button" onClick={() => selectedPageIndex >= 0 && selectedPageIndex < pages.length - 1 && onSelectPage?.(pages[selectedPageIndex + 1].page_id)} disabled={isCommandLoading || selectedPageIndex >= pages.length - 1}>Next<ChevronRight size={14}/></button></div><button type="button" className="studio-v2-pages-danger" onClick={onDeletePage} disabled={isCommandLoading}><Trash2 size={14}/>Delete</button></div>}
    </div>
    <div className="studio-v2-pages-section">
      <div className="studio-v2-pages-section-heading"><span><LayoutGrid size={14} />Page navigation</span></div>
      <div className="studio-v2-pages-navigation-card"><p>Use the navigator or page jump to reach all {pages.length} pages.</p><button type="button" onClick={onOpenPageNavigator} disabled={!onOpenPageNavigator}><LayoutGrid size={14}/>Open Pages navigator</button><button type="button" onClick={onAddNewPage} disabled={!onAddNewPage || isCommandLoading}><Plus size={14}/>Add blank page</button></div>
    </div>
  </div>;
}

export const StudioV2Inspector: React.FC<StudioV2InspectorProps> = ({
  presentation = "desktop",
  onRequestClose,
  document,
  activeTab,
  history,
  onSelectTab,
  onCheckoutVersion,
  metadata,
  onUpdateMetadata,
  selectedPage,
  onSelectPage,
  onOpenPageNavigator,
  onRotateClockwise,
  onRotateCounterClockwise,
  onDeletePage,
  onMovePageEarlier,
  onMovePageLater,
  onDuplicatePage,
  onAddNewPage,
  onCropPage,
  pages = [],
  cropDraft = null,
  onCropDraftChange,
  cropTargetMode = "current",
  cropCustomPages = "",
  onCropTargetModeChange,
  onCropCustomPagesChange,
  selectedOverlayId,
  onSelectOverlay,
  onAddText,
  onUpdateText,
  onRemoveText,
  onAddSignature,
  onUpdateSignature,
  onRemoveSignature,
  overlayDraft,
  onOverlayDraftChange,
  canMovePageEarlier = false,
  canMovePageLater = false,
  isCommandLoading = false,
  activeTool = "edit",
  markupAction = "highlight",
  markupMode = "smart",
  markupAnalysis = null,
  markupAnalysisLoading = false,
  markupAnalysisError = null,
  markupColor = "#FFFF00",
  markupBoxes = [],
  markupJob = null,
  markupError = null,
  onMarkupActionChange,
  onMarkupModeChange,
  onMarkupColorChange,
  onRemoveMarkupBox,
  onClearMarkup,
  onApplyMarkup,
  onCancelMarkup,
  onCancelMarkupJob,
  markupCanUndo = false,
  markupCanRedo = false,
  onMarkupUndo,
  onMarkupRedo,
}) => {
  const [cropError, setCropError] = useState<string | null>(null);
  const [cropInputValues, setCropInputValues] = useState<string[]>([]);
  const category: ToolCategory = activeTool ?? "edit";
  const hasSection = (section: Parameters<typeof studioV2CategoryHasSection>[1]) =>
    studioV2CategoryHasSection(category, section);

  const metadataDefaults = useMemo(() => studioMetadataDefaults(metadata), [metadata]);
  const metadataKey = Object.values(metadataDefaults).join("\u0001");
  const [metadataDraft, setMetadataDraft] = useState<StudioMetadataParameters>(metadataDefaults);

  const textOverlays = useMemo(
    () => selectedPage?.overlays.filter((overlay) => overlay.type === "text") ?? [],
    [selectedPage?.overlays]
  );
  const selectedTextOverlay = textOverlays.find((overlay) => overlay.id === selectedOverlayId) ?? null;
  const [textDraft, setTextDraft] = useState("Studio V2 Add Text");
  const [textX, setTextX] = useState("72");
  const [textY, setTextY] = useState("72");
  const [textFontSize, setTextFontSize] = useState("24");
  const [textColor, setTextColor] = useState("#000000");
  const [textError, setTextError] = useState<string | null>(null);
  const signatureOverlays = useMemo(
    () => selectedPage?.overlays.filter((overlay) => overlay.type === "signature") ?? [],
    [selectedPage?.overlays]
  );
  const selectedSignatureOverlay = signatureOverlays.find((overlay) => overlay.id === selectedOverlayId) ?? null;
  const [signatureBlob, setSignatureBlob] = useState<Blob | null>(null);
  const [signatureX, setSignatureX] = useState("72");
  const [signatureY, setSignatureY] = useState("72");
  const [signatureWidth, setSignatureWidth] = useState("180");
  const [signatureHeight, setSignatureHeight] = useState("60");
  const [signatureError, setSignatureError] = useState<string | null>(null);

  const selectedTextDraft = selectedTextOverlay && overlayDraft?.type === "text" && overlayDraft.overlayId === selectedTextOverlay.id ? overlayDraft : null;
  const selectedSignatureDraft = selectedSignatureOverlay && overlayDraft?.type === "signature" && overlayDraft.overlayId === selectedSignatureOverlay.id ? overlayDraft : null;
  const effectiveText = selectedTextDraft?.text ?? textDraft;
  const effectiveTextX = selectedTextDraft ? String(selectedTextDraft.rect.x) : textX;
  const effectiveTextY = selectedTextDraft ? String(selectedTextDraft.rect.y) : textY;
  const effectiveTextFontSize = selectedTextDraft?.fontSize !== undefined ? String(selectedTextDraft.fontSize) : textFontSize;
  const effectiveTextColor = selectedTextDraft?.color ?? textColor;
  const effectiveSignatureX = selectedSignatureDraft ? String(selectedSignatureDraft.rect.x) : signatureX;
  const effectiveSignatureY = selectedSignatureDraft ? String(selectedSignatureDraft.rect.y) : signatureY;
  const effectiveSignatureWidth = selectedSignatureDraft ? String(selectedSignatureDraft.rect.width) : signatureWidth;
  const effectiveSignatureHeight = selectedSignatureDraft ? String(selectedSignatureDraft.rect.height) : signatureHeight;

  const updateSelectedDraft = (updates: Partial<StudioV2OverlayDraft>) => {
    if (overlayDraft && onOverlayDraftChange) onOverlayDraftChange({ ...overlayDraft, ...updates });
  };

  const updateSelectedDraftRect = (field: "x" | "y" | "width" | "height", value: string) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || !overlayDraft) return;
    updateSelectedDraft({ rect: { ...overlayDraft.rect, [field]: numeric } });
  };

  useEffect(() => {
    setMetadataDraft(metadataDefaults);
  }, [metadataKey]);

  useEffect(() => {
    setCropInputValues((cropDraft ?? []).map((value) => String(value)));
    setCropError(null);
  }, [cropDraft?.join(",")]);

  useEffect(() => {
    if (selectedTextOverlay) {
      setTextDraft(selectedTextOverlay.text ?? "");
      setTextX(String(selectedTextOverlay.rect?.[0] ?? 72));
      setTextY(String(selectedTextOverlay.rect?.[1] ?? 72));
      setTextFontSize(String(selectedTextOverlay.font_size ?? 24));
      setTextColor(normalizeStudioV2Hex(selectedTextOverlay.color ?? "") ?? "#000000");
    } else {
      setTextDraft("Studio V2 Add Text");
      setTextX("72");
      setTextY("72");
      setTextFontSize("24");
      setTextColor("#000000");
    }
    setTextError(null);
  }, [selectedTextOverlay?.id, selectedPage?.page_id]);

  useEffect(() => {
    if (selectedSignatureOverlay) {
      setSignatureX(String(selectedSignatureOverlay.rect?.[0] ?? 72));
      setSignatureY(String(selectedSignatureOverlay.rect?.[1] ?? 72));
      setSignatureWidth(String(selectedSignatureOverlay.rect?.[2] ?? 180));
      setSignatureHeight(String(selectedSignatureOverlay.rect?.[3] ?? 60));
    } else {
      setSignatureX("72");
      setSignatureY("72");
      setSignatureWidth("180");
      setSignatureHeight("60");
    }
    setSignatureError(null);
  }, [selectedSignatureOverlay?.id, selectedPage?.page_id]);

  const parsedCrop = cropInputValues.map((value) => Number(value));
  const pageWidth = selectedPage?.dimensions?.width ?? 0;
  const pageHeight = selectedPage?.dimensions?.height ?? 0;
  const targetPageIds = (() => {
    if (cropTargetMode === "current") return selectedPage ? [selectedPage.page_id] : [];
    if (cropTargetMode === "all") return pages.map((page) => page.page_id);
    const selected = new Set<number>();
    for (const rawToken of cropCustomPages.split(",")) {
      const token = rawToken.trim();
      if (!token) continue;
      const range = /^(\d+)(?:-(\d+))?$/.exec(token);
      if (!range) return [];
      const start = Number(range[1]);
      const end = Number(range[2] ?? range[1]);
      if (start < 1 || end < start || end > pages.length) return [];
      for (let page = start; page <= end; page += 1) selected.add(page);
    }
    return [...selected].sort((a, b) => a - b).map((page) => pages[page - 1].page_id);
  })();
  const targetPagesFit = targetPageIds.length > 0 && targetPageIds.every((pageId) => {
    const page = pages.find((candidate) => candidate.page_id === pageId);
    const width = page?.dimensions?.width ?? 0;
    const height = page?.dimensions?.height ?? 0;
    return parsedCrop.length === 4 && parsedCrop[0] >= 0 && parsedCrop[1] >= 0 && parsedCrop[2] <= width && parsedCrop[3] <= height;
  });
  const cropIsValid =
    parsedCrop.length === 4 &&
    parsedCrop.every((value) => Number.isFinite(value)) &&
    pageWidth > 0 &&
    pageHeight > 0 &&
    parsedCrop[0] >= 0 &&
    parsedCrop[1] >= 0 &&
    parsedCrop[2] > parsedCrop[0] &&
    parsedCrop[3] > parsedCrop[1] &&
    parsedCrop[2] <= pageWidth &&
    parsedCrop[3] <= pageHeight &&
    targetPagesFit;

  const handleCropSubmit = () => {
    if (!cropIsValid || !onCropPage) {
      setCropError("Enter a positive crop box inside the page bounds.");
      return;
    }
    setCropError(null);
    void Promise.resolve(onCropPage(parsedCrop, targetPageIds)).catch((error: unknown) => {
      setCropError(error instanceof Error ? error.message : "Unable to apply crop.");
    });
  };

  const handleMetadataSubmit = () => {
    if (!onUpdateMetadata) return;
    void onUpdateMetadata(metadataDraft);
  };

  const handleTextSubmit = () => {
    if (!selectedPage) return;
    const x = Number(effectiveTextX);
    const y = Number(effectiveTextY);
    const fontSize = Number(effectiveTextFontSize);
    const width = selectedPage.dimensions?.width ?? 0;
    const height = selectedPage.dimensions?.height ?? 0;
    if (!effectiveText.trim() || !Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(fontSize) || fontSize < 8 || fontSize > 144 || x < 0 || y < 0 || x + fontSize > width || y + fontSize > height || !/^#[0-9a-fA-F]{6}$/.test(effectiveTextColor)) {
      setTextError("Enter text and a valid position, size, and hex color inside the page bounds.");
      return;
    }
    setTextError(null);
    const base = { page_id: selectedPage.page_id, text: effectiveText, x, y, font_size: fontSize, color: effectiveTextColor };
    if (selectedTextOverlay && onUpdateText) {
      void onUpdateText({ ...base, overlay_id: selectedTextOverlay.id });
    } else if (onAddText) {
      void onAddText(base);
    }
  };

  const handleSignatureSubmit = () => {
    if (!selectedPage) return;
    const x = Number(effectiveSignatureX);
    const y = Number(effectiveSignatureY);
    const width = Number(effectiveSignatureWidth);
    const height = Number(effectiveSignatureHeight);
    const pageWidth = selectedPage.dimensions?.width ?? 0;
    const pageHeight = selectedPage.dimensions?.height ?? 0;
    if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0 || x < 0 || y < 0 || x + width > pageWidth || y + height > pageHeight) {
      setSignatureError("Enter a positive signature rectangle inside the page bounds.");
      return;
    }
    setSignatureError(null);
    const base = { page_id: selectedPage.page_id, asset_id: selectedSignatureOverlay?.asset_id ?? "", x, y, width, height };
    if (selectedSignatureOverlay && onUpdateSignature) {
      void onUpdateSignature({ ...base, overlay_id: selectedSignatureOverlay.id });
    } else if (signatureBlob && onAddSignature) {
      void onAddSignature(signatureBlob, base);
    } else {
      setSignatureError("Create or upload a signature first.");
    }
  };

  const shellClass = `studio-v2-inspector studio-v2-inspector-${presentation}`;

  return (
    <aside className={shellClass} aria-label="Studio context inspector">
      <div className="studio-v2-inspector-header">
        <span><strong>Context inspector</strong><small>{selectedPage ? `Page ${pages.findIndex((page) => page.page_id === selectedPage.page_id) + 1} · current context` : "Document context"}</small></span>
        {onRequestClose && <button type="button" onClick={onRequestClose} aria-label="Collapse contextual inspector"><PanelRight size={16}/></button>}
      </div>
      {/* Inspector Tabs */}
      <div className="studio-v2-inspector-tabs">
        <button
          onClick={() => onSelectTab("properties")}
          className={activeTab === "properties" ? "active" : ""}
        >
          Properties
        </button>
        <button
          onClick={() => onSelectTab("history")}
          className={activeTab === "history" ? "active" : ""}
        >
          History
        </button>
      </div>

      {/* Tab Contents */}
      <div className="studio-v2-inspector-content">
        {activeTab === "properties" ? (
          <div className="studio-v2-inspector-sections">
            {hasSection("markup") && onMarkupActionChange && onRemoveMarkupBox && onClearMarkup && onApplyMarkup && onCancelMarkup && onCancelMarkupJob && (
              <div data-testid="studio-inspector-section-markup">
                <StudioV2MarkupPanel
                  action={markupAction}
                  mode={markupMode}
                  boxes={markupBoxes}
                  analysis={markupAnalysis}
                  analysisLoading={markupAnalysisLoading}
                  analysisError={markupAnalysisError}
                  job={markupJob}
                  error={markupError}
                  disabled={isCommandLoading}
                  onActionChange={onMarkupActionChange}
                  onModeChange={onMarkupModeChange ?? (() => undefined)}
                  color={markupColor}
                  onColorChange={onMarkupColorChange ?? (() => undefined)}
                  onClear={onClearMarkup}
                  onRemoveBox={onRemoveMarkupBox}
                  onApply={onApplyMarkup}
                  onCancel={onCancelMarkup}
                  onCancelJob={onCancelMarkupJob}
                  canUndo={markupCanUndo}
                  canRedo={markupCanRedo}
                  onUndo={onMarkupUndo}
                  onRedo={onMarkupRedo}
                />
              </div>
            )}
            {category === "pages" && <StudioV2PagesPanel
              document={document}
              pages={pages}
              selectedPage={selectedPage}
              selectedPageIndex={selectedPage ? pages.findIndex((page) => page.page_id === selectedPage.page_id) : -1}
              onSelectPage={onSelectPage}
              onOpenPageNavigator={onOpenPageNavigator}
              onAddNewPage={onAddNewPage}
              onRotateClockwise={onRotateClockwise}
              onRotateCounterClockwise={onRotateCounterClockwise}
              onDeletePage={onDeletePage}
              isCommandLoading={isCommandLoading}
            />}

            {/* Document Properties */}
            {hasSection("document") && category !== "pages" && <div data-testid="studio-inspector-section-document">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-4 h-4 text-[var(--foreground)]" />
                <h3 className="text-xs font-semibold text-[var(--foreground)]">
                  Document Properties
                </h3>
              </div>

              <div className="space-y-2.5 bg-[var(--surface)] p-3 rounded-[var(--radius-press)] border border-[var(--outline)]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[var(--muted)] text-[11px]">PAGES</span>
                  <span className="font-medium text-[var(--foreground)]">
                    <span data-testid="studio-page-count">{document.pageCount}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[var(--muted)] text-[11px]">SIZE</span>
                  <span className="font-medium text-[var(--foreground)]">
                    {document.fileSize}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[var(--muted)] text-[11px]">VERSION</span>
                  <span className="font-medium text-[var(--foreground)]">
                    <span data-testid="studio-version">{document.version}</span>
                  </span>
                </div>
              </div>
            </div>}

            {/* Selected page controls */}
            {hasSection("page") && (category === "organize" ? <StudioV2OrganizePanel
              pages={pages}
              selectedPage={selectedPage}
              selectedPageIndex={selectedPage ? pages.findIndex((page) => page.page_id === selectedPage.page_id) : -1}
              onSelectPage={onSelectPage}
              onMovePageEarlier={onMovePageEarlier}
              onMovePageLater={onMovePageLater}
              onRotateClockwise={onRotateClockwise}
              onDuplicatePage={onDuplicatePage}
              onDeletePage={onDeletePage}
              onAddNewPage={onAddNewPage}
              isCommandLoading={isCommandLoading}
            /> : <div data-testid="studio-inspector-section-page">
              <div className="flex items-center gap-2 mb-3">
                <RotateCw className="w-4 h-4 text-[var(--foreground)]" />
                <h3 className="text-xs font-semibold text-[var(--foreground)]">Selected Page</h3>
              </div>
              {!selectedPage ? (
                <p className="text-xs text-[var(--muted)] bg-[var(--surface)] p-3 rounded-[var(--radius-press)] border border-[var(--outline)]">
                  Select a page in the canvas to edit or organize it.
                </p>
              ) : (
                <div className="space-y-3 bg-[var(--surface)] p-3 rounded-[var(--radius-press)] border border-[var(--outline)]">
                  <div className="text-xs text-[var(--foreground)]">Page {selectedPage.source_page_number}</div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onRotateCounterClockwise}
                      disabled={isCommandLoading}
                      aria-label="Rotate counter-clockwise 90°"
                      data-testid="studio-rotate-counter-clockwise"
                      title="Rotate counter-clockwise 90°"
                      className="studio-v2-focus flex items-center justify-center gap-1.5 rounded-[var(--radius-press)] border border-[var(--outline)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:border-[var(--ink)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isCommandLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCcw className="w-3.5 h-3.5" />}
                      CCW 90°
                    </button>
                    <button
                      type="button"
                      onClick={onRotateClockwise}
                      disabled={isCommandLoading}
                      aria-label="Rotate clockwise 90°"
                      data-testid="studio-rotate-clockwise"
                      title="Rotate clockwise 90°"
                      className="studio-v2-focus flex items-center justify-center gap-1.5 rounded-[var(--radius-press)] border border-[var(--outline)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:border-[var(--ink)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isCommandLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RotateCw className="w-3.5 h-3.5" />}
                      CW 90°
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={onDeletePage}
                    disabled={isCommandLoading}
                    aria-label="Delete selected page"
                    title="Delete selected page"
                    className="w-full flex items-center justify-center gap-2 rounded-[var(--radius-press)] border border-[var(--error)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:border-[var(--error)] hover:bg-[var(--error-subtle)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isCommandLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    Delete page
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={onMovePageEarlier}
                      disabled={isCommandLoading || !canMovePageEarlier}
                      aria-label="Move page earlier"
                      title="Move page earlier"
                      className="studio-v2-focus flex items-center justify-center gap-1.5 rounded-[var(--radius-press)] border border-[var(--outline)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:border-[var(--ink)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                      Earlier
                    </button>
                    <button
                      type="button"
                      onClick={onMovePageLater}
                      disabled={isCommandLoading || !canMovePageLater}
                      aria-label="Move page later"
                      title="Move page later"
                      className="studio-v2-focus flex items-center justify-center gap-1.5 rounded-[var(--radius-press)] border border-[var(--outline)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:border-[var(--ink)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                      Later
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={onDuplicatePage}
                    disabled={isCommandLoading}
                    aria-label="Duplicate page"
                    title="Duplicate page"
                    className="studio-v2-focus w-full flex items-center justify-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:border-[var(--ink)] hover:text-[var(--foreground)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isCommandLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Copy className="w-3.5 h-3.5" />}
                    Duplicate page
                  </button>
                </div>
              )}
            </div>)}

            {/* Add Text controls */}
            {hasSection("text") && <div data-testid="studio-inspector-section-text">
              <div className="flex items-center gap-2 mb-3">
                <Type className="w-4 h-4 text-[var(--foreground)]" />
                <h3 className="text-xs font-semibold text-[var(--foreground)]">Add Text</h3>
              </div>
              {!selectedPage ? (
                <p className="text-xs text-[var(--muted)] bg-[var(--surface)] p-3 rounded-[var(--radius-press)] border border-[var(--outline)]">Select a page to place text.</p>
              ) : (
                <div className="space-y-3 bg-[var(--surface)] p-3 rounded-[var(--radius-press)] border border-[var(--outline)]">
                  <p className="text-[11px] leading-4 text-[var(--muted)]">Native PDF points, lower-left origin. V1 uses Helvetica, color, and 8–144 pt text.</p>
                  <label className="block space-y-1 text-[11px] text-[var(--muted)]"><span>Text</span><textarea aria-label="Add Text content" data-testid="studio-add-text-content" value={effectiveText} onChange={(event) => { setTextDraft(event.target.value); updateSelectedDraft({ text: event.target.value }); }} rows={2} className="studio-v2-focus w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ink)]" /></label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 text-[11px] text-[var(--muted)]"><span>X (left)</span><input aria-label="Add Text X" data-testid="studio-add-text-x" type="number" step="1" value={effectiveTextX} onChange={(event) => { setTextX(event.target.value); updateSelectedDraftRect("x", event.target.value); }} className="w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)]" /></label>
                    <label className="space-y-1 text-[11px] text-[var(--muted)]"><span>Y (bottom)</span><input aria-label="Add Text Y" data-testid="studio-add-text-y" type="number" step="1" value={effectiveTextY} onChange={(event) => { setTextY(event.target.value); updateSelectedDraftRect("y", event.target.value); }} className="w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)]" /></label>
                    <label className="space-y-1 text-[11px] text-[var(--muted)]"><span>Size (pt)</span><input aria-label="Add Text font size" data-testid="studio-add-text-size" type="number" min="8" max="144" value={effectiveTextFontSize} onChange={(event) => { setTextFontSize(event.target.value); const fontSize = Number(event.target.value); if (Number.isFinite(fontSize)) updateSelectedDraft({ fontSize }); }} className="w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)]" /></label>
                    <StudioV2ColorPicker value={effectiveTextColor} onChange={(color) => { setTextColor(color); updateSelectedDraft({ color }); }} label="Add Text color" testId="studio-add-text-color" />
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { onSelectOverlay?.(null); setTextError(null); }} disabled={isCommandLoading} aria-label="New text" data-testid="studio-new-text" className="studio-v2-focus flex flex-1 items-center justify-center gap-1 rounded-[var(--radius-press)] border border-[var(--outline)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:border-[var(--ink)] disabled:opacity-40"><Plus className="w-3.5 h-3.5" /> New</button>
                    <button type="button" onClick={handleTextSubmit} disabled={isCommandLoading || !onAddText || (Boolean(selectedTextOverlay) && !onUpdateText)} aria-label={selectedTextOverlay ? "Update text" : "Apply text"} data-testid="studio-apply-text" className="studio-v2-focus studio-v2-primary flex flex-[2] items-center justify-center gap-2 rounded-[var(--radius-press)] px-2 py-2 text-[11px] text-[var(--on-primary)] disabled:opacity-40">{isCommandLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Type className="w-3.5 h-3.5" />}{selectedTextOverlay ? "Update text" : "Apply text"}</button>
                  </div>
                  {selectedTextOverlay && onRemoveText && <button type="button" onClick={() => void onRemoveText({ page_id: selectedPage.page_id, overlay_id: selectedTextOverlay.id })} disabled={isCommandLoading} aria-label="Remove selected text" data-testid="studio-remove-text" className="w-full rounded-[var(--radius-press)] border border-[var(--error)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:border-[var(--error)] disabled:opacity-40">Remove selected text</button>}
                  {textError && <p role="alert" className="flex items-start gap-1.5 text-[11px] leading-[15px] text-[var(--foreground)]"><AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-[var(--error)]" aria-hidden="true" /><span>{textError}</span></p>}
                  {textOverlays.length > 0 && <div className="space-y-1 border-t border-[var(--outline)] pt-2"><span className="text-[11px] text-[var(--muted)]">Text elements on this page</span>{textOverlays.map((overlay) => <button type="button" key={overlay.id} onClick={() => onSelectOverlay?.(overlay.id)} aria-label={`Select text ${overlay.text ?? ""}`} data-testid={`studio-text-overlay-${overlay.id}`} className={`block w-full truncate rounded-[var(--radius-press)] border px-2 py-1.5 text-left text-[11px] ${selectedOverlayId === overlay.id ? "border-[var(--ink)] text-[var(--foreground)]" : "border-[var(--outline)] text-[var(--foreground)]"}`}>{overlay.text}</button>)}</div>}
                </div>
              )}
            </div>}

            {/* Sign controls */}
            {hasSection("signature") && <div data-testid="studio-inspector-section-signature">
              <div className="flex items-center gap-2 mb-3">
                <PenTool className="w-4 h-4 text-[var(--foreground)]" />
                <h3 className="text-xs font-semibold text-[var(--foreground)]">Sign</h3>
              </div>
              {!selectedPage ? (
                <p className="text-xs text-[var(--muted)] bg-[var(--surface)] p-3 rounded-[var(--radius-press)] border border-[var(--outline)]">Select a page to place a signature.</p>
              ) : (
                <div className="space-y-3 bg-[var(--surface)] p-3 rounded-[var(--radius-press)] border border-[var(--outline)]">
                  <p className="text-[11px] leading-4 text-[var(--muted)]">Draw or upload a PNG/JPEG signature, then place it in native PDF points from the lower-left origin. Width and height are editable.</p>
                  {!selectedSignatureOverlay && <SignaturePad onSignatureChange={setSignatureBlob} undoButtonLabel="Revert signature stroke" useStudioColorPicker />}
                  <div className="grid grid-cols-2 gap-2">
                    <label className="space-y-1 text-[11px] text-[var(--muted)]"><span>X (left)</span><input aria-label="Signature X" data-testid="studio-signature-x" type="number" step="1" value={effectiveSignatureX} onChange={(event) => { setSignatureX(event.target.value); updateSelectedDraftRect("x", event.target.value); }} className="w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)]" /></label>
                    <label className="space-y-1 text-[11px] text-[var(--muted)]"><span>Y (bottom)</span><input aria-label="Signature Y" data-testid="studio-signature-y" type="number" step="1" value={effectiveSignatureY} onChange={(event) => { setSignatureY(event.target.value); updateSelectedDraftRect("y", event.target.value); }} className="w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)]" /></label>
                    <label className="space-y-1 text-[11px] text-[var(--muted)]"><span>Width</span><input aria-label="Signature width" data-testid="studio-signature-width" type="number" min="1" value={effectiveSignatureWidth} onChange={(event) => { const width = Number(event.target.value); setSignatureWidth(event.target.value); if (Number.isFinite(width) && width > 0) { const height = Math.max(1, Math.round(width / 3)); setSignatureHeight(String(height)); updateSelectedDraft({ rect: { ...(overlayDraft?.rect ?? { x: 0, y: 0, width, height }), width, height } }); } }} className="w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)]" /></label>
                    <label className="space-y-1 text-[11px] text-[var(--muted)]"><span>Height</span><input aria-label="Signature height" data-testid="studio-signature-height" type="number" min="1" value={effectiveSignatureHeight} onChange={(event) => { const height = Number(event.target.value); setSignatureHeight(event.target.value); if (Number.isFinite(height) && height > 0) { const width = Math.max(1, Math.round(height * 3)); setSignatureWidth(String(width)); updateSelectedDraft({ rect: { ...(overlayDraft?.rect ?? { x: 0, y: 0, width, height }), width, height } }); } }} className="w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)]" /></label>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { onSelectOverlay?.(null); setSignatureBlob(null); setSignatureError(null); }} disabled={isCommandLoading} aria-label="New signature" data-testid="studio-new-signature" className="studio-v2-focus flex-1 rounded-[var(--radius-press)] border border-[var(--outline)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:border-[var(--ink)] disabled:opacity-40">New</button>
                    <button type="button" onClick={handleSignatureSubmit} disabled={isCommandLoading || (!selectedSignatureOverlay && !signatureBlob) || (Boolean(selectedSignatureOverlay) && !onUpdateSignature)} aria-label={selectedSignatureOverlay ? "Update signature" : "Apply signature"} data-testid="studio-apply-signature" className="studio-v2-focus studio-v2-primary flex-[2] rounded-[var(--radius-press)] px-2 py-2 text-[11px] text-[var(--on-primary)] disabled:opacity-40">{isCommandLoading ? "Applying…" : selectedSignatureOverlay ? "Update signature" : "Apply signature"}</button>
                  </div>
                  {selectedSignatureOverlay && onRemoveSignature && <button type="button" onClick={() => void onRemoveSignature({ page_id: selectedPage.page_id, overlay_id: selectedSignatureOverlay.id })} disabled={isCommandLoading} aria-label="Remove selected signature" data-testid="studio-remove-signature" className="w-full rounded-[var(--radius-press)] border border-[var(--error)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:border-[var(--error)] disabled:opacity-40">Remove selected signature</button>}
                  {signatureError && <p role="alert" className="flex items-start gap-1.5 text-[11px] leading-[15px] text-[var(--foreground)]"><AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-[var(--error)]" aria-hidden="true" /><span>{signatureError}</span></p>}
                  {signatureOverlays.length > 0 && <div className="space-y-1 border-t border-[var(--outline)] pt-2"><span className="text-[11px] text-[var(--muted)]">Signatures on this page</span>{signatureOverlays.map((overlay) => <button type="button" key={overlay.id} onClick={() => onSelectOverlay?.(overlay.id)} aria-label="Select signature" data-testid={`studio-signature-overlay-${overlay.id}`} className={`block w-full truncate rounded-[var(--radius-press)] border px-2 py-1.5 text-left text-[11px] ${selectedOverlayId === overlay.id ? "border-[var(--ink)] text-[var(--foreground)]" : "border-[var(--outline)] text-[var(--foreground)]"}`}>Signature</button>)}</div>}
                </div>
              )}
            </div>}

            {/* Document metadata controls */}
            {hasSection("metadata") && <div data-testid="studio-inspector-section-metadata">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-4 h-4 text-[var(--foreground)]" />
                <h3 className="text-xs font-semibold text-[var(--foreground)]">Metadata</h3>
              </div>
              <div className="space-y-3 bg-[var(--surface)] p-3 rounded-[var(--radius-press)] border border-[var(--outline)]">
                <p className="text-[11px] leading-4 text-[var(--muted)]">
                  Saved as Studio state. PDF metadata is written during finalization.
                </p>
                {([
                  ["title", "Title"],
                  ["author", "Author"],
                  ["subject", "Subject"],
                  ["keywords", "Keywords"],
                ] as const).map(([key, label]) => (
                  <label key={key} className="block space-y-1 text-[11px] text-[var(--muted)]">
                    <span>{label}</span>
                    <input
                      aria-label={`Metadata ${label}`}
                      data-testid={`studio-metadata-${key}`}
                      type="text"
                      value={metadataDraft[key] ?? ""}
                      onChange={(event) => {
                        setMetadataDraft((current) => ({ ...current, [key]: event.target.value }));
                      }}
                      className="studio-v2-focus w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ink)]"
                    />
                  </label>
                ))}
                <button
                  type="button"
                  onClick={handleMetadataSubmit}
                  disabled={isCommandLoading || !onUpdateMetadata}
                  aria-label="Apply metadata"
                  data-testid="studio-apply-metadata"
                  className="studio-v2-focus studio-v2-primary w-full flex items-center justify-center gap-2 rounded-[var(--radius-press)] px-2 py-2 text-[11px] text-[var(--on-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isCommandLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                  Apply metadata
                </button>
              </div>
            </div>}

            {/* Page Geometry */}
            {hasSection("geometry") && category !== "pages" && <div data-testid="studio-inspector-section-geometry">
              <h3 className="text-xs font-semibold text-[var(--foreground)] mb-3">
                Page Dimensions
              </h3>
              <div className="space-y-2.5 bg-[var(--surface)] p-3 rounded-[var(--radius-press)] border border-[var(--outline)]">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[var(--muted)] text-[11px]">WIDTH</span>
                  <span className="font-medium text-[var(--foreground)]">{selectedPage?.dimensions?.width?.toFixed(2) ?? "—"} pt</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[var(--muted)] text-[11px]">HEIGHT</span>
                  <span className="font-medium text-[var(--foreground)]">{selectedPage?.dimensions?.height?.toFixed(2) ?? "—"} pt</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-[var(--muted)] text-[11px]">ROTATION</span>
                  <span className="font-medium text-[var(--foreground)]">{selectedPage ? `${selectedPage.rotation}°` : "—"}</span>
                </div>
              </div>
            </div>}

            {/* Crop controls */}
            {hasSection("crop") && <div data-testid="studio-inspector-section-crop">
              <div className="flex items-center gap-2 mb-3">
                <Crop className="w-4 h-4 text-[var(--foreground)]" />
                <h3 className="text-xs font-semibold text-[var(--foreground)]">Crop Page</h3>
              </div>
              {!selectedPage ? (
                <p className="text-xs text-[var(--muted)] bg-[var(--surface)] p-3 rounded-[var(--radius-press)] border border-[var(--outline)]">
                  Select a page to set its crop box.
                </p>
              ) : (
                <div className="space-y-3 bg-[var(--surface)] p-3 rounded-[var(--radius-press)] border border-[var(--outline)]">
                  <p className="text-[11px] leading-4 text-[var(--muted)]">
                    PDF points, lower-left origin: [llx, lly, urx, ury].
                  </p>
                  <div className="space-y-1.5">
                    <span className="text-[11px] text-[var(--muted)]">Page target</span>
                    <div className="grid grid-cols-3 gap-1">
                      {(["current", "all", "custom"] as const).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => { onCropTargetModeChange?.(mode); setCropError(null); }}
                          aria-pressed={cropTargetMode === mode}
                          data-testid={`studio-crop-target-${mode}`}
                          className={`rounded-[var(--radius-press)] border px-1.5 py-1.5 text-[11px] ${cropTargetMode === mode ? "border-[var(--ink)] bg-[var(--container)] text-[var(--foreground)]" : "border-[var(--outline)] text-[var(--muted)] hover:border-[var(--ink)]"}`}
                        >
                          {mode === "current" ? "Current page" : mode === "all" ? "All pages" : "Custom"}
                        </button>
                      ))}
                    </div>
                    {cropTargetMode === "custom" && (
                      <input
                        type="text"
                        value={cropCustomPages}
                        onChange={(event) => { onCropCustomPagesChange?.(event.target.value); setCropError(null); }}
                        placeholder="Pages, e.g. 1, 3-5"
                        aria-label="Custom crop pages"
                        data-testid="studio-crop-custom-pages"
                        className="studio-v2-focus w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ink)]"
                      />
                    )}
                    <p className="text-[11px] text-[var(--muted)]">
                      {cropTargetMode === "current" ? "Selected page only." : cropTargetMode === "all" ? `All ${pages.length} pages; the same absolute PDF box must fit each page.` : "Use page numbers and ranges. The same absolute PDF box must fit each selected page."}
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      ["llx", "Left"],
                      ["lly", "Bottom"],
                      ["urx", "Right"],
                      ["ury", "Top"],
                    ].map(([key, label], index) => (
                      <label key={key} className="space-y-1 text-[11px] text-[var(--muted)]">
                        <span>{label} ({key})</span>
                        <input
                          aria-label={`Crop ${label.toLowerCase()}`}
                          data-testid={`studio-crop-${key}`}
                          type="number"
                          step="0.01"
                          value={cropInputValues[index] ?? ""}
                          onChange={(event) => {
                            const rawValue = event.target.value;
                            setCropInputValues((current) => {
                              const next = [...current];
                              next[index] = rawValue;
                              return next;
                            });
                            const value = Number(rawValue);
                            if (rawValue.trim() !== "" && Number.isFinite(value)) {
                              const next = [...parsedCrop];
                              next[index] = value;
                              onCropDraftChange?.(next);
                            }
                            setCropError(null);
                          }}
                          aria-invalid={cropError ? "true" : "false"}
                          className="studio-v2-focus w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-2 py-1.5 text-xs text-[var(--foreground)] outline-none focus:border-[var(--ink)]"
                        />
                      </label>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleCropSubmit}
                    disabled={isCommandLoading || !cropIsValid || !onCropPage || !onCropDraftChange}
                    aria-label="Apply crop"
                    data-testid="studio-apply-crop"
                    className="studio-v2-focus w-full flex items-center justify-center gap-2 rounded-[var(--radius-press)] border border-[var(--ink)] px-2 py-2 text-[11px] text-[var(--foreground)] hover:bg-[var(--container)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isCommandLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crop className="w-3.5 h-3.5" />}
                    Apply crop
                  </button>
                  {cropError && <p role="alert" className="flex items-start gap-1.5 text-[11px] leading-[15px] text-[var(--foreground)]"><AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-[var(--error)]" aria-hidden="true" /><span>{cropError}</span></p>}
                </div>
              )}
            </div>}

            {hasSection("layers") && <div data-testid="studio-inspector-section-layers">
              <div className="mb-3 flex items-center gap-2">
                <PenTool className="h-4 w-4 text-[var(--foreground)]" />
                <h3 className="text-xs font-semibold text-[var(--foreground)]">Overlay Layers</h3>
              </div>
              {!selectedPage || selectedPage.overlays.length === 0 ? (
                <p className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-3 text-xs text-[var(--muted)]">This page has no text, signature, or watermark overlays.</p>
              ) : (
                <div className="space-y-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-3">
                  <p className="text-[11px] leading-4 text-[var(--muted)]">Select an overlay to inspect it on the canvas.</p>
                  {selectedPage.overlays.map((overlay) => (
                    <button type="button" key={overlay.id} onClick={() => onSelectOverlay?.(overlay.id)} aria-pressed={selectedOverlayId === overlay.id} className={`block w-full truncate rounded-[var(--radius-press)] border px-2 py-2 text-left text-[11px] ${selectedOverlayId === overlay.id ? "border-[var(--ink)] text-[var(--foreground)]" : "border-[var(--outline)] text-[var(--foreground)]"}`}>
                      {overlay.type === "text" ? `Text: ${overlay.text ?? "Untitled"}` : overlay.type === "signature" ? "Signature" : "Watermark"}
                    </button>
                  ))}
                </div>
              )}
            </div>}
          </div>
        ) : (
          <div className="studio-v2-inspector-sections">
            <div className="studio-v2-history-header flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--foreground)]" />
                <h3 className="text-xs font-semibold text-[var(--foreground)]">
                  Version history
                </h3>
              </div>
              <span className="text-[11px] font-mono text-[var(--muted)]">
                Current · V{history.find((item) => item.isActive)?.versionNumber ?? "—"}
              </span>
            </div>

            <div className="studio-v2-history-info mb-4 p-2 bg-[var(--surface)] rounded-[var(--radius-press)] border border-[var(--outline)] flex items-start gap-2 text-[11px] text-[var(--muted)]">
              <Info className="w-3.5 h-3.5 text-[var(--foreground)] shrink-0 mt-0.5" />
              <span>
                Versions are loaded from the current Studio session. Restoring a version updates the authoritative VDM and preview lineage.
              </span>
            </div>

            {/* Timeline */}
            <div className="studio-v2-history-list relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-[var(--outline)]">
              {history.map((item) => (
                <div key={item.id} className="relative group">
                  {/* Timeline Bullet Node */}
                  <div
                    className={`absolute -left-6 top-1 w-4 h-4 rounded-[var(--radius-press)] border flex items-center justify-center bg-[var(--background)] transition-colors ${
                      item.isActive
                          ? "border-[var(--ink)]"
                        : "border-[var(--outline)] group-hover:border-[var(--outline-strong)]"
                    }`}
                  >
                    {item.isActive && (
                      <div className="w-2 h-2 rounded-[var(--radius-press)] bg-[var(--ink)]" />
                    )}
                  </div>

                  <div
                    className={`studio-v2-history-card p-2.5 rounded-[var(--radius-press)] text-xs transition-colors border ${
                      item.isActive
                        ? "bg-[var(--surface)] border-[var(--ink)] text-[var(--foreground)]"
                        : "bg-[var(--surface)] border-[var(--outline)] text-[var(--muted)] hover:text-[var(--foreground)] hover:border-[var(--outline)]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{item.action}</span>
                      {onCheckoutVersion && !item.isActive && (
                        <button
                          onClick={() => onCheckoutVersion(item.id)}
                          className="studio-v2-focus opacity-0 group-hover:opacity-100 p-1 hover:text-[var(--foreground)] transition-opacity"
                          title="Restore this version"
                          aria-label={`Restore version ${item.versionNumber}`}
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-[var(--muted)] block mt-1">
                      v{item.versionNumber} • {item.timestamp}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
