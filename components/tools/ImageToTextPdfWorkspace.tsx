"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { useRouter } from "next/navigation";
import {
    ShieldCheck,
    Trash2,
    ArrowUp,
    ArrowDown,
    UploadCloud,
    FileType,
    Loader2,
    Image as ImageIcon,
    SlidersHorizontal,
    Languages,
    Search,
    ChevronDown,
    Check,
    XCircle,
} from "lucide-react";
import { getBaseUrl, resolveDownloadUrl } from "@/lib/api";
import { handleClientError } from "@/lib/errorHandler";
import { notify } from "@/lib/notify";
import { useAuth } from "@/context/AuthContext";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import PdfActionButton from "@/components/pdf/PdfActionButton";
import { PdfProgressTracker } from "@/components/pdf/PdfProgressTracker";
import PdfToolHero from "@/components/pdf/PdfToolHero";
import { useAsyncTask } from "@/hooks/useAsyncTask";
import { getOCRLanguages, type OCRLanguage } from "@/lib/ocr";
import { addStoredTask } from "@/lib/taskStorage";
import { validateReadablePdfBlob } from "@/lib/security/validateReadablePdfBlob";
import {
    createStoragePrefix,
    createUploadSessionId,
    uploadFilesToR2,
} from "@/lib/r2";

import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
interface ExtendedFile extends File {
    initialBatch?: File[];
    targetUrl?: string;
}

interface ImageItem {
    id: string;
    file: File;
    previewUrl: string;
}

type SortMode = "none" | "name-asc" | "name-desc" | "size-asc" | "size-desc";

const AUTO_LANGUAGE: OCRLanguage = { code: "auto", name: "Auto detect" };

const RECOMMENDED_LANGUAGE_CODES = [
    "auto",
    "eng",
    "sin",
    "tam",
    "hin",
    "spa",
    "fra",
    "deu",
    "por",
    "ita",
    "jpn",
    "kor",
    "ara",
    "chi_sim",
    "chi_tra",
    "rus",
    "vie",
    "tha",
    "ukr",
];

const OCR_JOB_ENDPOINT = `${getBaseUrl()}/api/ocr/jobs`;

function isSupportedImage(file: File) {
    const type = file.type.toLowerCase();
    return (
        type.startsWith("image/jpeg") ||
        type.startsWith("image/jpg") ||
        type.startsWith("image/png") ||
        type.startsWith("image/webp")
    );
}

function createImageItem(file: File): ImageItem {
    return {
        id: Math.random().toString(36).substring(2, 10),
        file,
        previewUrl: URL.createObjectURL(file),
    };
}

function revokeImageItems(items: ImageItem[]) {
    items.forEach((item) => URL.revokeObjectURL(item.previewUrl));
}

function compareByName(a: ImageItem, b: ImageItem) {
    return a.file.name.localeCompare(b.file.name, undefined, {
        numeric: true,
        sensitivity: "base",
    });
}

function compareBySize(a: ImageItem, b: ImageItem) {
    return a.file.size - b.file.size;
}

function sortItems(items: ImageItem[], mode: SortMode) {
    const next = [...items];

    switch (mode) {
        case "name-asc":
            next.sort(compareByName);
            break;
        case "name-desc":
            next.sort((a, b) => compareByName(b, a));
            break;
        case "size-asc":
            next.sort(compareBySize);
            break;
        case "size-desc":
            next.sort((a, b) => compareBySize(b, a));
            break;
        case "none":
        default:
            break;
    }

    return next;
}

