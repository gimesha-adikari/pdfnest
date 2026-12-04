"use client";

import React, { useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import {
  Hand,
  Minus,
  Plus,
  Maximize2,
  Loader2,
  RefreshCw,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { mostVisibleStudioPage, pageToKeepVisibleAfterLayoutChange } from "./studioV2PageSelection";
import { StudioV2OverlayDraft, StudioV2RedactionDraftBox } from "./types";
import { StudioV2InteractiveOverlay } from "./StudioV2InteractiveOverlay";
import { VDMPageDescriptorDTO, StudioMarkupAction, StudioMarkupBox, StudioVDMDTO } from "@/lib/studio-v2/api";
import { fetchTileBlobUrl, StudioTileRequestError } from "@/lib/studio-v2/tileClient";
import {
  canonicalStudioV2CropToVisibleRect,
  clampStudioV2Rect,
  getStudioV2VisiblePageSize,
  moveStudioV2Rect,
  resizeStudioV2Rect,
  StudioV2Rect,
  StudioV2ResizeHandle,
  visibleStudioV2RectToCanonicalCrop,
  canonicalStudioV2OverlayToVisibleRect,
  visibleStudioV2RectToCanonicalOverlay,
  getStudioV2TextOverlaySize,
} from "./StudioV2Geometry";

interface PageTileRendererProps {
  sessionId: string;
  versionId: string;
  previewVersionId?: string;
  page: VDMPageDescriptorDTO;
  pageIndex: number;
  zoomScale: number;
  isSelected: boolean;
  onSelect: () => void;
  isPanning: boolean;
  markupAction?: StudioMarkupAction | null;
  markupColor?: string;
  markupBoxes?: StudioMarkupBox[];
  onMarkupBoxChange?: (box: StudioMarkupBox) => void;
  onMarkupInteractionStart?: () => void;
  onMarkupInteractionEnd?: () => void;
  redactActive?: boolean;
  redactionBoxes?: StudioV2RedactionDraftBox[];
  onRedactionBoxAdd?: (box: StudioV2RedactionDraftBox) => void;
  cropActive?: boolean;
  cropDraft?: number[] | null;
  onCropDraftChange?: (cropBox: number[]) => void;
  selectedOverlayId?: string | null;
  overlayDraft?: StudioV2OverlayDraft | null;
  onSelectOverlay?: (overlayId: string | null) => void;
  onOverlayDraftChange?: (draft: StudioV2OverlayDraft) => void;
  onOverlayCommit?: (draft: StudioV2OverlayDraft) => void | Promise<void>;
}

interface VisibleRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

function pageGeometry(page: VDMPageDescriptorDTO) {
  const crop = page.crop_box?.length === 4 ? page.crop_box : null;
  const width = crop && crop[2] > crop[0] ? crop[2] - crop[0] : page.dimensions?.width ?? 0;
  const height = crop && crop[3] > crop[1] ? crop[3] - crop[1] : page.dimensions?.height ?? 0;
  const rotated = page.rotation === 90 || page.rotation === 270;
  return { width, height, visibleWidth: rotated ? height : width, visibleHeight: rotated ? width : height };
}

export function mapVisibleMarkupRectToWorker(
  page: VDMPageDescriptorDTO,
  pageNumber: number,
  visible: VisibleRect,
  color: string,
  id: string,
): StudioMarkupBox | null {
  const geometry = pageGeometry(page);
  if (!geometry.width || !geometry.height) return null;
  const clampedX = Math.max(0, Math.min(visible.x, geometry.visibleWidth));
  const clampedY = Math.max(0, Math.min(visible.y, geometry.visibleHeight));
  const clampedRight = Math.max(clampedX, Math.min(visible.x + visible.width, geometry.visibleWidth));
  const clampedBottom = Math.max(clampedY, Math.min(visible.y + visible.height, geometry.visibleHeight));
  const displayRect: StudioV2Rect = {
    x: clampedX,
    y: clampedY,
    width: Math.max(0, clampedRight - clampedX),
    height: Math.max(0, clampedBottom - clampedY),
  };
  return {
    id,
    x: Number(displayRect.x.toFixed(2)),
    y: Number(displayRect.y.toFixed(2)),
    width: Number(displayRect.width.toFixed(2)),
    height: Number(displayRect.height.toFixed(2)),
    page: pageNumber,
    color,
  };
}

function mapWorkerMarkupBoxToVisible(_page: VDMPageDescriptorDTO, box: StudioMarkupBox): VisibleRect {
  return {
    x: box.x,
    y: box.y,
    width: box.width,
    height: box.height,
  };
}

const PageTileRenderer: React.FC<PageTileRendererProps> = ({
  sessionId,
  versionId,
  previewVersionId,
  page,
  pageIndex,
  zoomScale,
  isSelected,
  onSelect,
  isPanning,
  markupAction = null,
  markupColor = "#FFFF00",
  markupBoxes = [],
  onMarkupBoxChange,
  onMarkupInteractionStart,
  onMarkupInteractionEnd,
  redactActive = false,
  redactionBoxes = [],
  onRedactionBoxAdd,
  cropActive = false,
  cropDraft = null,
  onCropDraftChange,
  selectedOverlayId = null,
  overlayDraft = null,
  onSelectOverlay,
  onOverlayDraftChange,
  onOverlayCommit,
}) => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [editingTextOverlayId, setEditingTextOverlayId] = useState<string | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(
    isSelected || page.is_blank || Boolean(page.parent_page_id)
  );

  const containerRef = useRef<HTMLDivElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const imageUrlRef = useRef<string | null>(null);
  const tileLoadEpochRef = useRef(0);
  const markupStartRef = useRef<{ x: number; y: number; id: string } | null>(null);
  const redactionStartRef = useRef<{ x: number; y: number; id: string } | null>(null);
  const redactionDraftRef = useRef<StudioV2RedactionDraftBox | null>(null);
  const [redactionDraft, setRedactionDraft] = useState<StudioV2RedactionDraftBox | null>(null);
  const cropDragRef = useRef<{
    mode: "move" | StudioV2ResizeHandle;
    pointerId: number;
    startPointer: { x: number; y: number };
    startRect: StudioV2Rect;
  } | null>(null);

  // Viewport intersection observer for progressive on-demand tile loading
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      // The canvas has its own scroll container. Observing against the browser
      // viewport causes every page in a tall canvas to be treated as visible.
      { root: el.parentElement, rootMargin: "320px 0px", threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const loadTile = useCallback(async () => {
    const tileVersionId = previewVersionId || versionId;
    if (!sessionId || !tileVersionId || !page.page_id) return;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const ac = new AbortController();
    abortControllerRef.current = ac;
    const epoch = tileLoadEpochRef.current + 1;
    tileLoadEpochRef.current = epoch;

    setIsLoading(true);
    setHasError(false);
    setPreviewError(null);

    try {
      // Calculate quality scale factor based on zoom (clamp between 1.0 and 2.5 for crisp DPI)
      const renderScale = Math.min(Math.max(zoomScale * 1.5, 1.0), 2.5);
      const url = await fetchTileBlobUrl(sessionId, tileVersionId, page.page_id, {
        scale: renderScale,
        signal: ac.signal,
      });
      if (epoch !== tileLoadEpochRef.current) return;
      imageUrlRef.current = url;
      setImageUrl(url);
      setIsLoading(false);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      if (epoch !== tileLoadEpochRef.current) return;
      // A refresh failure must not discard an already rendered preview. A
      // stale 429 used to replace a valid page with the error surface.
      if (imageUrlRef.current) {
        setIsLoading(false);
        return;
      }
      setPreviewError(err instanceof StudioTileRequestError && err.code === "PREVIEW_SOURCE_TOO_LARGE" ? err.message : null);
      setHasError(true);
      setIsLoading(false);
    }
  }, [previewVersionId, sessionId, versionId, page.page_id, zoomScale]);

  useEffect(() => {
    if (isVisible) {
      // Coalesce rapid scale/version changes before asking the bounded client
      // scheduler for work. Initial/selected pages remain responsive.
      const timer = window.setTimeout(loadTile, 80);
      return () => {
        window.clearTimeout(timer);
        tileLoadEpochRef.current += 1;
        if (abortControllerRef.current) abortControllerRef.current.abort();
      };
    }
  }, [isVisible, loadTile]);

  // Real pages, including server-created blanks, must provide authoritative
  // dimensions. The dimensionless fallback is only an empty-state placeholder.
  const hasDimensions = Boolean(page.dimensions?.width && page.dimensions?.height);
  const cropBox = page.crop_box?.length === 4 ? page.crop_box : null;
  const cropW = cropBox && cropBox[2] > cropBox[0] ? cropBox[2] - cropBox[0] : null;
  const cropH = cropBox && cropBox[3] > cropBox[1] ? cropBox[3] - cropBox[1] : null;
  const baseW = cropW ?? page.dimensions?.width ?? 1;
  const baseH = cropH ?? page.dimensions?.height ?? 1;
  const visiblePageSize = getStudioV2VisiblePageSize({
    dimensions: { width: page.dimensions?.width ?? baseW, height: page.dimensions?.height ?? baseH },
    rotation: page.rotation,
    cropBox,
  });
  const pageWidth = visiblePageSize.width;
  const pageHeight = visiblePageSize.height;
  const pageGeometry = {
    dimensions: {
      width: page.dimensions?.width ?? baseW,
      height: page.dimensions?.height ?? baseH,
    },
    rotation: page.rotation,
    cropBox,
  };
  const cropRect = cropDraft && cropDraft.length === 4
    ? clampStudioV2Rect(canonicalStudioV2CropToVisibleRect(pageGeometry, cropDraft), { width: pageWidth, height: pageHeight }, 1)
    : null;

  const updateCropFromPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = cropDragRef.current;
    if (!drag || !onCropDraftChange) return;
    const delta = {
      x: (event.clientX - drag.startPointer.x) / zoomScale,
      y: (event.clientY - drag.startPointer.y) / zoomScale,
    };
    const bounds = { width: pageWidth, height: pageHeight };
    const nextRect = drag.mode === "move"
      ? moveStudioV2Rect(drag.startRect, delta, bounds)
      : resizeStudioV2Rect(drag.startRect, drag.mode, delta, bounds, 1);
    onCropDraftChange(visibleStudioV2RectToCanonicalCrop(pageGeometry, nextRect).map((value) => Number(value.toFixed(2))));
  };

  const beginCropDrag = (event: React.PointerEvent<HTMLElement>, mode: "move" | StudioV2ResizeHandle) => {
    if (!cropActive || !cropRect || !onCropDraftChange || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    cropDragRef.current = {
      mode,
      pointerId: event.pointerId,
      startPointer: { x: event.clientX, y: event.clientY },
      startRect: cropRect,
    };
    const captureTarget = event.currentTarget.closest<HTMLElement>("[data-testid^='studio-crop-overlay-']") ?? event.currentTarget;
    captureTarget.setPointerCapture(event.pointerId);
  };

  const finishCropDrag = (event: React.PointerEvent<HTMLElement>) => {
    if (!cropDragRef.current) return;
    event.stopPropagation();
    const captureTarget = event.currentTarget.closest<HTMLElement>("[data-testid^='studio-crop-overlay-']") ?? event.currentTarget;
    if (captureTarget.hasPointerCapture(cropDragRef.current.pointerId)) {
      captureTarget.releasePointerCapture(cropDragRef.current.pointerId);
    }
    cropDragRef.current = null;
  };

  const cropHandle = (handle: StudioV2ResizeHandle, label: string, className: string) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`absolute z-30 border border-[var(--page-overlay)] bg-[var(--page-paper)] ${className}`}
      onPointerDown={(event) => beginCropDrag(event, handle)}
      onClick={(event) => event.stopPropagation()}
    />
  );

  const overlayPageGeometry = {
    dimensions: {
      width: page.dimensions?.width ?? baseW,
      height: page.dimensions?.height ?? baseH,
    },
    rotation: page.rotation,
    cropBox,
  };

  const overlayDraftFor = (overlay: VDMPageDescriptorDTO["overlays"][number]): StudioV2OverlayDraft | null => {
    if (overlay.type !== "signature" && overlay.type !== "text") return null;
    const x = overlay.rect?.[0] ?? 0;
    const y = overlay.rect?.[1] ?? 0;
    const text = overlay.text ?? "";
    const fontSize = overlay.font_size ?? 24;
    const textSize = getStudioV2TextOverlaySize(text, fontSize);
    const width = overlay.type === "signature" ? (overlay.rect?.[2] ?? 0) : textSize.width;
    const height = overlay.type === "signature" ? (overlay.rect?.[3] ?? 0) : textSize.height;
    const base: StudioV2OverlayDraft = {
      pageId: page.page_id,
      overlayId: overlay.id,
      type: overlay.type,
      rect: { x, y, width, height },
      text: overlay.text,
      fontSize,
      color: overlay.color,
      assetId: overlay.asset_id,
    };
    if (overlayDraft?.overlayId === overlay.id && overlayDraft.pageId === page.page_id) return overlayDraft;
    return base;
  };

  const visibleOverlayDrafts = page.overlays
    .map((overlay) => ({ overlay, draft: overlayDraftFor(overlay) }))
    .filter((entry): entry is { overlay: VDMPageDescriptorDTO["overlays"][number]; draft: StudioV2OverlayDraft } => Boolean(entry.draft));

  const updateOverlayDraft = (draft: StudioV2OverlayDraft, rect: StudioV2Rect, extra: Partial<StudioV2OverlayDraft> = {}) => {
    const [x, y, width, height] = visibleStudioV2RectToCanonicalOverlay(overlayPageGeometry, rect);
    onOverlayDraftChange?.({ ...draft, ...extra, rect: { x, y, width, height } });
  };

  return (
    <div
      ref={containerRef}
      data-page-id={page.page_id}
      data-page-blank={page.is_blank ? "true" : "false"}
      data-page-visible-width-pt={hasDimensions ? String(pageWidth) : undefined}
      data-page-visible-height-pt={hasDimensions ? String(pageHeight) : undefined}
      onClick={onSelect}
      style={{
        width: hasDimensions ? `${pageWidth * zoomScale}px` : `min(70vw, 32rem)`,
        height: hasDimensions ? `${pageHeight * zoomScale}px` : `min(70vh, 45rem)`,
      }}
      className={`studio-v2-page-frame ${
        isSelected
          ? "ring-2 ring-[var(--ink)] ring-offset-2 ring-offset-[var(--container)]"
          : "border border-[var(--outline)] hover:border-[var(--ink)]"
      }`}
      onPointerDown={(event) => {
        if (cropDragRef.current) return;
        if (redactActive && onRedactionBoxAdd && !isPanning) {
          if (event.button !== 0) return;
          event.preventDefault();
          event.stopPropagation();
          const bounds = event.currentTarget.getBoundingClientRect();
          const visibleX = Math.max(0, Math.min(pageWidth, (event.clientX - bounds.left) / zoomScale));
          const visibleY = Math.max(0, Math.min(pageHeight, (event.clientY - bounds.top) / zoomScale));
          const id = `redact-${page.page_id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          redactionStartRef.current = { x: visibleX, y: visibleY, id };
          const draft = { id, pageId: page.page_id, page: pageIndex + 1, rect: { x: visibleX, y: visibleY, width: 1, height: 1 } };
          redactionDraftRef.current = draft;
          setRedactionDraft(draft);
          event.currentTarget.setPointerCapture(event.pointerId);
          return;
        }
        if (!markupAction || !onMarkupBoxChange || isPanning || redactActive) return;
        if (event.button !== 0) return;
        event.preventDefault();
        event.stopPropagation();
        const bounds = event.currentTarget.getBoundingClientRect();
        const visibleX = Math.max(0, Math.min(pageWidth, (event.clientX - bounds.left) / zoomScale));
        const visibleY = Math.max(0, Math.min(pageHeight, (event.clientY - bounds.top) / zoomScale));
        const id = `markup-${page.page_id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        markupStartRef.current = { x: visibleX, y: visibleY, id };
        onMarkupInteractionStart?.();
        const box = mapVisibleMarkupRectToWorker(page, pageIndex + 1, { x: visibleX, y: visibleY, width: 1, height: 1 }, markupColor, id);
        if (box) onMarkupBoxChange(box);
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (cropDragRef.current) {
          event.preventDefault();
          event.stopPropagation();
          updateCropFromPointer(event);
          return;
        }
        const redactionStart = redactionStartRef.current;
        if (redactionStart && redactActive) {
          event.preventDefault();
          event.stopPropagation();
          const bounds = event.currentTarget.getBoundingClientRect();
          const currentX = Math.max(0, Math.min(pageWidth, (event.clientX - bounds.left) / zoomScale));
          const currentY = Math.max(0, Math.min(pageHeight, (event.clientY - bounds.top) / zoomScale));
          const draft = {
            id: redactionStart.id,
            pageId: page.page_id,
            page: pageIndex + 1,
            rect: { x: Math.min(redactionStart.x, currentX), y: Math.min(redactionStart.y, currentY), width: Math.abs(currentX - redactionStart.x), height: Math.abs(currentY - redactionStart.y) },
          };
          redactionDraftRef.current = draft;
          setRedactionDraft(draft);
          return;
        }
        const start = markupStartRef.current;
        if (!start || !markupAction || !onMarkupBoxChange) return;
        event.preventDefault();
        event.stopPropagation();
        const bounds = event.currentTarget.getBoundingClientRect();
        const currentX = Math.max(0, Math.min(pageWidth, (event.clientX - bounds.left) / zoomScale));
        const currentY = Math.max(0, Math.min(pageHeight, (event.clientY - bounds.top) / zoomScale));
        const visible = { x: Math.min(start.x, currentX), y: Math.min(start.y, currentY), width: Math.abs(currentX - start.x), height: Math.abs(currentY - start.y) };
        const box = mapVisibleMarkupRectToWorker(page, pageIndex + 1, visible, markupColor, start.id);
        if (box) onMarkupBoxChange(box);
      }}
      onPointerUp={(event) => {
        if (cropDragRef.current) {
          finishCropDrag(event);
          return;
        }
        const redactionStart = redactionStartRef.current;
        if (redactionStart) {
          event.preventDefault();
          event.stopPropagation();
          const draft = redactionDraftRef.current;
          redactionStartRef.current = null;
          redactionDraftRef.current = null;
          setRedactionDraft(null);
          if (draft && draft.rect.width > 2 && draft.rect.height > 2) onRedactionBoxAdd?.(draft);
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          return;
        }
        if (markupStartRef.current) {
          event.stopPropagation();
          markupStartRef.current = null;
          onMarkupInteractionEnd?.();
          if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
        }
      }}
      onPointerCancel={(event) => {
        if (cropDragRef.current) finishCropDrag(event);
        redactionStartRef.current = null;
        redactionDraftRef.current = null;
        setRedactionDraft(null);
        markupStartRef.current = null;
      }}
      onLostPointerCapture={() => { cropDragRef.current = null; redactionStartRef.current = null; redactionDraftRef.current = null; setRedactionDraft(null); }}
    >
      {/* Page Header Indicator */}
      <div className="studio-v2-page-label">
        <span>Page {pageIndex + 1}</span>
        {page.rotation > 0 && <span>{page.rotation}°</span>}
      </div>

      {/* Rendered Tile Image Surface */}
      {imageUrl && !hasError && (
        <img
          src={imageUrl}
          alt={`Page ${pageIndex + 1}`}
          className="w-full h-full object-contain rounded-[2px]"
          draggable={false}
        />
      )}

      {visibleOverlayDrafts.map(({ overlay, draft }) => {
        const selected = selectedOverlayId === overlay.id;
        const textEditing = editingTextOverlayId === overlay.id;
        const visibleRect = clampStudioV2Rect(
          canonicalStudioV2OverlayToVisibleRect(overlayPageGeometry, [draft.rect.x, draft.rect.y, draft.rect.width, draft.rect.height]),
          { width: pageWidth, height: pageHeight },
          1,
        );
        return (
          <StudioV2InteractiveOverlay
            key={overlay.id}
            overlayId={overlay.id}
            label={overlay.type === "signature" ? "Signature overlay" : `Text overlay ${overlay.text ?? ""}`}
            rect={visibleRect}
            bounds={{ width: pageWidth, height: pageHeight }}
            zoomScale={zoomScale}
            selected={selected}
            resizeEnabled={overlay.type === "signature"}
            resizeHandles={overlay.type === "signature" ? ["north-west", "north-east", "south-west", "south-east"] : undefined}
            aspectRatio={overlay.type === "signature" ? draft.rect.width / Math.max(draft.rect.height, 1) : undefined}
            onSelect={() => onSelectOverlay?.(overlay.id)}
            onDoubleClick={overlay.type === "text" ? () => setEditingTextOverlayId(overlay.id) : undefined}
            onDraftChange={(rect) => updateOverlayDraft(draft, rect)}
            onCommit={(rect) => {
              const [x, y, width, height] = visibleStudioV2RectToCanonicalOverlay(overlayPageGeometry, rect);
              const next = { ...draft, rect: { x, y, width, height } };
              onOverlayDraftChange?.(next);
              return onOverlayCommit?.(next);
            }}
          >
            {overlay.type === "signature" ? (
              <div
                className={`h-full w-full rounded-[var(--radius-press)] border bg-[var(--page-overlay-fill)] ${selected ? "border-[var(--page-overlay)]" : "border-transparent hover:border-[var(--page-overlay)]"}`}
                aria-hidden="true"
              />
            ) : textEditing ? (
              <textarea
                autoFocus
                value={draft.text ?? overlay.text ?? ""}
                aria-label="Edit selected text inline"
                data-testid={`studio-inline-text-${overlay.id}`}
                className="h-full w-full resize-none overflow-hidden rounded-[var(--radius-press)] border border-[var(--page-overlay)] bg-[var(--page-paper)] p-1 outline-none"
                style={{ fontFamily: "Helvetica, Arial, sans-serif", fontSize: `${(draft.fontSize ?? 24) * zoomScale}px`, lineHeight: 1.2, color: draft.color ?? "#000000" }}
                onPointerDown={(event) => event.stopPropagation()}
                onChange={(event) => onOverlayDraftChange?.({ ...draft, text: event.target.value })}
                onBlur={(event) => {
                  setEditingTextOverlayId(null);
                  void onOverlayCommit?.({ ...draft, text: event.currentTarget.value });
                }}
              />
            ) : (
              <div
                className="h-full w-full overflow-hidden rounded-[var(--radius-press)] px-1"
                aria-hidden="true"
                style={{ fontFamily: "Helvetica, Arial, sans-serif", fontSize: `${(draft.fontSize ?? 24) * zoomScale}px`, lineHeight: 1.2, color: draft.color ?? "#000000", whiteSpace: "pre" }}
              >
                {draft.text ?? overlay.text ?? ""}
              </div>
            )}
          </StudioV2InteractiveOverlay>
        );
      })}

      {markupBoxes.filter((box) => box.page === pageIndex + 1).map((box) => {
        const visible = mapWorkerMarkupBoxToVisible(page, box);
        return (
          <div
            key={box.id}
            data-testid={`studio-markup-box-${box.id}`}
            className="pointer-events-none absolute z-20 border-2 border-[var(--page-overlay)] bg-[var(--page-overlay-fill)]"
            style={{ left: `${visible.x * zoomScale}px`, top: `${visible.y * zoomScale}px`, width: `${visible.width * zoomScale}px`, height: `${visible.height * zoomScale}px` }}
          />
        );
      })}

      {redactionBoxes.filter((box) => box.pageId === page.page_id).map((box) => (
        <div
          key={box.id}
          data-testid={`studio-redaction-box-${box.id}`}
          role="img"
          aria-label={`Pending permanent redaction region on page ${box.page}`}
          className="pointer-events-none absolute z-24 border-2 border-[var(--page-overlay)] bg-[var(--page-overlay-fill)]"
          style={{ left: `${box.rect.x * zoomScale}px`, top: `${box.rect.y * zoomScale}px`, width: `${box.rect.width * zoomScale}px`, height: `${box.rect.height * zoomScale}px` }}
        />
      ))}
      {redactionDraft && redactionDraft.pageId === page.page_id && (
        <div
          data-testid="studio-redaction-draft"
          role="img"
          aria-label={`Pending permanent redaction region on page ${redactionDraft.page}`}
          className="pointer-events-none absolute z-24 border-2 border-dashed border-[var(--page-overlay)] bg-[var(--page-overlay-fill)]"
          style={{ left: `${redactionDraft.rect.x * zoomScale}px`, top: `${redactionDraft.rect.y * zoomScale}px`, width: `${redactionDraft.rect.width * zoomScale}px`, height: `${redactionDraft.rect.height * zoomScale}px` }}
        />
      )}

      {cropActive && cropRect && (
        <div
          data-testid={`studio-crop-overlay-${page.page_id}`}
          role="group"
          aria-label="Crop rectangle"
          className="absolute z-25 border-2 border-[var(--page-overlay)] bg-[var(--page-overlay-fill)] shadow-[0_0_0_9999px_color-mix(in_srgb,var(--page-overlay-ink)_42%,transparent)] cursor-move"
          style={{ left: `${cropRect.x * zoomScale}px`, top: `${cropRect.y * zoomScale}px`, width: `${cropRect.width * zoomScale}px`, height: `${cropRect.height * zoomScale}px` }}
          onPointerDown={(event) => beginCropDrag(event, "move")}
          onPointerMove={updateCropFromPointer}
          onPointerUp={finishCropDrag}
          onPointerCancel={finishCropDrag}
          onLostPointerCapture={() => { cropDragRef.current = null; }}
          onClick={(event) => event.stopPropagation()}
        >
          {cropHandle("north-west", "Resize crop top left", "-left-2 -top-2 h-4 w-4 cursor-nwse-resize rounded-[var(--radius-press)]")}
          {cropHandle("north", "Resize crop top edge", "left-1/2 -top-2 h-4 w-8 -translate-x-1/2 cursor-ns-resize rounded-[var(--radius-press)]")}
          {cropHandle("north-east", "Resize crop top right", "-right-2 -top-2 h-4 w-4 cursor-nesw-resize rounded-[var(--radius-press)]")}
          {cropHandle("west", "Resize crop left edge", "-left-2 top-1/2 h-8 w-4 -translate-y-1/2 cursor-ew-resize rounded-[var(--radius-press)]")}
          {cropHandle("east", "Resize crop right edge", "-right-2 top-1/2 h-8 w-4 -translate-y-1/2 cursor-ew-resize rounded-[var(--radius-press)]")}
          {cropHandle("south-west", "Resize crop bottom left", "-bottom-2 -left-2 h-4 w-4 cursor-nesw-resize rounded-[var(--radius-press)]")}
          {cropHandle("south", "Resize crop bottom edge", "-bottom-2 left-1/2 h-4 w-8 -translate-x-1/2 cursor-ns-resize rounded-[var(--radius-press)]")}
          {cropHandle("south-east", "Resize crop bottom right", "-bottom-2 -right-2 h-4 w-4 cursor-nwse-resize rounded-[var(--radius-press)]")}
        </div>
      )}

      {/* Loading Skeleton */}
      {isLoading && (
        <div className="absolute inset-0 bg-[var(--page-paper)] flex flex-col items-center justify-center gap-2 text-[var(--page-overlay-ink)]">
          <Loader2 className="w-5 h-5 animate-spin text-[var(--page-overlay)]" />
          <span className="text-[11px] font-mono">Rasterizing page...</span>
        </div>
      )}

      {/* Error Fallback with Retry */}
      {hasError && (
        <div className="absolute inset-0 bg-[var(--page-paper)] border-l-2 border-[var(--page-overlay)] flex flex-col items-center justify-center gap-2 p-4 text-center">
          <AlertTriangle className="w-6 h-6 text-[var(--page-overlay)]" />
          <span role="alert" className="text-xs text-[var(--page-overlay-ink)] font-medium">
            {previewError || "Failed to render page preview"}
          </span>
          <button
            onClick={(e) => {
              e.stopPropagation();
              loadTile();
            }}
            className="flex items-center gap-1.5 bg-[var(--surface)] border border-[var(--outline)] text-xs text-[var(--muted)] hover:text-[var(--foreground)] px-2.5 py-1 rounded-[var(--radius-press)] mt-1"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
        </div>
      )}
    </div>
  );
};

interface StudioV2CanvasProps {
  sessionId?: string | null;
  versionId?: string | null;
  previewVersionByPageId?: Record<string, string>;
  vdm?: StudioVDMDTO | null;
  selectedPageId?: string | null;
  scrollToPageId?: string | null;
  onPageScrollComplete?: (pageId: string) => void;
  onVisiblePageChange?: (pageId: string) => void;
  zoomScale: number;
  isPanning: boolean;
  onSelectPage?: (pageId: string) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFitToScreen: () => void;
  onTogglePan: () => void;
  markupAction?: StudioMarkupAction | null;
  markupColor?: string;
  markupBoxes?: StudioMarkupBox[];
  onMarkupBoxChange?: (box: StudioMarkupBox) => void;
  onMarkupInteractionStart?: () => void;
  onMarkupInteractionEnd?: () => void;
  redactActive?: boolean;
  redactionBoxes?: StudioV2RedactionDraftBox[];
  onRedactionBoxAdd?: (box: StudioV2RedactionDraftBox) => void;
  cropActive?: boolean;
  cropDraft?: number[] | null;
  onCropDraftChange?: (cropBox: number[]) => void;
  selectedOverlayId?: string | null;
  overlayDraft?: StudioV2OverlayDraft | null;
  onSelectOverlay?: (overlayId: string | null) => void;
  onOverlayDraftChange?: (draft: StudioV2OverlayDraft) => void;
  onOverlayCommit?: (draft: StudioV2OverlayDraft) => void | Promise<void>;
}

export const StudioV2Canvas: React.FC<StudioV2CanvasProps> = ({
  sessionId,
  versionId,
  previewVersionByPageId,
  vdm,
  selectedPageId,
  scrollToPageId,
  onPageScrollComplete,
  onVisiblePageChange,
  zoomScale,
  isPanning,
  onSelectPage,
  onZoomIn,
  onZoomOut,
  onFitToScreen,
  onTogglePan,
  markupAction = null,
  markupColor = "#FFFF00",
  markupBoxes = [],
  onMarkupBoxChange,
  onMarkupInteractionStart,
  onMarkupInteractionEnd,
  redactActive = false,
  redactionBoxes = [],
  onRedactionBoxAdd,
  cropActive = false,
  cropDraft = null,
  onCropDraftChange,
  selectedOverlayId = null,
  overlayDraft = null,
  onSelectOverlay,
  onOverlayDraftChange,
  onOverlayCommit,
}) => {
  const pages: VDMPageDescriptorDTO[] = vdm?.pages && vdm.pages.length > 0
    ? vdm.pages
    : [
        {
          page_id: "default_page_1",
          source_page_number: 1,
          is_blank: true,
          rotation: 0,
          overlays: [],
        },
      ];

  const viewportRef = useRef<HTMLDivElement>(null);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const isDraggingRef = useRef<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const previousPageIdsRef = useRef<readonly string[] | null>(null);
  useLayoutEffect(() => {
    const nextPageIds = vdm?.pages.map((page) => page.page_id) ?? [];
    const target = pageToKeepVisibleAfterLayoutChange(
      previousPageIdsRef.current, nextPageIds, selectedPageId ?? null,
    );
    previousPageIdsRef.current = nextPageIds;
    if (!target) return;
    // Recenter before passive visibility observers run. Ordinary user scrolling
    // does not change page order and must remain free to update selection.
    const page = Array.from(viewportRef.current?.querySelectorAll<HTMLElement>("[data-page-id]") ?? [])
      .find((element) => element.dataset.pageId === target);
    page?.scrollIntoView({ block: "center", inline: "nearest", behavior: "auto" });
  }, [selectedPageId, vdm?.pages]);

  const reportVisiblePage = useCallback(() => {
    const viewport = viewportRef.current;
    if (!viewport || !onVisiblePageChange) return;

    const viewportBounds = viewport.getBoundingClientRect();
    const viewportCenter = viewportBounds.top + viewportBounds.height / 2;
    const visiblePages = Array.from(viewport.querySelectorAll<HTMLElement>("[data-page-id]"))
      .map((element) => {
        const bounds = element.getBoundingClientRect();
        const overlap = Math.max(
          0,
          Math.min(bounds.bottom, viewportBounds.bottom) - Math.max(bounds.top, viewportBounds.top),
        );
        return {
          pageId: element.dataset.pageId,
          overlap,
          centerDistance: Math.abs((bounds.top + bounds.bottom) / 2 - viewportCenter),
        };
      })
      .filter((page): page is { pageId: string; overlap: number; centerDistance: number } => Boolean(page.pageId));

    const pageId = mostVisibleStudioPage(visiblePages);
    if (pageId) onVisiblePageChange(pageId);
  }, [onVisiblePageChange]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(reportVisiblePage);
    const settleTimer = window.setTimeout(reportVisiblePage, 150);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
    };
  }, [reportVisiblePage, vdm?.pages]);

  useEffect(() => {
    if (!scrollToPageId) return;
    const viewport = viewportRef.current;
    if (!viewport) {
      onPageScrollComplete?.(scrollToPageId);
      return;
    }
    const page = Array.from(viewport.querySelectorAll<HTMLElement>("[data-page-id]")).find(
      (element) => element.dataset.pageId === scrollToPageId,
    );
    if (!page) {
      onPageScrollComplete?.(scrollToPageId);
      return;
    }

    try {
      page.scrollIntoView({ block: "center", inline: "nearest", behavior: "auto" });
    } catch {
      onPageScrollComplete?.(scrollToPageId);
      return;
    }
    const frame = window.requestAnimationFrame(() => {
      const currentTarget = Array.from(viewport.querySelectorAll<HTMLElement>("[data-page-id]")).find(
        (element) => element.dataset.pageId === scrollToPageId,
      );
      if (!currentTarget) {
        onPageScrollComplete?.(scrollToPageId);
        return;
      }
      onVisiblePageChange?.(scrollToPageId);
    });
    const settleTimer = window.setTimeout(() => {
      const settledPage = Array.from(viewport.querySelectorAll<HTMLElement>("[data-page-id]")).find(
        (element) => element.dataset.pageId === scrollToPageId,
      );
      if (!settledPage) {
        onPageScrollComplete?.(scrollToPageId);
        return;
      }
      try {
        settledPage.scrollIntoView({ block: "center", inline: "nearest", behavior: "auto" });
      } catch {
        onPageScrollComplete?.(scrollToPageId);
        return;
      }
      onVisiblePageChange?.(scrollToPageId);
      onPageScrollComplete?.(scrollToPageId);
    }, 180);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(settleTimer);
    };
  }, [onPageScrollComplete, onVisiblePageChange, pages, scrollToPageId]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isPanning || e.button === 1) {
      isDraggingRef.current = true;
      dragStartRef.current = {
        x: e.clientX - panOffset.x,
        y: e.clientY - panOffset.y,
      };
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDraggingRef.current) {
      setPanOffset({
        x: e.clientX - dragStartRef.current.x,
        y: e.clientY - dragStartRef.current.y,
      });
    }
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
  };

  return (
    <div
      className="studio-v2-canvas-shell"
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Center Multi-Page Canvas Viewport */}
      <div
        ref={viewportRef}
        className={`studio-v2-canvas ${
          isPanning ? "cursor-grab active:cursor-grabbing" : "cursor-default"
        }`}
        onScroll={reportVisiblePage}
        style={{
          transform: `translate(${panOffset.x}px, ${panOffset.y}px)`,
        }}
      >
        <div className="studio-v2-canvas-intro">
          <span><strong>{pages.length}-page document</strong> · Select a page or overlay</span>
          <span>Page {Math.max(1, pages.findIndex((page) => page.page_id === selectedPageId) + 1)} of {pages.length}</span>
          <span className="studio-v2-canvas-page-jump">
            <button type="button" aria-label="Previous page" disabled={pages.findIndex((page) => page.page_id === selectedPageId) <= 0} onClick={() => { const index = pages.findIndex((page) => page.page_id === selectedPageId); if (index > 0) onSelectPage?.(pages[index - 1].page_id); }}><ChevronLeft size={14}/></button>
            <select aria-label="Jump to page" value={selectedPageId ?? ""} onChange={(event) => onSelectPage?.(event.target.value)}>{pages.map((page, index) => <option key={page.page_id} value={page.page_id}>Page {index + 1} · {index + 1} of {pages.length}</option>)}</select>
            <button type="button" aria-label="Next page" disabled={pages.findIndex((page) => page.page_id === selectedPageId) >= pages.length - 1} onClick={() => { const index = pages.findIndex((page) => page.page_id === selectedPageId); if (index >= 0 && index < pages.length - 1) onSelectPage?.(pages[index + 1].page_id); }}><ChevronRight size={14}/></button>
          </span>
        </div>
        {pages.map((page, index) => (
          <PageTileRenderer
            key={page.page_id}
            sessionId={sessionId || ""}
            versionId={versionId || ""}
            previewVersionId={previewVersionByPageId?.[page.page_id]}
            page={page}
            pageIndex={index}
            zoomScale={zoomScale}
            isSelected={selectedPageId === page.page_id}
            onSelect={() => onSelectPage && onSelectPage(page.page_id)}
            isPanning={isPanning}
            markupAction={markupAction}
            markupColor={markupColor}
            markupBoxes={markupBoxes}
            onMarkupBoxChange={onMarkupBoxChange}
            onMarkupInteractionStart={onMarkupInteractionStart}
            onMarkupInteractionEnd={onMarkupInteractionEnd}
            redactActive={redactActive}
            redactionBoxes={redactionBoxes}
            onRedactionBoxAdd={onRedactionBoxAdd}
            cropActive={cropActive && selectedPageId === page.page_id && !selectedOverlayId && !redactActive}
            cropDraft={cropDraft}
            onCropDraftChange={onCropDraftChange}
            selectedOverlayId={selectedOverlayId}
            overlayDraft={overlayDraft}
            onSelectOverlay={onSelectOverlay}
            onOverlayDraftChange={onOverlayDraftChange}
            onOverlayCommit={onOverlayCommit}
          />
        ))}
      </div>

      {/* Bottom Floating Canvas Toolbar (Zoom & Navigation) */}
      <div className="studio-v2-zoom-dock">
        <button
          onClick={onTogglePan}
          className={`p-1.5 rounded-[var(--radius-press)] border transition-colors ${
            isPanning
              ? "border-[var(--ink)] bg-[var(--foreground)] text-[var(--background)]"
              : "border-transparent text-[var(--muted)] hover:border-[var(--outline-strong)] hover:text-[var(--foreground)] hover:bg-[var(--container)]"
          }`}
          aria-label="Pan tool"
          title="Pan tool (drag canvas)"
        >
          <Hand className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-[var(--outline)] mx-1" />

        <button
          onClick={onZoomOut}
          className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--container)] rounded-[var(--radius-press)] transition-colors"
          aria-label="Zoom out"
          title="Zoom out"
        >
          <Minus className="w-4 h-4" />
        </button>

        <button
          onClick={onFitToScreen}
          className="px-2 py-1 text-xs font-mono text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--container)] rounded-[var(--radius-press)] transition-colors"
          aria-label="Fit to screen"
          title="Reset zoom to 90%"
        >
          {Math.round(zoomScale * 100)}%
        </button>

        <button
          onClick={onZoomIn}
          className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--container)] rounded-[var(--radius-press)] transition-colors"
          aria-label="Zoom in"
          title="Zoom in"
        >
          <Plus className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-[var(--outline)] mx-1" />

        <button
          onClick={onFitToScreen}
          className="p-1.5 text-[var(--muted)] hover:text-[var(--foreground)] hover:bg-[var(--container)] rounded-[var(--radius-press)] transition-colors"
          aria-label="Fit to screen"
          title="Fit to screen"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
