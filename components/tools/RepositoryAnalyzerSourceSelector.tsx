"use client";

import React, { useState, useRef, useEffect, ChangeEvent, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
    GitBranch,
    Folder,
    Archive,
    ArrowRight,
    CheckCircle2,
    AlertCircle,
    Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Roller } from "@/components/ui/Roller";
import { Textarea } from "@/components/ui/Textarea";
import { EMPTY_BED, ERROR_NOTE, PANEL, TAB_STRIP, TEXT_ACTION, sourceTabClass } from "./analyzerStyles";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import { useRepositoryAnalyzer } from "@/context/RepositoryAnalyzerContext";
import { useOptionalAuth } from "@/context/AuthContext";
import { uploadArchiveToStorage } from "@/lib/analyzerUploader";
import { bundleDirectoryToZip, sanitizeZipArchive } from "@/lib/folderZipper";
import { markPdfInputPreparation } from "@/lib/security/pdfInputPreparation";
import { ANALYZER_MAX_UPLOAD_MB } from "@/lib/analyzerLimits";
import { classifyAnalyzerError } from "@/lib/analyzer/errors";

type SourceTab = "git" | "local" | "zip";

// Folder-picker attributes: `webkitdirectory` and the legacy `directory` are supported by
// Chromium, Gecko and WebKit but are not all present in React's InputHTMLAttributes typings.
const FOLDER_PICKER_ATTRIBUTES = {
    webkitdirectory: "",
    directory: "",
} as React.InputHTMLAttributes<HTMLInputElement>;

/** Empty picker bed (dashed platen-bed look): one native button that opens the hidden file input. */
function PickBed({ onPick, icon, title, hint }: { onPick: () => void; icon: React.ReactNode; title: string; hint: string }) {
    return (
        <button
            type="button"
            onClick={onPick}
            className={`${EMPTY_BED} flex w-full flex-col items-center justify-center p-8 transition-colors duration-[var(--duration-stamp)] hover:border-[var(--ink)] hover:bg-[var(--background)]`}
        >
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--background)] text-[var(--foreground)]">
                {icon}
            </div>
            <h3 className="mt-4 font-display text-[18px] font-medium leading-6 text-[var(--foreground)]">{title}</h3>
            <p className="mt-1 max-w-xl text-[13px] leading-[19px] text-[var(--muted)]">{hint}</p>
        </button>
    );
}

/** Card for the chosen folder or ZIP, with the change link and the action buttons. */
function PickedCard({ name, detail, changeLabel, onChange, actions }: { name: string; detail: string; changeLabel: string; onChange: () => void; actions: React.ReactNode }) {
    return (
        <div className="space-y-4 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-5">
            <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                    <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] text-[var(--success)]">
                        <CheckCircle2 size={20} aria-hidden />
                    </div>
                    <div className="min-w-0">
                        <h4 className="truncate text-[15px] font-semibold text-[var(--foreground)]">{name}</h4>
                        <p className="text-[13px] text-[var(--muted)]">{detail}</p>
                    </div>
                </div>
                <button type="button" onClick={onChange} className={`${TEXT_ACTION} shrink-0`}>
                    {changeLabel}
                </button>
            </div>
            <div className="flex justify-end gap-2 pt-2">{actions}</div>
        </div>
    );
}