function formatBytes(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function ImageToTextPdfWorkspace() {
    const { requireAuth, isLoggedIn, isLoading: authLoading, openAuthModal } = useAuth();
    // Image uploads use account-scoped upload URLs, so a guest session cannot upload here.
    const signInRequired = !authLoading && !isLoggedIn;
    const router = useRouter();
    const { toolId, file, setFile, setDownloadData } = useSharedTool();

    const [images, setImages] = useState<ImageItem[]>([]);
    const [isProcessingLocal, setIsProcessingLocal] = useState(false);
    const [isValidatingResult, setIsValidatingResult] = useState(false);
    const [success, setSuccess] = useState(false);
    const [isUploadingR2, setIsUploadingR2] = useState(false);
    const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number } | null>(null);
    const [isCancellingUpload, setIsCancellingUpload] = useState(false);
    const [sortMode, setSortMode] = useState<SortMode>("none");
    const operationGenerationRef = useRef(0);
    const activeTaskOperationRef = useRef<{ generation: number; taskId: string } | null>(null);
    const resultDownloadControllerRef = useRef<AbortController | null>(null);
    const submissionPendingRef = useRef(false);
    const mountedRef = useRef(true);
    const uploadAbortControllerRef = useRef<AbortController | null>(null);
    const invalidateOperationRef = useRef<() => number>(() => 0);
    const failTaskResultRef = useRef<((taskId: string, message: string) => void) | null>(null);

    const handleTaskComplete = async (downloadUrl: string, completedTaskId: string) => {
        const operation = activeTaskOperationRef.current;
        if (
            !mountedRef.current ||
            !operation ||
            operation.taskId !== completedTaskId ||
            operation.generation !== operationGenerationRef.current
        ) {
            return;
        }

        setIsValidatingResult(true);
        resultDownloadControllerRef.current?.abort();
        const controller = new AbortController();
        resultDownloadControllerRef.current = controller;

        try {
            const response = await fetch(resolveDownloadUrl(downloadUrl), {
                credentials: "include",
                signal: controller.signal,
            });
            if (!response.ok) throw new Error("The completed task artifact is unavailable.");

            const responseBlob = await response.blob();
            await validateReadablePdfBlob(responseBlob, controller.signal);

            const currentOperation = activeTaskOperationRef.current;
            if (
                controller.signal.aborted ||
                !mountedRef.current ||
                currentOperation?.taskId !== completedTaskId ||
                currentOperation.generation !== operation.generation ||
                operationGenerationRef.current !== operation.generation
            ) {
                return;
            }

            setDownloadData({
                blob: responseBlob,
                fileName: "ocr-extracted-text.pdf",
            });

            setIsValidatingResult(false);
            setSuccess(true);
            setIsProcessingLocal(false);
            router.push(`/${toolId}/download`);
        } catch {
            if (controller.signal.aborted || !mountedRef.current) return;
            const currentOperation = activeTaskOperationRef.current;
            if (
                currentOperation?.taskId !== completedTaskId ||
                currentOperation.generation !== operation.generation ||
                operationGenerationRef.current !== operation.generation
            ) {
                return;
            }
            const message = "The completed task did not provide a valid, readable PDF. Please retry.";
            failTaskResultRef.current?.(completedTaskId, message);
            notify(message, "error");
            setSuccess(false);
            setIsProcessingLocal(false);
        } finally {
            if (mountedRef.current) setIsValidatingResult(false);
            if (resultDownloadControllerRef.current === controller) {
                resultDownloadControllerRef.current = null;
            }
        }
    };

    const {
        taskId,
        status: taskStatus,
        progress,
        error: taskError,
        isSubmitting,
        isCancelling,
        canRestart,
        submitTask,
        cancelTask,
        restartTask,
        resetTask,
        registerSubmission,
        setTaskId,
        setStatus,
        failTaskResult,
    } = useAsyncTask("image-to-text-pdf", handleTaskComplete);

    useEffect(() => {
        failTaskResultRef.current = failTaskResult;
    }, [failTaskResult]);

    const invalidateCurrentOperation = () => {
        operationGenerationRef.current += 1;
        activeTaskOperationRef.current = null;
        resultDownloadControllerRef.current?.abort();
        resultDownloadControllerRef.current = null;
        uploadAbortControllerRef.current?.abort();
        submissionPendingRef.current = false;
        resetTask();
        setDownloadData(null);
        setSuccess(false);
        setIsValidatingResult(false);
        setIsProcessingLocal(false);
        setIsUploadingR2(false);
        setIsCancellingUpload(false);
        setUploadProgress(null);
        return operationGenerationRef.current;
    };
    useEffect(() => {
        invalidateOperationRef.current = invalidateCurrentOperation;
    });
    // Unmount invalidates callbacks and aborts active network work. A validated
    // result already published to the shared layout remains available.
    useEffect(() => {
        mountedRef.current = true;
        return () => {
            mountedRef.current = false;
            operationGenerationRef.current += 1;
            activeTaskOperationRef.current = null;
            resultDownloadControllerRef.current?.abort();
            resultDownloadControllerRef.current = null;
            if (uploadAbortControllerRef.current) {
                uploadAbortControllerRef.current.abort();
                uploadAbortControllerRef.current = null;
            }
        };
    }, []);

    const cancelUpload = () => {
        if (!uploadAbortControllerRef.current || isCancellingUpload) return;
        setIsCancellingUpload(true);
        uploadAbortControllerRef.current.abort();
    };

    const isProcessing = isProcessingLocal || isValidatingResult || isSubmitting || isUploadingR2 || taskStatus === "PENDING" || taskStatus === "PROCESSING";

    const handleConversion = async () => {
        if (!canProcess || submissionPendingRef.current) return;
        if (signInRequired) {
            openAuthModal("login");
            return;
        }
        const targetImages = [...images];
        if (targetImages.length === 0) return;
        const nextLang = lang.trim() || defaultLang || "auto";
        const operationGeneration = invalidateCurrentOperation();
        submissionPendingRef.current = true;

        requireAuth(async () => {
            if (
                !mountedRef.current ||
                operationGeneration !== operationGenerationRef.current
            ) {
                return;
            }

            const controller = new AbortController();
            uploadAbortControllerRef.current = controller;

            try {
                setIsProcessingLocal(true);
                setIsUploadingR2(true);
                setIsCancellingUpload(false);
                setUploadProgress({ current: 0, total: targetImages.length });
                setSuccess(false);

                const imageFiles = targetImages.map((item) => item.file);

                const submitFn = async () => {
                    const sessionId = createUploadSessionId();
                    const prefix = createStoragePrefix({
                        toolId,
                        purpose: "image_to_text_pdf",
                        sessionId,
                    });

                    const uploaded = await uploadFilesToR2(imageFiles, {
                        purpose: "image_to_text_pdf",
                        prefix,
                        credentials: "include",
                        signal: controller.signal,
                        onProgress: (completed, total) => {
                            setUploadProgress({ current: completed, total });
                        },
                    });

                    if (controller.signal.aborted) {
                        throw new DOMException("Upload cancelled", "AbortError");
                    }

                    if (operationGeneration !== operationGenerationRef.current) return null;

                    setIsUploadingR2(false);

                    const jobResponse = await fetch(OCR_JOB_ENDPOINT, {
                        method: "POST",
                        credentials: "include",
                        signal: controller.signal,
                        headers: {
                            "Content-Type": "application/json",
                        },
                        body: JSON.stringify({
                            tool: "image_to_text_pdf",
                            lang: nextLang,
                            sessionId,
                            files: uploaded.map((item) => ({
                                key: item.key,
                                name: item.name,
                                size: item.size,
                                type: item.type,
                            })),
                        }),
                    });

                    if (controller.signal.aborted) {
                        throw new DOMException("Upload cancelled", "AbortError");
                    }
                    if (operationGeneration !== operationGenerationRef.current) return null;

                    if (!jobResponse.ok) {
                        const text = await jobResponse.text().catch(() => "");
                        throw new Error(text || `Failed to create OCR job (${jobResponse.status}).`);
                    }

                    const jobData = await jobResponse.json().catch(() => ({}));
                    const nextTaskId =
                        jobData.taskId || jobData.jobId || jobData.id || jobData.task_id;

                    if (!nextTaskId) {
                        throw new Error("The OCR job response did not include a task id.");
                    }

                    setTaskId(nextTaskId);
                    activeTaskOperationRef.current = {
                        generation: operationGeneration,
                        taskId: nextTaskId,
                    };
                    setStatus("PENDING");
                    addStoredTask(nextTaskId, "image-to-text-pdf", "PENDING");
                    return nextTaskId;
                };

                registerSubmission(submitFn);
                await submitFn();
            } catch (err: any) {
                if (
                    err.name === "AbortError" ||
                    (err instanceof Error && (err.message.includes("aborted") || err.message.includes("cancelled")))
                ) {
                    // Upload cancelled by the user or on unmount; not an error.
                } else {
                    console.error(err);
                    handleClientError(err);
                }
            } finally {
                if (uploadAbortControllerRef.current === controller) {
                    uploadAbortControllerRef.current = null;
                }
                if (mountedRef.current && operationGeneration === operationGenerationRef.current) {
                    submissionPendingRef.current = false;
                    setIsUploadingR2(false);
                    setIsCancellingUpload(false);
                    setUploadProgress(null);
                    setIsProcessingLocal(false);
                }
            }
        });
    };

    const [languages, setLanguages] = useState<OCRLanguage[]>([
        AUTO_LANGUAGE,
        { code: "eng", name: "English" },
    ]);
    const [defaultLang, setDefaultLang] = useState("auto");
    const [lang, setLang] = useState("auto");
    const [isLoadingLanguages, setIsLoadingLanguages] = useState(true);
    const [isLanguageOpen, setIsLanguageOpen] = useState(false);
    const [languageSearch, setLanguageSearch] = useState("");

    const addMoreInputRef = useRef<HTMLInputElement | null>(null);
    const hydratedSourceRef = useRef<{ file: File; files: File[] } | null>(null);
    const languagePickerRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        if (!taskId) return;
        activeTaskOperationRef.current = {
            generation: operationGenerationRef.current,
            taskId,
        };
    }, [taskId]);

    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                setIsLoadingLanguages(true);
                const data = await getOCRLanguages();

                if (cancelled) return;

                const nextLanguages = data.languages?.length
                    ? data.languages
                    : [{ code: "eng", name: "English" }];

                const nextLanguagesWithAuto = [
                    AUTO_LANGUAGE,
                    ...nextLanguages.filter((item) => item.code !== "auto"),
                ];

                setLanguages(nextLanguagesWithAuto);
                setDefaultLang("auto");
                setLang("auto");
            } catch (err) {
                console.error(err);
                if (!cancelled) {
                    setLanguages([
                        AUTO_LANGUAGE,
                        { code: "eng", name: "English" },
                    ]);
                    setDefaultLang("auto");
                    setLang("auto");
                }
            } finally {
                if (!cancelled) setIsLoadingLanguages(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, []);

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

    useEffect(() => {
        if (!file) {
            if (hydratedSourceRef.current) {
                invalidateOperationRef.current();
            }
            setImages((prev) => {
                revokeImageItems(prev);
                return [];
            });
            hydratedSourceRef.current = null;
            setSuccess(false);
            setSortMode("none");
            setLang(defaultLang);
            return;
        }

        const extendedFile = file as ExtendedFile;
        const sourceFiles =
            extendedFile.initialBatch && extendedFile.initialBatch.length > 0
                ? extendedFile.initialBatch
                : [file];

        const previousSource = hydratedSourceRef.current;
        const sameSource =
            previousSource?.file === file &&
            previousSource.files.length === sourceFiles.length &&
            previousSource.files.every((source, index) => source === sourceFiles[index]);

        if (sameSource) return;
        if (previousSource) invalidateOperationRef.current();

        const nextImages = sourceFiles.filter(isSupportedImage).map(createImageItem);

        if (nextImages.length === 0) {
            notify("Please select JPG, PNG, or WebP images from the main upload page.", "warning");
            setImages((prev) => {
                revokeImageItems(prev);
                return [];
            });
            hydratedSourceRef.current = { file, files: sourceFiles };
            return;
        }

        setImages((prev) => {
            revokeImageItems(prev);
            return nextImages;
        });

        hydratedSourceRef.current = { file, files: sourceFiles };
    }, [file, defaultLang]);

    useEffect(() => {
        return () => {
            revokeImageItems(images);
        };
    }, [images]);

    const selectedLanguage = useMemo(() => {
        return (
            languages.find((item) => item.code === lang) ?? {
                code: lang,
                name: lang,
            }
        );
    }, [lang, languages]);

    const recommendedLanguages = useMemo(() => {
        const byCode = new Map(languages.map((item) => [item.code, item]));
        return RECOMMENDED_LANGUAGE_CODES.map((code) => byCode.get(code)).filter(
            (item): item is OCRLanguage => Boolean(item)
        );
    }, [languages]);

    const otherLanguages = useMemo(() => {
        const recommendedSet = new Set(RECOMMENDED_LANGUAGE_CODES);
        return [...languages]
            .filter((item) => !recommendedSet.has(item.code))
            .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));
    }, [languages]);

    const filteredRecommended = useMemo(() => {
        const q = languageSearch.trim().toLowerCase();
        if (!q) return recommendedLanguages;

        return recommendedLanguages.filter(
            (item) =>
                item.name.toLowerCase().includes(q) ||
                item.code.toLowerCase().includes(q)
        );
    }, [languageSearch, recommendedLanguages]);

    const filteredOtherLanguages = useMemo(() => {
        const q = languageSearch.trim().toLowerCase();
        if (!q) return otherLanguages;

        return otherLanguages.filter(
            (item) =>
                item.name.toLowerCase().includes(q) ||
                item.code.toLowerCase().includes(q)
        );
    }, [languageSearch, otherLanguages]);

    const clearAll = () => {
        invalidateCurrentOperation();
        hydratedSourceRef.current = null;
        setImages((prev) => {
            revokeImageItems(prev);
            return [];
        });
        setFile(null);
        setSortMode("none");
        setLang(defaultLang);
        router.push(`/${toolId}`);
    };

    const appendFiles = (incoming: File[]) => {
        if (!incoming || incoming.length === 0) return;

        const validFiles = incoming.filter(isSupportedImage);

        if (validFiles.length === 0) {
            notify("Please upload JPG, PNG, or WebP images.", "warning");
            return;
        }

        invalidateCurrentOperation();
        const newItems = validFiles.map(createImageItem);
        setImages((prev) => [...prev, ...newItems]);
    };

    const handleCompactDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        const dropped = Array.from(e.dataTransfer.files || []);
        appendFiles(dropped);
    };

    const handleCompactInput = (e: ChangeEvent<HTMLInputElement>) => {
        const selected = Array.from(e.target.files || []);
        appendFiles(selected);
        e.target.value = "";
    };

    const removeImage = (id: string) => {
        if (!images.some((item) => item.id === id)) return;
        invalidateCurrentOperation();
        setImages((prev) => {
            const target = prev.find((item) => item.id === id);
            if (target) URL.revokeObjectURL(target.previewUrl);

            const updated = prev.filter((item) => item.id !== id);

            return updated;
        });
    };

    const moveImage = (index: number, direction: "up" | "down") => {
        const targetIndex = direction === "up" ? index - 1 : index + 1;
        if (targetIndex < 0 || targetIndex >= images.length) return;

        invalidateCurrentOperation();
        setImages((prev) => {
            const updated = [...prev];
            const temp = updated[index];
            updated[index] = updated[targetIndex];
            updated[targetIndex] = temp;
            return updated;
        });
        setSortMode("none");
    };

    const applySort = (mode: SortMode) => {
        const sorted = sortItems(images, mode);
        if (sorted.some((item, index) => item.id !== images[index]?.id)) {
            invalidateCurrentOperation();
            setImages(sorted);
        }
        setSortMode(mode);
    };

    const pickLanguage = (code: string) => {
        if (code !== lang) invalidateCurrentOperation();
        setLang(code);
        setIsLanguageOpen(false);
        setLanguageSearch("");
    };

    const canProcess = images.length > 0 && !isProcessing;

    if (!file) return null;

    return (
        <>
            <PdfToolHero
                title="Image to Searchable PDF"
                description="Convert one or more scanned images into a searchable PDF while preserving the original layout, colors, logos, and design."
            />

            <div className="mt-12 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8  w-full">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-5 space-y-6">
                        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-4 space-y-3">
                            <div className="flex items-center gap-2 text-[var(--foreground)]">
                                <ImageIcon size={16} className="text-[var(--primary)]" />
                                <h4 className="text-sm font-medium">Add more images</h4>
                            </div>

                            <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={handleCompactDrop}
                                className="rounded-[var(--radius-press)] border border-dashed border-[var(--outline)] bg-[var(--surface)] p-4"
                            >
                                <p className="text-xs text-[var(--muted)]">
                                    Drop extra JPG, PNG, or WebP files here, or choose them from your device.
                                </p>

                                <div className="mt-3 flex items-center gap-3">
                                    <Button variant="primary" size="sm"
                                        type="button"
                                        onClick={() => addMoreInputRef.current?.click()}
                                    >
                                        <UploadCloud size={14} />
                                        Add images
                                    </Button>

                                    <input
                                        ref={addMoreInputRef}
                                        type="file"
                                        multiple
                                        accept="image/*"
                                        className="hidden"
                                        onChange={handleCompactInput}
                                    />

                                    <span className="text-[11px] text-[var(--muted)]">
                                        You can keep adding files after the main upload.
                                    </span>
                                </div>
                            </div>

                            <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-3">
                                <div className="flex items-center gap-2 mb-3 text-[var(--foreground)]">
                                    <SlidersHorizontal size={14} className="text-[var(--primary)]" />
                                    <h4 className="text-sm font-medium">Sort images</h4>
                                </div>

                                <Select
                                    value={sortMode}
                                    onChange={(e) => applySort(e.target.value as SortMode)}
                                >
                                    <option value="none">No sorting</option>
                                    <option value="name-asc">Name A → Z</option>
                                    <option value="name-desc">Name Z → A</option>
                                    <option value="size-asc">Size small → large</option>
                                    <option value="size-desc">Size large → small</option>
                                </Select>

                                <p className="mt-2 text-[11px] leading-5 text-[var(--muted)]">
                                    Sorting changes the order used to build the searchable PDF.
                                </p>
                            </div>

                            <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-3">
                                <div className="flex items-center gap-2 mb-3 text-[var(--foreground)]">
                                    <Languages size={14} className="text-[var(--primary)]" />
                                    <h4 className="text-sm font-medium">OCR language</h4>
                                </div>

                                <div ref={languagePickerRef} className="relative">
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
                                                    <Search
                                                        size={14}
                                                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                                                    />
                                                    <Input
                                                        value={languageSearch}
                                                        onChange={(e) => setLanguageSearch(e.target.value)}
                                                        placeholder="Search language..."
                                                        autoComplete="off"
                                                    />
                                                </div>
                                            </div>

                                            <div className="max-h-72 overflow-y-auto p-2">
                                                {!languageSearch.trim() && filteredRecommended.length > 0 && (
                                                    <div className="mb-2">
                                                        <div className="px-2 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                                                            Recommended
                                                        </div>
                                                        <div className="space-y-1">
                                                            {filteredRecommended.map((item) => {
                                                                const active = item.code === lang;
                                                                return (
                                                                    <button
                                                                        key={item.code}
                                                                        type="button"
                                                                        onClick={() => pickLanguage(item.code)}
                                                                        className={`flex w-full items-center justify-between gap-3 rounded-[var(--radius-press)] px-3 py-2 text-left transition ${
                                                                            active
                                                                                ? "bg-[var(--container)] text-[var(--foreground)]"
                                                                                : "hover:bg-[var(--background)]"
                                                                        }`}
                                                                    >
                                                                        <div className="min-w-0">
                                                                            <div className="truncate text-sm font-medium">
                                                                                {item.name}
                                                                            </div>
                                                                            <div className="truncate text-[11px] text-[var(--muted)]">
                                                                                {item.code}
                                                                            </div>
                                                                        </div>
                                                                        {active && (
                                                                            <Check size={14} className="shrink-0 text-[var(--primary)]" />
                                                                        )}
                                                                    </button>
                                                                );
                                                            })}
                                                        </div>
                                                    </div>
                                                )}

                                                <div>
                                                    <div className="px-2 py-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--muted)]">
                                                        All languages
                                                    </div>

                                                    <div className="space-y-1">
                                                        {filteredOtherLanguages.length === 0 &&
                                                        filteredRecommended.length === 0 ? (
                                                            <div className="px-3 py-4 text-sm text-[var(--muted)]">
                                                                No languages match your search.
                                                            </div>
                                                        ) : (
                                                            filteredOtherLanguages.map((item) => {
                                                                const active = item.code === lang;
                                                                return (
                                                                    <button
                                                                        key={item.code}
                                                                        type="button"
                                                                        onClick={() => pickLanguage(item.code)}
                                                                        className={`flex w-full items-center justify-between gap-3 rounded-[var(--radius-press)] px-3 py-2 text-left transition ${
                                                                            active
                                                                                ? "bg-[var(--container)] text-[var(--foreground)]"
                                                                                : "hover:bg-[var(--background)]"
                                                                        }`}
                                                                    >
                                                                        <div className="min-w-0">
                                                                            <div className="truncate text-sm font-medium">
                                                                                {item.name}
                                                                            </div>
                                                                            <div className="truncate text-[11px] text-[var(--muted)]">
                                                                                {item.code}
                                                                            </div>
                                                                        </div>
                                                                        {active && (
                                                                            <Check size={14} className="shrink-0 text-[var(--primary)]" />
                                                                        )}
                                                                    </button>
                                                                );
                                                            })
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {lang === "auto" && (
                                    <div className="mt-3 rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] px-3 py-2 text-xs leading-5 text-[var(--foreground)]">
                                        <strong>Tip:</strong> Auto detect works well for documents with unknown or multiple languages, but it may not always choose the best language pack. If you know the document's primary language, selecting it manually will usually produce more accurate OCR results.
                                    </div>
                                )}

                                <p className="mt-2 text-[11px] leading-5 text-[var(--muted)]">
                                    Choose the OCR language pack for this document. Multiple languages can be configured on the worker.
                                </p>
                            </div>
                        </div>

                        {success && (
                            <div className="rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] p-4 text-[var(--foreground)] flex items-start gap-3">
                                <ShieldCheck className="text-[var(--foreground)] mt-0.5 shrink-0" size={16} />
                                <div className="text-xs">
                                    <p className="font-semibold">Searchable PDF Created!</p>
                                    <p className="mt-0.5 text-[var(--foreground)]">
                                        The images were combined in order and processed into one searchable PDF.
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="w-full space-y-4">
                            {isUploadingR2 ? (
                                <div className="w-full p-6 bg-[var(--surface)] border border-[var(--outline)] rounded-[var(--radius-press)]  transition-all">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="flex items-center space-x-2">
                                            <Loader2 className="w-4 h-4 text-[var(--primary)] animate-spin motion-reduce:animate-none" />
                                            <span className="text-sm font-semibold text-[var(--foreground)]">
                                                {isCancellingUpload
                                                    ? "Cancelling upload..."
                                                    : `Uploading images to storage (${uploadProgress?.current || 0}/${uploadProgress?.total || images.length})...`}
                                            </span>
                                        </div>
                                        <span className="text-xs text-[var(--muted)] font-mono">
                                            {uploadProgress
                                                ? Math.round((uploadProgress.current / (uploadProgress.total || 1)) * 100)
                                                : 0}%
                                        </span>
                                    </div>

                                    <div className="w-full bg-[color:var(--border)]/40 h-2.5 rounded-full overflow-hidden mb-4">
                                        <div
                                            className="h-full bg-[var(--primary)] transition-all duration-300 ease-out"
                                            style={{
                                                width: `${uploadProgress ? Math.round((uploadProgress.current / (uploadProgress.total || 1)) * 100) : 0}%`,
                                            }}
                                        />
                                    </div>

                                    <div className="flex items-center justify-end space-x-2 mt-3">
                                        <Button variant="secondary" size="sm"
                                            type="button"
                                            onClick={cancelUpload}
                                            disabled={isCancellingUpload}
                                        >
                                            {isCancellingUpload ? (
                                                <>
                                                    <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin motion-reduce:animate-none" />
                                                    Cancelling...
                                                </>
                                            ) : (
                                                <>
                                                    <XCircle className="w-3.5 h-3.5 mr-1.5" />
                                                    Cancel Upload
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </div>
                            ) : taskId || taskStatus ? (
                                <div className="flex flex-col items-center justify-center space-y-3 py-4 border rounded-[var(--radius-press)] border-dashed">
                                    <PdfProgressTracker
                                        taskId={taskId}
                                        status={isValidatingResult ? "PROCESSING" : taskStatus || undefined}
                                        progress={isValidatingResult ? Math.min(progress, 99) : progress}
                                        error={taskError}
                                        isCancelling={isCancelling}
                                        canRestart={canRestart}
                                        onCancel={cancelTask}
                                        onRestart={restartTask}
                                        onReupload={() => {
                                            resetTask();
                                            clearAll();
                                        }}
                                    />
                                </div>
                            ) : (
                                <>
                                {signInRequired && (
                                    <div role="status" className="rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] p-3 text-xs text-[var(--foreground)]">
                                        <p className="font-semibold">Sign in required</p>
                                        <p className="mt-1 text-[var(--muted)]">Sign in to create a searchable PDF from images. Nothing is uploaded until you sign in.</p>
                                        <Button variant="secondary" size="sm"
                                            type="button"
                                            onClick={() => openAuthModal("login")}
                                        >
                                            Sign in
                                        </Button>
                                    </div>
                                )}
                                <PdfActionButton
                                    text="Create Searchable PDF"
                                    loadingText="Uploading to R2 and creating job..."
                                    loading={isProcessing}
                                    disabled={isProcessing || !canProcess}
                                    onClick={handleConversion}
                                />
                                </>
                            )}

                            <Button variant="secondary" size="sm"
                                type="button"
                                onClick={clearAll}
                            >
                                Clear and go back
                            </Button>
                        </div>
                    </div>

                    <div className="lg:col-span-7 space-y-4">
                        <div className="flex items-center justify-between border-b border-[var(--outline)] pb-2">
                            <h3 className="text-sm font-medium uppercase tracking-wider text-[var(--muted)] flex items-center gap-1.5">
                                <FileType size={16} className="text-[var(--primary)]" />
                                Selected Images ({images.length})
                            </h3>
                        </div>

                        {images.length === 0 ? (
                            <div className="flex flex-col items-center justify-center rounded-[var(--radius-press)] border border-dashed border-[var(--outline)] bg-[var(--background)] min-h-[320px] text-center p-8">
                                <div className="p-4 rounded-full mb-4 bg-[var(--background)] text-[var(--muted)]">
                                    <UploadCloud size={32} />
                                </div>
                                <h4 className="text-base font-medium text-[var(--foreground)]">No images selected</h4>
                                <p className="mt-2 text-sm text-[var(--muted)] max-w-sm">
                                    Use the shared upload page to choose the first image batch, then add more images here if needed.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                                {images.map((img, index) => (
                                    <div
                                        key={img.id}
                                        className="relative group rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-2 flex flex-col justify-between overflow-hidden  transition hover:border-[color:var(--muted)]"
                                    >
                                        <div className="aspect-[3/4] relative w-full rounded-[var(--radius-press)] bg-[color:var(--border)]/30 overflow-hidden flex items-center justify-center">
                                            <img
                                                src={img.previewUrl}
                                                alt={`Selected image ${index + 1}`}
                                                className="w-full h-full object-cover"
                                            />

                                            <div className="absolute top-1.5 left-1.5 bg-[var(--container)] text-[var(--foreground)] text-[11px] font-semibold px-2 py-0.5 rounded-[var(--radius-press)]">
                                                {index + 1}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => removeImage(img.id)}
                                                className="absolute top-1.5 right-1.5 p-1.5 rounded-[var(--radius-press)] bg-[var(--primary)] text-[var(--on-primary)] opacity-0 group-hover:opacity-100 transition z-10"
                                            >
                                                <Trash2 size={12} />
                                            </button>
                                        </div>

                                        <div className="mt-2 px-1">
                                            <p className="text-[11px] truncate font-mono text-[var(--muted)]">
                                                {img.file.name}
                                            </p>
                                            <p className="text-[11px] text-[var(--muted)] mt-0.5">
                                                {formatBytes(img.file.size)}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-1 mt-2 pt-1.5 border-t border-[var(--outline)]/60 justify-end">
                                            <Button variant="secondary" size="sm"
                                                type="button"
                                                disabled={index === 0}
                                                onClick={() => moveImage(index, "up")}
                                                aria-label="Move image up"
                                            >
                                                <ArrowUp size={10} />
                                            </Button>
                                            <Button variant="secondary" size="sm"
                                                type="button"
                                                disabled={index === images.length - 1}
                                                onClick={() => moveImage(index, "down")}
                                                aria-label="Move image down"
                                            >
                                                <ArrowDown size={10} />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}
