"use client";

import RepositoryAnalyzerNotes from "./RepositoryAnalyzerNotes";
import React, { useState, useEffect, useRef } from "react";
import { displayRepositoryName } from "@/lib/analyzer/presentation";
import { useRouter } from "next/navigation";
import {
    GitBranch,
    FolderTree,
    Cpu,
    Boxes,
    Terminal,
    KeyRound,
    Network,
    TestTube2,
    Rocket,
    Check,
    ArrowLeft,
    CheckSquare,
    Square,
    ArrowRight,
    Filter,
    Plus,
    X,
    Lock,
    AlertCircle,
    Sparkles,
    ShieldCheck,
} from "lucide-react";
import { Badge, StatusDot } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Roller } from "@/components/ui/Roller";
import { DIALOG_BACKDROP, DIALOG_SURFACE } from "@/components/ui/surfaces";
import {
    EMPTY_BED,
    ERROR_NOTE,
    EYEBROW,
    HEADING,
    INSET,
    PANEL,
    ROW_ICON_BUTTON,
    SECTION_BAR,
    STAT_VALUE,
    TEXT_ACTION,
    TEXT_ACTION_MUTED,
    TOKEN_CHIP,
    WARNING_NOTE,
    optionClass,
    tabClass,
    TAB_STRIP,
} from "./analyzerStyles";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import {
    useRepositoryAnalyzer,
    ALL_REPORTS,
    PRESET_OPTIONS,
    MANDATORY_SECURITY_PATTERNS,
} from "@/context/RepositoryAnalyzerContext";
import FlowExplorer from "./explorers/FlowExplorer";
import ImpactExplorer from "./explorers/ImpactExplorer";
import HotspotExplorer from "./explorers/HotspotExplorer";