export default function RepositoryAnalyzerSourceSelector() {
    const router = useRouter();
    const auth = useOptionalAuth();
    const skipPresign = Boolean(auth?.isGuest) && !auth?.isLoading;
    const { toolId, setFile } = useSharedTool();
    const { createGitSession, createZipSession, reset } = useRepositoryAnalyzer();

    const [activeTab, setActiveTab] = useState<SourceTab>("git");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [bundlingProgress, setBundlingProgress] = useState<string | null>(null);

    // 1. Git URL State
    const [gitUrl, setGitUrl] = useState("");
    const [gitUrlError, setGitUrlError] = useState<string | null>(null);

    // 2. Local Directory State
    const folderInputRef = useRef<HTMLInputElement | null>(null);
    const [selectedFolder, setSelectedFolder] = useState<{
        name: string;
        files: File[];
        folderTreeLines: string[];
    } | null>(null);

    // 3. ZIP File State
    const zipInputRef = useRef<HTMLInputElement | null>(null);
    const [selectedZip, setSelectedZip] = useState<File | null>(null);
    const uploadAbortRef = useRef<AbortController | null>(null);
    const [additionalExclusions, setAdditionalExclusions] = useState("");

    // Inline, accessible submit error (replaces native alert dialogs).
    const [submitError, setSubmitError] = useState<{ code: string; message: string; retry: () => void } | null>(null);
    const submitErrorRef = useRef<HTMLDivElement | null>(null);
    const showSubmitError = (err: unknown, retry: () => void) => {
        const info = classifyAnalyzerError(err, "Could not prepare or upload the repository. Please try again.");
        setSubmitError({ ...info, retry });
    };
    useEffect(() => {
        if (submitError) submitErrorRef.current?.focus();
    }, [submitError]);

    const exclusionPatterns = () => additionalExclusions.split(/\r?\n/).map((pattern) => pattern.trim()).filter(Boolean);

    // Format file sizes
    const formatFileSize = (bytes: number): string => {
        if (bytes === 0) return "0 Bytes";
        const k = 1024;
        const sizes = ["Bytes", "KB", "MB", "GB"];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
    };

    // Extract repository name and provider from URL
    const parseGitDetails = (url: string) => {
        try {
            const parsed = new URL(url);
            const pathParts = parsed.pathname.split("/").filter(Boolean);
            const repoName = pathParts[pathParts.length - 1]?.replace(/\.git$/i, "") || "repository";
            let provider = "Git";
            if (parsed.hostname.includes("github.com")) provider = "GitHub";
            else if (parsed.hostname.includes("gitlab.com")) provider = "GitLab";
            else if (parsed.hostname.includes("bitbucket.org")) provider = "Bitbucket";
            return { repoName, provider };
        } catch {
            return { repoName: "repository", provider: "Git" };
        }
    };

    // Validate Git URL client-side
    const validateGitUrl = (url: string): boolean => {
        const trimmed = url.trim();
        if (!trimmed) {
            setGitUrlError("Please enter a repository URL.");
            return false;
        }
        try {
            const parsed = new URL(trimmed);
            if (parsed.protocol.toLowerCase() !== "https:") {
                setGitUrlError("Repository URL must use secure HTTPS protocol.");
                return false;
            }
            if (!parsed.hostname.includes(".")) {
                setGitUrlError("Please enter a valid domain address.");
                return false;
            }
            setGitUrlError(null);
            return true;
        } catch {
            setGitUrlError("Please enter a valid URL (e.g. https://github.com/user/project).");
            return false;
        }
    };

    // Git submission handler
    const handleGitSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const trimmed = gitUrl.trim();
        if (!validateGitUrl(trimmed)) return;

        const { repoName } = parseGitDetails(trimmed);
        setIsSubmitting(true);
        setGitUrlError(null);

        try {
            await createGitSession(trimmed, repoName);
            const virtualFile = new File([], repoName, {
                type: "application/x-repository",
            });
            markPdfInputPreparation(virtualFile, {
                sourceProtected: false,
                bytesState: "plain",
                preparedOn: "device",
                processingMode: "cloud",
                cloudSubmissionInitiated: false,
                derivedFromProtectedInput: false,
                transferredFromTool: false,
            });
            setFile(virtualFile);
            router.push(`/${toolId}/workspace`);
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : "Failed to initialize repository session.";
            setGitUrlError(msg);
        } finally {
            setIsSubmitting(false);
        }
    };

    // Local folder selection handler
    const handleFolderChange = (e: ChangeEvent<HTMLInputElement>) => {
        const fileList = e.target.files;
        if (!fileList || fileList.length === 0) return;

        const filesArray = Array.from(fileList);
        const relativePaths = filesArray.map((f) => f.webkitRelativePath || f.name);
        const firstRelativePath = relativePaths[0] || "";
        const folderName = firstRelativePath.split("/")[0] || "my-project";

        const discoveredDirs = new Set<string>();
        const discoveredRootFiles: string[] = [];

        relativePaths.forEach((rel) => {
            const parts = rel.split("/");
            if (parts.length > 2) {
                discoveredDirs.add(parts[1]);
            } else if (parts.length === 2) {
                discoveredRootFiles.push(parts[1]);
            }
        });

        const treeLines: string[] = [`${folderName}/`];
        const dirList = Array.from(discoveredDirs).slice(0, 3);
        dirList.forEach((dir) => {
            treeLines.push(`├── ${dir}/`);
        });
        const fileSample = discoveredRootFiles.slice(0, 2);
        fileSample.forEach((f, idx) => {
            const isLast = idx === fileSample.length - 1 && dirList.length === 0;
            treeLines.push(`${isLast ? "└──" : "├──"} ${f}`);
        });

        if (treeLines.length <= 1) {
            treeLines.push("├── src/", "├── package.json", "└── README.md");
        }

        setSelectedFolder({
            name: folderName,
            files: filesArray,
            folderTreeLines: treeLines,
        });
    };

    const handleLocalSubmit = async () => {
        setSubmitError(null);
        if (!selectedFolder) return;
        const controller = new AbortController();
        uploadAbortRef.current = controller;
        setIsSubmitting(true);
        setBundlingProgress("Preparing directory files...");

        try {
            // 1. Bundle directory to ZIP client-side with relative paths
            const { zipBlob, folderName } = await bundleDirectoryToZip(
                selectedFolder.files,
                (percent, currentFile) => {
                    setBundlingProgress(`${currentFile} (${percent}%)`);
                },
                { excludedPaths: exclusionPatterns(), signal: controller.signal },
            );

            setBundlingProgress("Uploading repository archive...");

            // 2. Upload archive atomically to authoritative storage
            const uploadRes = await uploadArchiveToStorage(
                zipBlob,
                `${folderName}.zip`,
                folderName,
                controller.signal,
                { skipPresign },
            );

            uploadAbortRef.current = null;
            setBundlingProgress("Creating Analyzer session...");

            // 3. Create Analyzer Session with verified canonical storageKey
            await createZipSession(uploadRes.storageKey, uploadRes.repositoryName);

            const virtualFile = new File([], uploadRes.repositoryName, {
                type: "application/x-repository",
            });
            markPdfInputPreparation(virtualFile, {
                sourceProtected: false,
                bytesState: "plain",
                preparedOn: "device",
                processingMode: "cloud",
                cloudSubmissionInitiated: false,
                derivedFromProtectedInput: false,
                transferredFromTool: false,
            });
            setFile(virtualFile);
            router.push(`/${toolId}/workspace`);
        } catch (err: unknown) {
            if (!(err instanceof DOMException && err.name === "AbortError")) {
                showSubmitError(err, handleLocalSubmit);
            }
        } finally {
            if (uploadAbortRef.current === controller) uploadAbortRef.current = null;
            setIsSubmitting(false);
            setBundlingProgress(null);
        }
    };

    // ZIP selection handler
    const handleZipChange = (e: ChangeEvent<HTMLInputElement>) => {
        const fileList = e.target.files;
        if (!fileList || fileList.length === 0) return;
        const zipFile = fileList[0];
        if (zipFile) {
            setSelectedZip(zipFile);
        }
    };

    const handleZipSubmit = async () => {
        if (!selectedZip) return;
        setSubmitError(null);
        const controller = new AbortController();
        uploadAbortRef.current = controller;
        setIsSubmitting(true);
        const cleanName = selectedZip.name.replace(/\.zip$/i, "") || "repository";

        try {
            setBundlingProgress("Filtering repository archive locally...");
            const sanitized = await sanitizeZipArchive(selectedZip, {
                excludedPaths: exclusionPatterns(),
                signal: controller.signal,
            });
            if (controller.signal.aborted) throw new DOMException("Repository upload cancelled", "AbortError");
            setBundlingProgress("Uploading filtered repository archive...");
            const uploadRes = await uploadArchiveToStorage(sanitized.zipBlob, `${cleanName}.zip`, cleanName, controller.signal, { skipPresign });

            uploadAbortRef.current = null;
            setBundlingProgress("Creating Analyzer session...");

            // 2. Create Session with verified canonical storageKey
            await createZipSession(uploadRes.storageKey, uploadRes.repositoryName);

            const virtualFile = new File([], uploadRes.repositoryName, {
                type: "application/x-repository",
            });
            markPdfInputPreparation(virtualFile, {
                sourceProtected: false,
                bytesState: "plain",
                preparedOn: "device",
                processingMode: "cloud",
                cloudSubmissionInitiated: false,
                derivedFromProtectedInput: false,
                transferredFromTool: false,
            });
            setFile(virtualFile);
            router.push(`/${toolId}/workspace`);
        } catch (err: unknown) {
            if (!(err instanceof DOMException && err.name === "AbortError")) {
                showSubmitError(err, handleZipSubmit);
            }
        } finally {
            if (uploadAbortRef.current === controller) uploadAbortRef.current = null;
            setIsSubmitting(false);
            setBundlingProgress(null);
        }
    };

    // Shared pieces of the three source tabs (same markup and copy as before; only the look moved onto Press Room tokens).
    const exclusionsField = (
        <div className="space-y-2">
            <label htmlFor="repository-additional-exclusions" className="block text-[13px] font-semibold text-[var(--foreground)]">Additional paths to exclude</label>
            <Textarea id="repository-additional-exclusions" value={additionalExclusions} onChange={(event) => setAdditionalExclusions(event.target.value)} disabled={isSubmitting} rows={3} placeholder="private-data/&#10;*.local" className="font-mono text-[13px]" />
            <p className="text-[13px] leading-[19px] text-[var(--muted)]">One relative ignore pattern per line. Repository .gitignore files, nested rules, and these exclusions are applied before file contents are added.</p>
        </div>
    );

    const progressRoller = (label: string) => (
        <div className="pt-2">
            <Roller label={label} />
        </div>
    );

    const sourceTab = (id: SourceTab, label: string, icon: React.ReactNode) => (
        <button
            type="button"
            onClick={() => {
                setActiveTab(id);
                reset();
            }}
            className={sourceTabClass(activeTab === id)}
        >
            {icon}
            {label}
        </button>
    );

    const cancelButton = isSubmitting ? (
        <Button variant="secondary" onClick={() => uploadAbortRef.current?.abort()}>Cancel</Button>
    ) : null;

    return (
        <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
            {/* Header */}
            <div className="space-y-3 text-center">
                <Badge variant="neutral" className="mx-auto">
                    <Sparkles size={13} aria-hidden />
                    DEVELOPER ARCHITECTURE ENGINE
                </Badge>
                <h1 className="font-display text-[32px] font-medium leading-9 tracking-[-0.5px] text-[var(--foreground)] sm:text-[44px] sm:leading-[48px] sm:tracking-[-0.75px]">
                    Repository Architecture Analyzer
                </h1>
                <p className="mx-auto max-w-2xl text-[15px] leading-[22px] text-[var(--muted)] sm:text-[17px] sm:leading-[26px]">
                    Inspect project structures, dependencies, tech stacks, environment requirements, and API routes with zero build execution.
                </p>
            </div>

            {/* Source Selection Tabs */}
            <div className={`${PANEL} sm:p-8`}>
                <div className={TAB_STRIP}>
                    {sourceTab("git", "Git URL", <GitBranch size={15} aria-hidden />)}
                    {sourceTab("local", "Local Directory", <Folder size={16} aria-hidden />)}
                    {sourceTab("zip", "ZIP Archive", <Archive size={16} aria-hidden />)}
                </div>

                {/* Tab 1: Git URL */}
                {activeTab === "git" && (
                    <form onSubmit={handleGitSubmit} className="mt-6 space-y-5">
                        <div className="space-y-2">
                            <label htmlFor="git-url-input" className="block text-[14px] font-semibold text-[var(--foreground)]">
                                Remote Git Repository HTTPS URL
                            </label>
                            <div className="relative">
                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[var(--muted)]">
                                    <GitBranch size={18} aria-hidden />
                                </div>
                                <Input
                                    id="git-url-input"
                                    type="url"
                                    value={gitUrl}
                                    onChange={(e) => {
                                        setGitUrl(e.target.value);
                                        if (gitUrlError) setGitUrlError(null);
                                    }}
                                    placeholder="https://github.com/facebook/react.git"
                                    className={`py-3 pl-11 pr-4 ${gitUrlError ? "border-[var(--primary)]" : ""}`}
                                />
                            </div>
                            {gitUrlError ? (
                                <p className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--primary)]">
                                    <AlertCircle size={14} aria-hidden />
                                    {gitUrlError}
                                </p>
                            ) : (
                                <p className="text-[13px] leading-[19px] text-[var(--muted)]">
                                    Public GitHub, GitLab, and Bitbucket repositories supported via secure HTTPS shallow clones.
                                </p>
                            )}
                        </div>

                        <div className="flex justify-end pt-2">
                            <Button type="submit" disabled={isSubmitting || !gitUrl.trim()} iconRight={isSubmitting ? undefined : <ArrowRight size={16} aria-hidden />}>
                                {isSubmitting ? "Validating & Initializing..." : "Continue to Scoping"}
                            </Button>
                        </div>
                        {isSubmitting ? progressRoller("Validating & Initializing") : null}
                    </form>
                )}

                {/* Tab 2: Local Directory */}
                {activeTab === "local" && (
                    <div className="mt-6 space-y-5">
                        <p className="text-[13px] leading-[19px] text-[var(--muted)]">The selected folder is filtered on this device before its archive is uploaded for cloud processing. Review source files for embedded secrets before continuing.</p>
                        {exclusionsField}
                        <input
                            ref={folderInputRef}
                            type="file"
                            {...FOLDER_PICKER_ATTRIBUTES}
                            multiple
                            onChange={handleFolderChange}
                            className="hidden"
                        />

                        {!selectedFolder ? (
                            <PickBed
                                onPick={() => folderInputRef.current?.click()}
                                icon={<Folder size={24} aria-hidden />}
                                title="Select local project folder"
                                hint="Known credential files and build dependencies are filtered locally. The filtered archive is uploaded for cloud analysis; no build scripts are executed."
                            />
                        ) : (
                            <PickedCard
                                name={selectedFolder.name}
                                detail={`${selectedFolder.files.length} files detected`}
                                changeLabel="Change Folder"
                                onChange={() => folderInputRef.current?.click()}
                                actions={
                                    <>
                                        {cancelButton}
                                        <Button onClick={handleLocalSubmit} disabled={isSubmitting} iconRight={isSubmitting ? undefined : <ArrowRight size={16} aria-hidden />}>
                                            {isSubmitting ? bundlingProgress || "Initializing..." : "Continue to Scoping"}
                                        </Button>
                                    </>
                                }
                            />
                        )}
                        {isSubmitting ? progressRoller(bundlingProgress || "Initializing") : null}
                    </div>
                )}

                {/* Tab 3: ZIP Archive */}
                {activeTab === "zip" && (
                    <div className="mt-6 space-y-5">
                        <p className="text-[13px] leading-[19px] text-[var(--muted)]">The ZIP is inspected and filtered on this device before its sanitized archive is uploaded for cloud processing. Excluded file contents are not decompressed into the outgoing archive.</p>
                        {exclusionsField}
                        <input
                            ref={zipInputRef}
                            type="file"
                            accept=".zip,application/zip"
                            onChange={handleZipChange}
                            className="hidden"
                        />

                        {!selectedZip ? (
                            <PickBed
                                onPick={() => zipInputRef.current?.click()}
                                icon={<Archive size={24} aria-hidden />}
                                title="Select repository ZIP archive"
                                hint={`Max upload size: ${ANALYZER_MAX_UPLOAD_MB} MB, measured after excluded members are filtered locally.`}
                            />
                        ) : (
                            <PickedCard
                                name={selectedZip.name}
                                detail={formatFileSize(selectedZip.size)}
                                changeLabel="Change File"
                                onChange={() => zipInputRef.current?.click()}
                                actions={
                                    <>
                                        {cancelButton}
                                        <Button onClick={handleZipSubmit} disabled={isSubmitting} iconRight={isSubmitting ? undefined : <ArrowRight size={16} aria-hidden />}>
                                            {isSubmitting ? "Uploading & Initializing..." : "Continue to Scoping"}
                                        </Button>
                                    </>
                                }
                            />
                        )}
                        {isSubmitting ? progressRoller("Uploading & Initializing") : null}
                    </div>
                )}
            </div>

            {submitError && (
                <div
                    ref={submitErrorRef}
                    role="alert"
                    tabIndex={-1}
                    data-testid="analyzer-inline-error"
                    data-error-code={submitError.code}
                    className={`${ERROR_NOTE} mt-4 flex flex-col gap-3 text-left sm:flex-row sm:items-center sm:justify-between`}
                >
                    <div className="flex items-start gap-3">
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
                        <p className="text-[14px] leading-5 text-[var(--foreground)]">{submitError.message}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                        <Button
                            size="sm"
                            onClick={() => {
                                const retry = submitError.retry;
                                setSubmitError(null);
                                retry();
                            }}
                        >
                            Try again
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => setSubmitError(null)}>
                            Dismiss
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