export default function RepositoryAnalyzerWorkspace() {
    const router = useRouter();
    const { toolId, setFile } = useSharedTool();
    const {
        sessionId,
        source,
        tree,
        scope,
        customPatterns,
        enabledPresets,
        forceIncludes,
        selectedDomains,
        progress,
        result,
        isAnalyzing,
        error,
        enableAi,
        setEnableAi,
        toggleEnableAi,
        togglePreset,
        addCustomPattern,
        removeCustomPattern,
        addForceInclude,
        removeForceInclude,
        toggleDomain,
        selectAllDomains,
        clearDomains,
        startAnalysis,
        reset,
    } = useRepositoryAnalyzer();

    const errorRef = useRef<HTMLDivElement | null>(null);
    useEffect(() => {
        if (error) errorRef.current?.focus();
    }, [error]);

    const [customPatternInput, setCustomPatternInput] = useState("");
    const [forceIncludeInput, setForceIncludeInput] = useState("");
    const [isAddingPattern, setIsAddingPattern] = useState(false);
    const [isAddingForce, setIsAddingForce] = useState(false);
    const [activeExplorerTab, setActiveExplorerTab] = useState<"flow" | "impact" | "hotspot">("hotspot");

    // Auto-navigate to download page once analysis completes
    useEffect(() => {
        if (progress?.status === "COMPLETED" && result) {
            router.push(`/${toolId}/download`);
        }
    }, [progress?.status, result, router, toolId]);

    // Empty state guard if accessed directly without source or session
    if (!source || !sessionId) {
        return (
            <div className="mx-auto max-w-lg px-4 py-16">
                <div className={`${EMPTY_BED} p-8`}>
                    <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--background)] text-[var(--foreground)]">
                        <GitBranch size={32} aria-hidden />
                    </div>
                    <h3 className="mt-6 font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)]">
                        No active analyzer session
                    </h3>
                    <p className="mt-2 text-[14px] leading-5 text-[var(--muted)]">
                        Please provide a Git repository URL, local project directory, or ZIP archive to begin analysis.
                    </p>
                    <Button
                        className="mt-6"
                        onClick={() => {
                            setFile(null);
                            reset();
                            router.push(`/${toolId}`);
                        }}
                        iconLeft={<ArrowLeft size={16} aria-hidden />}
                    >
                        Choose Repository
                    </Button>
                </div>
            </div>
        );
    }

    const reportIcons: Record<string, React.ReactNode> = {
        "Project Structure": <FolderTree size={20} className="text-[var(--muted)]" aria-hidden />,
        "Technology Stack": <Cpu size={20} className="text-[var(--muted)]" aria-hidden />,
        "Dependencies": <Boxes size={20} className="text-[var(--muted)]" aria-hidden />,
        "Setup & Run Guide": <Terminal size={20} className="text-[var(--muted)]" aria-hidden />,
        "Environment Configuration": <KeyRound size={20} className="text-[var(--muted)]" aria-hidden />,
        "API Overview": <Network size={20} className="text-[var(--muted)]" aria-hidden />,
        "Testing": <TestTube2 size={20} className="text-[var(--muted)]" aria-hidden />,
        "Deployment": <Rocket size={20} className="text-[var(--muted)]" aria-hidden />,
    };

    const handleAddPattern = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!customPatternInput.trim()) return;
        await addCustomPattern(customPatternInput.trim());
        setCustomPatternInput("");
        setIsAddingPattern(false);
    };

    const handleAddForce = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!forceIncludeInput.trim()) return;
        await addForceInclude(forceIncludeInput.trim());
        setForceIncludeInput("");
        setIsAddingForce(false);
    };

    const totalFiles = tree?.totalFiles || 0;
    const includedFiles = tree?.includedFiles || 0;
    const excludedFiles = tree?.excludedFiles || 0;

    return (
        <div className="mx-auto max-w-5xl space-y-8 px-4 py-6">
            {/* 1. Step Progress Bar (1 Source -> 2 Scoping -> 3 Result) */}
            <div className="flex items-center justify-center">
                <nav aria-label="Progress" className={`flex flex-wrap items-center justify-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] px-4 py-1.5 ${EYEBROW}`}>
                    <span>1 Source</span>
                    <span aria-hidden="true">/</span>
                    <span className="flex items-center gap-1.5 font-semibold text-[var(--foreground)]">
                        <span className="flex h-4 min-w-4 items-center justify-center rounded-[var(--radius-press)] bg-[var(--ink)] text-[11px] text-[var(--background)]">2</span>
                        Scoping & Analysis
                    </span>
                    <span aria-hidden="true">/</span>
                    <span>3 Documentation</span>
                </nav>
            </div>

            {/* 2. Repository Identity Card */}
            <div className={`${PANEL} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between`}>
                <div className="flex min-w-0 items-center gap-4">
                    <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--background)] text-[var(--foreground)]">
                        <GitBranch size={24} aria-hidden />
                    </div>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)] [overflow-wrap:anywhere]">
                                {displayRepositoryName(source.name)}
                            </h2>
                            <Badge variant="neutral">{source.type}</Badge>
                        </div>
                        <p className="mt-0.5 font-mono text-[12px] text-[var(--muted)] [overflow-wrap:anywhere]">
                            {source.url || (source.type === "git" ? "Git repository" : "Uploaded archive")}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                            setFile(null);
                            reset();
                            router.push(`/${toolId}`);
                        }}
                        iconLeft={<ArrowLeft size={14} aria-hidden />}
                    >
                        Change Source
                    </Button>
                </div>
            </div>

            {/* Error Banner with Retry Action */}
            {error && (
                <div
                    ref={errorRef}
                    role="alert"
                    tabIndex={-1}
                    data-testid="analyzer-workspace-error"
                    className={ERROR_NOTE}
                >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--primary)]" aria-hidden />
                            <div className="space-y-1">
                                <h4 className="text-[14px] font-semibold text-[var(--foreground)]">
                                    Analysis Could Not Complete
                                </h4>
                                <p className="text-[13px] leading-[19px] text-[var(--foreground)]">
                                    {error}
                                </p>
                            </div>
                        </div>
                        <Button size="sm" onClick={startAnalysis} disabled={isAnalyzing || selectedDomains.length === 0}>
                            Retry Analysis
                        </Button>
                    </div>
                </div>
            )}


            {/* 3. Scoping & Analysis Grid */}
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                {/* Left Column: Scope & Exclusion Controls (2 cols) */}
                <div className="min-w-0 space-y-6 lg:col-span-2">
                    {/* Presets & Custom Exclusions */}
                    <div className={`${PANEL} space-y-6`}>
                        <div className={`flex flex-wrap items-center justify-between gap-2 ${SECTION_BAR}`}>
                            <div className="flex items-center gap-2">
                                <Filter size={18} className="text-[var(--muted)]" aria-hidden />
                                <h3 className={HEADING}>
                                    Exclusion Hierarchy & Scope
                                </h3>
                            </div>
                            <span className={EYEBROW}>
                                5-Tier Deterministic Precedence
                            </span>
                        </div>

                        {/* Mandatory Security Rules (Tier 1) */}
                        <div className={`${WARNING_NOTE} space-y-2`}>
                            <div className="flex items-center gap-2 text-[13px] font-semibold text-[var(--foreground)]">
                                <Lock size={14} className="text-[var(--warning)]" aria-hidden />
                                <span>Mandatory Security Exclusions (Non-overridable)</span>
                            </div>
                            <p className="text-[13px] leading-[19px] text-[var(--muted)]">
                                Private certificates, keys, SSH credentials, and production secret env files are permanently excluded to protect sensitive data.
                            </p>
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {MANDATORY_SECURITY_PATTERNS.slice(0, 5).map((p) => (
                                    <span key={p} className={TOKEN_CHIP}>
                                        <Lock size={11} className="text-[var(--muted)]" aria-hidden />
                                        {p}
                                    </span>
                                ))}
                            </div>
                        </div>

                        {/* Standard Presets (Tier 5) */}
                        <div className="space-y-3">
                            <h4 className={EYEBROW}>
                                Standard Presets
                            </h4>
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {PRESET_OPTIONS.map((preset) => {
                                    const isChecked = enabledPresets.includes(preset.id);
                                    return (
                                        <button
                                            key={preset.id}
                                            type="button"
                                            onClick={() => togglePreset(preset.id)}
                                            className={`${optionClass(isChecked)} flex items-center justify-between p-3`}
                                        >
                                            <span className="text-[13px] font-semibold">{preset.label}</span>
                                            <div
                                                className={`flex h-4 w-4 items-center justify-center rounded-[var(--radius-press)] border ${
                                                    isChecked
                                                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--background)]"
                                                        : "border-[var(--outline-strong)] bg-[var(--surface)]"
                                                }`}
                                            >
                                                {isChecked && <Check size={12} aria-hidden />}
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Custom Exclusion Patterns (Tier 3) */}
                        <div className="space-y-3 pt-2">
                            <div className="flex items-center justify-between">
                                <h4 className={EYEBROW}>
                                    Custom Exclusion Patterns
                                </h4>
                                {!isAddingPattern && (
                                    <button
                                        type="button"
                                        onClick={() => setIsAddingPattern(true)}
                                        className={TEXT_ACTION}
                                    >
                                        <Plus size={14} aria-hidden />
                                        Add Pattern
                                    </button>
                                )}
                            </div>

                            {isAddingPattern && (
                                <form onSubmit={handleAddPattern} className="flex flex-wrap gap-2">
                                    <Input
                                        type="text"
                                        value={customPatternInput}
                                        onChange={(e) => setCustomPatternInput(e.target.value)}
                                        placeholder="e.g. *.log, temp/**, docs/archive/**"
                                        className="min-w-0 flex-1 text-[13px]"
                                        autoFocus
                                    />
                                    <Button type="submit" size="sm">Add</Button>
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => {
                                            setIsAddingPattern(false);
                                            setCustomPatternInput("");
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                </form>
                            )}

                            <div className="flex flex-wrap gap-2">
                                {customPatterns.length === 0 ? (
                                    <p className="text-[13px] italic text-[var(--muted)]">
                                        No custom exclusion patterns configured.
                                    </p>
                                ) : (
                                    customPatterns.map((pat) => (
                                        <span key={pat} className={TOKEN_CHIP}>
                                            {pat}
                                            <button
                                                type="button"
                                                onClick={() => removeCustomPattern(pat)}
                                                className={`${ROW_ICON_BUTTON} h-5 w-5`}
                                            >
                                                <X size={12} aria-hidden />
                                            </button>
                                        </span>
                                    ))
                                )}
                            </div>
                        </div>

                        {/* Force Includes (Tier 2) */}
                        <div className="space-y-3 pt-2">
                            <div className="flex items-center justify-between gap-2">
                                <h4 className={EYEBROW}>
                                    Force Includes (Overrides Presets)
                                </h4>
                                {!isAddingForce && (
                                    <button
                                        type="button"
                                        onClick={() => setIsAddingForce(true)}
                                        className={TEXT_ACTION}
                                    >
                                        <Plus size={14} aria-hidden />
                                        Force Include File
                                    </button>
                                )}
                            </div>

                            {isAddingForce && (
                                <form onSubmit={handleAddForce} className="flex flex-wrap gap-2">
                                    <Input
                                        type="text"
                                        value={forceIncludeInput}
                                        onChange={(e) => setForceIncludeInput(e.target.value)}
                                        placeholder="e.g. dist/bundle.js, vendor/custom.go"
                                        className="min-w-0 flex-1 text-[13px]"
                                        autoFocus
                                    />
                                    <Button type="submit" size="sm">Include</Button>
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => {
                                            setIsAddingForce(false);
                                            setForceIncludeInput("");
                                        }}
                                    >
                                        Cancel
                                    </Button>
                                </form>
                            )}

                            <div className="flex flex-wrap gap-2">
                                {forceIncludes.length === 0 ? (
                                    <p className="text-[13px] italic text-[var(--muted)]">
                                        No force-included files configured.
                                    </p>
                                ) : (
                                    forceIncludes.map((pat) => (
                                        <span key={pat} className={`${TOKEN_CHIP} border-[var(--info)]`}>
                                            {pat}
                                            <button
                                                type="button"
                                                onClick={() => removeForceInclude(pat)}
                                                className={`${ROW_ICON_BUTTON} h-5 w-5`}
                                            >
                                                <X size={12} aria-hidden />
                                            </button>
                                        </span>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Target Documentation Domains (8 Domains) */}
                    <div className={`${PANEL} space-y-4`}>
                        <div className={`flex flex-wrap items-center justify-between gap-2 ${SECTION_BAR}`}>
                            <div>
                                <h3 className={HEADING}>
                                    Target Documentation Domains
                                </h3>
                                <p className="text-[13px] text-[var(--muted)]">
                                    Select which domains to extract and document
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={selectAllDomains}
                                    className={TEXT_ACTION}
                                >
                                    Select All
                                </button>
                                <span className="text-[var(--muted)]" aria-hidden="true">•</span>
                                <button
                                    type="button"
                                    onClick={clearDomains}
                                    className={TEXT_ACTION_MUTED}
                                >
                                    Clear
                                </button>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {ALL_REPORTS.map((report) => {
                                const isSelected = selectedDomains.includes(report.id);
                                return (
                                    <button
                                        key={report.id}
                                        type="button"
                                        onClick={() => toggleDomain(report.id)}
                                        className={`${optionClass(isSelected)} flex items-start gap-3 p-4`}
                                    >
                                        <div className="mt-0.5">{reportIcons[report.id]}</div>
                                        <div className="flex-1">
                                            <div className="flex items-center justify-between gap-2">
                                                <h4 className="text-[14px] font-semibold">{report.title}</h4>
                                                {isSelected ? (
                                                    <CheckSquare size={16} className="shrink-0 text-[var(--foreground)]" aria-hidden />
                                                ) : (
                                                    <Square size={16} className="shrink-0 text-[var(--muted)]" aria-hidden />
                                                )}
                                            </div>
                                            <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">
                                                {report.description}
                                            </p>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                </div>

                {/* Right Column: Scoping Metrics & Analysis Launcher (1 col) */}
                <div className="min-w-0 space-y-6">
                    {/* Scoping Summary Card */}
                    <div className={`${PANEL} space-y-5`}>
                        <h3 className={`${HEADING} ${SECTION_BAR}`}>
                            Scoping Summary
                        </h3>

                        {totalFiles > 0 ? (
                        <div className="grid grid-cols-3 gap-2">
                            <div className={`${INSET} p-2.5 text-center`}>
                                <p className={EYEBROW}>
                                    Total
                                </p>
                                <p className={STAT_VALUE}>
                                    {totalFiles > 0 ? totalFiles : "—"}
                                </p>
                            </div>
                            <div className={`${INSET} p-2.5 text-center`}>
                                <p className={`flex items-center justify-center gap-1.5 ${EYEBROW}`}>
                                    <StatusDot tone="success" />
                                    Included
                                </p>
                                <p className={STAT_VALUE}>
                                    {includedFiles > 0 ? includedFiles : "—"}
                                </p>
                            </div>
                            <div className={`${INSET} p-2.5 text-center`}>
                                <p className={`flex items-center justify-center gap-1.5 ${EYEBROW}`}>
                                    <StatusDot tone="neutral" />
                                    Excluded
                                </p>
                                <p className={STAT_VALUE}>
                                    {excludedFiles > 0 ? excludedFiles : "—"}
                                </p>
                            </div>
                        </div>
                        ) : (
                            <p className="text-[13px] leading-[19px] text-[var(--muted)]">
                                File counts appear after the analysis runs.
                            </p>
                        )}

                        {scope?.scopeHash && (
                            <div className={`${INSET} space-y-1 p-3`}>
                                <p className={EYEBROW}>
                                    Scope Hash
                                </p>
                                <p className="truncate font-mono text-[12px] text-[var(--foreground)]">
                                    {scope.scopeHash}
                                </p>
                            </div>
                        )}

                        {/* AI Architecture Synthesis Consent Card */}
                        <div className={`${INSET} space-y-3 p-4`}>
                            <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] text-[var(--foreground)]">
                                        <Sparkles size={16} aria-hidden />
                                    </div>
                                    <div>
                                        <p className="text-[13px] font-semibold text-[var(--foreground)]">
                                            AI Architecture Synthesis
                                        </p>
                                        <p className="text-[12px] text-[var(--muted)]">
                                            Powered by Google Gemini
                                        </p>
                                    </div>
                                </div>
                                <label className="inline-flex cursor-pointer items-center">
                                    <input
                                        type="checkbox"
                                        checked={enableAi}
                                        onChange={toggleEnableAi}
                                        className="h-5 w-5 cursor-pointer accent-[var(--primary)]"
                                    />
                                </label>
                            </div>

                            <p className="text-[13px] leading-[19px] text-[var(--muted)]">
                                {enableAi
                                    ? "Enabled: Sends only sanitized metadata and deterministic fact projections (never raw source code or secrets) to Gemini to generate high-level architectural explanations."
                                    : "Disabled (Default): Analysis runs purely deterministically using local AST parsers and graph engines without external AI calls."}
                            </p>

                            {enableAi && (
                                <Badge variant="info" icon={<ShieldCheck size={14} aria-hidden />} className="normal-case tracking-normal text-[12px]">
                                    Closed-World Grounding • Fact-ID Whitelisted
                                </Badge>
                            )}
                        </div>

                        <div className="space-y-3 pt-2">
                            <Button
                                size="lg"
                                className="w-full"
                                onClick={startAnalysis}
                                disabled={isAnalyzing || selectedDomains.length === 0}
                                iconRight={isAnalyzing ? undefined : <ArrowRight size={16} aria-hidden />}
                            >
                                {isAnalyzing ? "Analyzing Repository..." : "Start Full Analysis"}
                            </Button>
                            <p className="text-center text-[13px] leading-[19px] text-[var(--muted)]">
                                Pure static analysis. Zero code or script execution.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* 4. Live Progress Modal / Overlay during Analysis */}
            {isAnalyzing && (
                <div className={`${DIALOG_BACKDROP} z-50 flex items-center justify-center p-4`}>
                    <div className={`${DIALOG_SURFACE} w-full max-w-md space-y-6 p-6`}>
                        <div>
                            <h4 className={HEADING}>
                                Analyzing Repository
                            </h4>
                            <p className={`mt-1 ${EYEBROW}`}>
                                {progress?.status || "QUEUED"}
                            </p>
                        </div>

                        {/* Progress (Roller) */}
                        <Roller
                            value={progress?.progressPercent || 0}
                            label={progress?.stageMessage || "Initializing analysis pipeline..."}
                        />

                        <p className="text-center text-[13px] leading-[19px] text-[var(--muted)]">
                            Scanning manifests, extracting AST facts, and validating technology evidence.
                        </p>
                    </div>
                </div>
            )}

            {/* 5. Deep Intelligence Explorers (Wave 2) */}
            {result && (
                <div className="space-y-6 border-t border-[var(--ink)] pt-8">
                    <RepositoryAnalyzerNotes warnings={result.warnings} />
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                            <h3 className="font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)]">Intelligence Explorers</h3>
                            <p className="text-[14px] text-[var(--muted)]">Explore architectural insights, dependencies, and hotspots.</p>
                        </div>
                        <div className={TAB_STRIP}>
                            <button onClick={() => setActiveExplorerTab("hotspot")} className={tabClass(activeExplorerTab === "hotspot")}>
                                Hotspots
                            </button>
                            <button onClick={() => setActiveExplorerTab("flow")} className={tabClass(activeExplorerTab === "flow")}>
                                Execution Flow
                            </button>
                            <button onClick={() => setActiveExplorerTab("impact")} className={tabClass(activeExplorerTab === "impact")}>
                                Blast Radius
                            </button>
                        </div>
                    </div>

                    <div className="mt-6">
                        {activeExplorerTab === "hotspot" && <HotspotExplorer result={result} />}
                        {activeExplorerTab === "flow" && <FlowExplorer result={result} />}
                        {activeExplorerTab === "impact" && <ImpactExplorer result={result} />}
                    </div>
                </div>
            )}
        </div>
    );
}
