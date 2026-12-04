"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
    ArrowLeft,
    Download,
    Check,
    Copy,
    FolderTree,
    Cpu,
    Boxes,
    Terminal,
    KeyRound,
    Network,
    TestTube2,
    Rocket,
    GitBranch,
    Eye,
    Clock,
    CheckCircle2,
    AlertTriangle,
    Layers,
    GitFork,
    Flame,
    Activity,
    Workflow,
    FileText,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import {
    EMPTY_BED,
    EYEBROW,
    HEADING,
    INSET,
    PANEL,
    SUBHEADING,
    STAT_VALUE,
    TABLE,
    TABLE_WRAP,
    TAB_STRIP,
    TBODY,
    TD,
    TD_MONO,
    TEXT_ACTION,
    TH,
    THEAD,
    TITLE,
    TR,
    tabClass,
} from "./analyzerStyles";
import { useSharedTool } from "@/app/(site)/[toolId]/ClientToolLayout";
import {
    useRepositoryAnalyzer,
    ALL_REPORTS,
} from "@/context/RepositoryAnalyzerContext";
import RepositoryMapExplorer from "./explorers/RepositoryMapExplorer";
import ArchitectureExplorer from "./explorers/ArchitectureExplorer";
import EnvironmentTable from "./explorers/EnvironmentTable";
import RepoBriefPanel from "./explorers/RepoBriefPanel";
import DiagramsPanel from "./explorers/DiagramsPanel";
import DocsPanel from "./explorers/DocsPanel";
import FlowExplorer from "./explorers/FlowExplorer";
import ImpactExplorer from "./explorers/ImpactExplorer";
import HotspotExplorer from "./explorers/HotspotExplorer";
import EvidenceExplorer from "./explorers/EvidenceExplorer";
import RepositoryAnalyzerArchitectureSummary from "./RepositoryAnalyzerArchitectureSummary";
import { Evidence } from "@/types/analyzer";
import { normalizeCanonicalAnalysisResult } from "@/lib/analyzer/normalize";
import { NO_ANALYZABLE_MESSAGE, displayRepositoryName, isEmptyAnalysis } from "@/lib/analyzer/presentation";

export default function RepositoryAnalyzerDownload() {
    const router = useRouter();
    const { toolId, setFile } = useSharedTool();
    const {
        source,
        result,
        enableAi,
        evidenceModalTech,
        openEvidenceModal,
        closeEvidenceModal,
        reset,
    } = useRepositoryAnalyzer();

    const [activeTab, setActiveTab] = useState<string>("Project Structure");
    const [activeExplorerTab, setActiveExplorerTab] = useState<"topology" | "flow" | "impact" | "hotspot">("topology");
    const [copiedIndex, setCopiedIndex] = useState<string | null>(null);

    // Empty state guard if accessed directly without result
    if (!result || !source) {
        return (
            <div className="mx-auto max-w-lg px-4 py-16">
                <div className={`${EMPTY_BED} p-8`}>
                    <div className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--background)] text-[var(--foreground)]">
                        <GitBranch size={32} aria-hidden />
                    </div>
                    <h3 className="mt-6 font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)]">
                        No analysis results available
                    </h3>
                    <p className="mt-2 text-[14px] leading-5 text-[var(--muted)]">
                        Please select a project repository and run the analysis first.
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
                        Start Analysis
                    </Button>
                </div>
            </div>
        );
    }

    const reportIcons: Record<string, React.ReactNode> = {
        "Project Structure": <FolderTree size={18} className="text-[var(--muted)]" aria-hidden />,
        "Technology Stack": <Cpu size={18} className="text-[var(--muted)]" aria-hidden />,
        "Dependencies": <Boxes size={18} className="text-[var(--muted)]" aria-hidden />,
        "Setup & Run Guide": <Terminal size={18} className="text-[var(--muted)]" aria-hidden />,
        "Environment Configuration": <KeyRound size={18} className="text-[var(--muted)]" aria-hidden />,
        "API Overview": <Network size={18} className="text-[var(--muted)]" aria-hidden />,
        "Testing": <TestTube2 size={18} className="text-[var(--muted)]" aria-hidden />,
        "Deployment": <Rocket size={18} className="text-[var(--muted)]" aria-hidden />,
        "Diagrams": <Workflow size={18} className="text-[var(--muted)]" aria-hidden />,
        "Docs": <FileText size={18} className="text-[var(--muted)]" aria-hidden />,
    };

    // Diagrams and Docs only exist on results that carry them (older stored results do not).
    const resultTabs: { id: string; title: string }[] = [
        ...ALL_REPORTS.map((r) => ({ id: r.id, title: r.title })),
        ...(result.diagrams?.length ? [{ id: "Diagrams", title: "Diagrams" }] : []),
        ...(result.docs?.length ? [{ id: "Docs", title: "Docs" }] : []),
    ];

    const copyText = (text: string, id: string) => {
        navigator.clipboard.writeText(text);
        setCopiedIndex(id);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    // Generate comprehensive Markdown from canonical result
    const generateMarkdown = (): string => {
        const res = normalizeCanonicalAnalysisResult(result);
        const repoName = displayRepositoryName(res.repository.name, source?.name);
        let md = `# Architecture Analysis Report: ${repoName}\n\n`;
        md += `> Generated by Platen PDF Repository Analyzer (Engine: \`${res.provenance.engine}\` v${res.provenance.engineVersion})\n\n`;

        // Section 1: Executive Summary
        md += `## 1. Executive Summary\n\n`;
        md += `- **Repository Name:** \`${repoName}\`\n`;
        md += `- **Analysis Timestamp:** \`${new Date(res.createdAt).toUTCString()}\`\n`;
        md += `- **Complexity Tier:** \`${res.provenance.complexityTier}\` (Score: ${res.provenance.complexityScore})\n`;
        md += `- **Analysis Duration:** ${res.provenance.durationMs} ms\n`;
        if (res.intelligence?.scorecard) {
            md += `- **Overall Architecture Grade:** \`Grade ${res.intelligence.scorecard.overallGrade}\` (Score: ${res.intelligence.scorecard.overallScore.toFixed(1)}/100)\n`;
        }
        if (res.metrics.languages && res.metrics.languages.length > 0) {
            md += `- **Primary Languages:** ${res.metrics.languages.map(l => `${l.name} (${l.percentage.toFixed(1)}%)`).join(", ")}\n`;
        }
        const aiSummary = res.ai || res.architectureSummary;
        if (aiSummary?.summary) {
            md += `\n**AI Synthesis:** ${aiSummary.summary}\n`;
        }
        md += `\n`;

        // Section 2: Repository Overview
        md += `## 2. Repository Overview\n\n`;
        md += `| Metric | Value |\n|---|---|\n`;
        md += `| Total Discovered Files | ${res.metrics.totalFiles} |\n`;
        md += `| Included Files Analyzed | ${res.metrics.includedFiles} |\n`;
        md += `| Excluded Files | ${res.metrics.excludedFiles} |\n`;
        md += `| Total File Size | ${(res.metrics.totalBytes / (1024 * 1024)).toFixed(2)} MB (${res.metrics.totalBytes} bytes) |\n`;
        if (res.repository.defaultBranch) {
            md += `| Default Branch | \`${res.repository.defaultBranch}\` |\n`;
        }
        if (res.repository.commitHash) {
            md += `| Commit Hash | \`${res.repository.commitHash}\` |\n`;
        }
        md += `| Runtime Dependencies | ${res.dependencies.runtime.length} |\n`;
        md += `| Development / Optional / Indirect Dependencies | ${res.dependencies.development.length} |\n`;
        md += `| Static API Routes | ${res.routes.length} |\n\n`;

        // Section 3: Project Structure
        md += `## 3. Project Structure\n\n`;
        if (res.structure) {
            md += `Structured inventory contains **${res.structure.totalDirs}** directories and **${res.structure.totalFiles}** files.\n\n`;
        }
        if (res.structureTree) {
            md += `\`\`\`text\n${res.structureTree}\n\`\`\`\n\n`;
        } else {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 4: Technology Stack
        md += `## 4. Technology Stack\n\n`;
        if (res.technologies.length === 0) {
            md += `No findings were produced by this analyzer.\n\n`;
        } else {
            md += `| Technology | Category | Confidence | Version | Negative Assertions Passed |\n|---|---|---|---|---|\n`;
            res.technologies.forEach((t) => {
                const ver = t.version ? `\`${t.version}\`` : "-";
                const neg = t.negativeAssertionsPassed && t.negativeAssertionsPassed.length > 0 ? t.negativeAssertionsPassed.join(", ") : "-";
                md += `| **${t.name}** | ${t.category} | \`${t.confidence}\` | ${ver} | ${neg} |\n`;
            });
            md += `\n`;
        }

        // Section 5: Architecture / System Topology
        md += `## 5. Architecture / System Topology\n\n`;
        const archList = res.intelligence?.architecture || [];
        if (archList.length > 0) {
            md += `| Tier | Entity ID | Epistemic Confidence | Evidence Count |\n|---|---|---|---|\n`;
            archList.forEach((comp) => {
                md += `| **${comp.tier}** | \`${comp.entityId}\` | \`${comp.confidence}\` | ${comp.evidence?.length || 0} |\n`;
            });
            md += `\n`;
        } else if (res.deployment.dockerAvailable || res.routes.length > 0) {
            md += `- **API Layer:** Detected REST/HTTP endpoints and service controllers.\n`;
            if (res.deployment.dockerAvailable) {
                md += `- **Containerization / Deployment:** Docker container deployment enabled.\n`;
            }
            md += `\n`;
        } else {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 6: Entities
        md += `## 6. Entities\n\n`;
        const entities = res.graph?.entities || [];
        if (entities.length > 0) {
            md += `Total canonical entities extracted: **${entities.length}**\n\n`;
            md += `| Entity ID | Kind | Name | Relative Path |\n|---|---|---|---|\n`;
            const limit = Math.min(entities.length, 40);
            for (let i = 0; i < limit; i++) {
                const e = entities[i];
                md += `| \`${e.id}\` | \`${e.kind}\` | \`${e.name}\` | \`${e.path || "-"}\` |\n`;
            }
            if (entities.length > limit) {
                md += `\n*(Showing ${limit} of ${entities.length} canonical entities)*\n`;
            }
            md += `\n`;
        } else {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 7: Relationship Graph
        md += `## 7. Relationship Graph\n\n`;
        const gm = res.graphMetrics;
        if (gm) {
            md += `| Graph Metric | Value |\n|---|---|\n`;
            md += `| Total Nodes (Entities) | ${gm.entityCount} |\n`;
            md += `| Total Edges (Relationships) | ${gm.edgeCount} |\n`;
            md += `| Confirmed Edges | ${gm.confirmedEdgeCount} |\n`;
            md += `| Inferred Edges | ${gm.inferredEdgeCount} |\n`;
            md += `| Evidence Coverage | ${gm.evidenceCoveragePct.toFixed(1)}% |\n`;
            md += `| Dependency Cycles | ${gm.cycleCount} |\n`;
            md += `| Orphan Entities | ${gm.orphanEntityCount} |\n`;
            md += `| Unresolved References | ${gm.unresolvedReferences} |\n\n`;
        } else {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 8: Execution Flows
        md += `## 8. Execution Flows\n\n`;
        const flowList = res.intelligence?.flow || [];
        if (flowList.length > 0) {
            flowList.forEach((flow, idx) => {
                md += `### Flow ${idx + 1}: \`${flow.id}\`\n\n`;
                flow.steps.forEach((step) => {
                    md += `- **${step.action}**: \`${step.entityId}\` → \`${step.targetId}\` *(Confidence: \`${step.confidence}\`)*\n`;
                });
                md += `\n`;
            });
        } else {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 9: API / Entry Points
        md += `## 9. API / Entry Points\n\n`;
        if (res.routes.length === 0) {
            md += `No findings were produced by this analyzer.\n\n`;
        } else {
            md += `| Method | Endpoint Path | Inferred Handler | Auth Required | Source File |\n|---|---|---|---|---|\n`;
            res.routes.forEach((r) => {
                const sf = r.lineNumber ? `${r.sourceFile}:${r.lineNumber}` : r.sourceFile;
                md += `| **${r.method}** | \`${r.path}\` | \`${r.inferredHandler || "inline"}\` | ${r.authRequired ? "Yes" : "No"} | \`${sf}\` |\n`;
            });
            md += `\n`;
        }

        // Section 10: Change Impact Analysis
        md += `## 10. Change Impact Analysis\n\n`;
        const impactMap = res.intelligence?.impact || {};
        const impactEntries = Object.entries(impactMap);
        if (impactEntries.length > 0) {
            md += `| Target Entity | Blast Radius (Direct / Indirect) | Affected Routes | Affected Services | Risk Score |\n|---|---|---|---|---|\n`;
            impactEntries.forEach(([entId, imp]) => {
                md += `| \`${entId}\` | ${imp.directDependents} direct / ${imp.indirectDependents} indirect | ${imp.affectedRoutes} | ${imp.affectedServices} | \`${imp.riskScore}\` |\n`;
            });
            md += `\n`;
        } else {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 11: Engineering Hotspots
        md += `## 11. Engineering Hotspots\n\n`;
        const hotspotList = res.intelligence?.hotspots || [];
        if (hotspotList.length > 0) {
            md += `| Entity | Fan-In | Fan-Out | Centrality | Complexity | Tested | Hotspot Metric |\n|---|---|---|---|---|---|---|\n`;
            hotspotList.forEach((hs) => {
                md += `| \`${hs.entityId}\` | ${hs.fanIn} | ${hs.fanOut} | ${hs.centrality.toFixed(2)} | ${hs.complexity.toFixed(1)} | ${hs.isTested ? "YES" : "NO"} | **${hs.hotspotMetric.toFixed(1)}** |\n`;
            });
            md += `\n`;
        } else {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 12: Security Findings
        md += `## 12. Security Findings\n\n`;
        const secList = res.intelligence?.security || [];
        if (secList.length > 0) {
            secList.forEach((sec) => {
                md += `### [${sec.severity}] ${sec.title} (\`${sec.ruleId}\`)\n\n`;
                md += `- **Location:** \`${sec.entityId}\`\n`;
                md += `- **Description:** ${sec.description}\n`;
                if (sec.remediation) {
                    md += `- **Remediation:** ${sec.remediation}\n`;
                }
                md += `- **Confidence:** \`${sec.confidence}\`\n\n`;
            });
        } else {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 13: Test Intelligence
        md += `## 13. Test Intelligence\n\n`;
        const testIntel = res.intelligence?.test;
        if (testIntel && (testIntel.untestedComponents.length > 0 || testIntel.mappings.length > 0)) {
            if (testIntel.untestedComponents.length > 0) {
                md += `### High-FanIn Untested Components\n\n`;
                md += `| Component | Kind | Fan-In |\n|---|---|---|\n`;
                testIntel.untestedComponents.forEach((uc) => {
                    md += `| \`${uc.name}\` | \`${uc.kind}\` | ${uc.fanIn} |\n`;
                });
                md += `\n`;
            }
            if (testIntel.mappings.length > 0) {
                md += `### Test Mappings\n\n`;
                testIntel.mappings.forEach((tm) => {
                    md += `- **${tm.entityName}**: Tests: \`${tm.testFiles.join("`, `")}\`\n`;
                });
                md += `\n`;
            }
        } else if (res.testing.frameworks.length > 0) {
            md += `- **Frameworks:** ${res.testing.frameworks.join(", ")}\n\n`;
        } else {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 14: Architecture Scorecard
        md += `## 14. Architecture Scorecard\n\n`;
        const scorecard = res.intelligence?.scorecard;
        if (scorecard) {
            md += `**Overall Quality Grade:** \`Grade ${scorecard.overallGrade}\` (Score: **${scorecard.overallScore.toFixed(1)}/100**)\n\n`;
            if (scorecard.components && scorecard.components.length > 0) {
                md += `| Component | Grade | Score | Rationale |\n|---|---|---|---|\n`;
                scorecard.components.forEach((comp) => {
                    md += `| **${comp.component}** | \`${comp.grade}\` | ${comp.score.toFixed(0)}% | ${comp.rationale} |\n`;
                });
                md += `\n`;
            }
            if (scorecard.recommendations && scorecard.recommendations.length > 0) {
                md += `### Prioritized Recommendations\n\n`;
                scorecard.recommendations.forEach((rec) => {
                    md += `- **[${rec.priority.toUpperCase()}] ${rec.title}**: ${rec.description}\n`;
                });
                md += `\n`;
            }
        } else {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 15: Evidence & Provenance
        md += `## 15. Evidence & Provenance\n\n`;
        md += `### Engine Provenance\n\n`;
        md += `- **Engine:** \`${res.provenance.engine}\` (v${res.provenance.engineVersion})\n`;
        md += `- **Rules Evaluated:** ${res.provenance.rulesEvaluatedCount}\n`;
        md += `- **Complexity Tier:** \`${res.provenance.complexityTier}\` (Score: ${res.provenance.complexityScore})\n`;
        if (res.provenance.sourceArtifactSha256) {
            md += `- **Source Artifact SHA-256:** \`${res.provenance.sourceArtifactSha256}\`\n`;
        }
        md += `\n`;

        const evList = res.evidence || [];
        if (evList.length > 0) {
            md += `### Canonical Evidence Catalog (${evList.length} items)\n\n`;
            md += `| Evidence ID | Source | File Path | Lines | Detector | Confidence | Description |\n|---|---|---|---|---|---|---|\n`;
            const limit = Math.min(evList.length, 40);
            for (let i = 0; i < limit; i++) {
                const ev = evList[i];
                let lines = "-";
                if (ev.lineStart != null) {
                    lines = ev.lineEnd != null && ev.lineEnd !== ev.lineStart ? `${ev.lineStart}-${ev.lineEnd}` : `${ev.lineStart}`;
                }
                md += `| \`${ev.id}\` | \`${ev.sourceType}\` | \`${ev.filePath}\` | ${lines} | \`${ev.detector}\` | \`${ev.confidence}\` | ${ev.description} |\n`;
            }
            if (evList.length > limit) {
                md += `\n*(Showing ${limit} of ${evList.length} canonical evidence records)*\n`;
            }
            md += `\n`;
        } else {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 16: Environment / Deployment
        md += `## 16. Environment / Deployment\n\n`;
        if (res.environment.variables.length > 0) {
            md += `### Environment Variables\n\n`;
            md += `| Variable | Type | Status | Exposure | Default | Evidence |\n|---|---|---|---|---|---|\n`;
            res.environment.variables.forEach((v) => {
                const status = v.status ?? (v.required ? "required" : "unknown");
                const def = v.defaultValue ? `\`${v.defaultValue.replace(/`/g, "'")}\`` : v.hasDefault ? "yes" : "-";
                const total = v.sourceCount ?? v.references.length;
                const evidence = total > 1 ? `${v.source} (+${total - 1} more)` : v.source;
                md += `| \`${v.name}\` | \`${v.inferredType}\` | ${status} | ${v.exposure ?? "server"} | ${def} | \`${evidence}\` |\n`;
            });
            md += `\n`;
            if (res.environment.envExample) {
                md += `### Generated .env.example\n\n`;
                md += `Names only; secret and masked values are never included.\n\n\`\`\`dotenv\n${res.environment.envExample}\`\`\`\n\n`;
            }
        }
        md += `- **Docker Available:** ${res.deployment.dockerAvailable ? "Yes" : "No"}\n`;
        if (res.deployment.dockerfilePaths.length > 0) {
            md += `- **Dockerfiles:** \`${res.deployment.dockerfilePaths.join("`, `")}\`\n`;
        }
        if (res.deployment.composePaths.length > 0) {
            md += `- **Docker Compose Files:** \`${res.deployment.composePaths.join("`, `")}\`\n`;
        }
        if (res.deployment.ciWorkflows.length > 0) {
            md += `- **CI Workflows:**\n`;
            res.deployment.ciWorkflows.forEach((w) => {
                md += `  - \`${w.name || w.path}\`\n`;
            });
        }
        md += `\n`;

        // Section 17: Dependencies
        md += `## 17. Dependencies\n\n`;
        if (res.dependencies.runtime.length > 0) {
            md += `### Runtime Dependencies\n\n`;
            res.dependencies.runtime.forEach((d) => {
                md += `- \`${d.name}\` (${d.version}) [${d.manager}]\n`;
            });
            md += `\n`;
        }
        if (res.dependencies.development.length > 0) {
            md += `### Development, Optional and Indirect Dependencies\n\n`;
            res.dependencies.development.forEach((d) => {
                md += `- \`${d.name}\` (${d.version}) [${d.manager}${d.scope ? `, ${d.scope}` : ""}]\n`;
            });
            md += `\n`;
        }
        if (res.dependencies.runtime.length === 0 && res.dependencies.development.length === 0) {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 18: Testing
        md += `## 18. Testing\n\n`;
        if (res.testing.frameworks.length > 0) {
            md += `- **Frameworks:** ${res.testing.frameworks.join(", ")}\n`;
        }
        if (res.testing.testCommands.length > 0) {
            md += `### Test Execution Commands\n\n\`\`\`bash\n`;
            res.testing.testCommands.forEach((cmd) => {
                md += `${cmd}\n`;
            });
            md += `\`\`\`\n\n`;
        }
        if (res.testing.frameworks.length === 0 && res.testing.testCommands.length === 0) {
            md += `No findings were produced by this analyzer.\n\n`;
        }

        // Section 19: Limitations / Confidence
        md += `## 19. Limitations / Confidence\n\n`;
        md += `- **Epistemic Confidence Framework:** Findings are strictly tagged as \`CONFIRMED\` (directly proven by manifests/AST), \`STRONGLY_INFERRED\` (high-confidence heuristic matches), or \`WEAKLY_INFERRED\` (indirect signal).\n`;
        md += `- **Deterministic Analysis:** Analysis is 100% reproducible and operates fail-closed on local repository source trees.\n`;
        md += `- **Language Resolution Boundary:** Go, TypeScript, JavaScript, Python, Rust, and Dockerfiles are supported with native AST and manifest extractors.\n`;

        return md;
    };

    const downloadMarkdown = () => {
        const md = generateMarkdown();
        const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${repoDisplayName}-architecture-report.md`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
    };

    const repoDisplayName = displayRepositoryName(result.repository.name, source.name);
    const emptyAnalysis = isEmptyAnalysis(result);

    // One copy button per command row: icon-only, named by the command it copies.
    const copyButton = (cmd: string, id: string) => (
        <IconButton
            variant="ghost"
            size="sm"
            aria-label={`Copy command: ${cmd}`}
            onClick={() => copyText(cmd, id)}
            icon={copiedIndex === id ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
        />
    );

    const commandRow = (c: { cmd: string; source?: string }, id: string) => (
        <div key={id} className={`${INSET} flex items-center justify-between gap-2 p-3 font-mono text-[13px] leading-[18px]`}>
            <span className="min-w-0 break-all text-[var(--foreground)]">
                {c.cmd}
                {c.source && (
                    <span className="block text-[12px] text-[var(--muted)]">from {c.source}</span>
                )}
            </span>
            {copyButton(c.cmd, id)}
        </div>
    );

    return (
        <div className="mx-auto w-full min-w-0 max-w-[1760px] space-y-8 px-4 py-6 sm:px-6 lg:px-10">
            {/* Step Progress Bar */}
            <div className="flex items-center justify-center">
                <nav aria-label="Progress" className={`flex flex-wrap items-center justify-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] px-4 py-1.5 ${EYEBROW}`}>
                    <span>1 Source</span>
                    <span aria-hidden="true">/</span>
                    <span>2 Scoping</span>
                    <span aria-hidden="true">/</span>
                    <span className="flex items-center gap-1.5 font-semibold text-[var(--foreground)]">
                        <span className="flex h-4 min-w-4 items-center justify-center rounded-[var(--radius-press)] bg-[var(--ink)] text-[11px] text-[var(--background)]">3</span>
                        Documentation
                    </span>
                </nav>
            </div>

            {/* Header & Provenance Card */}
            <div className={`${PANEL} space-y-4`}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-4">
                        <div className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-press)] border border-[var(--success)] bg-[var(--success-subtle)] text-[var(--success)]">
                            <CheckCircle2 size={24} aria-hidden />
                        </div>
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <h1 className={`${TITLE} [overflow-wrap:anywhere]`}>
                                    {repoDisplayName}
                                </h1>
                                {emptyAnalysis ? (
                                    <Badge variant="warning">Nothing to analyze</Badge>
                                ) : (
                                    <Badge variant="success">Analysis Complete</Badge>
                                )}
                            </div>
                            <p className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[12px] text-[var(--muted)]">
                                <span>Tier: {result.provenance.complexityTier}</span>
                                <span aria-hidden="true">•</span>
                                <span className="flex items-center gap-1">
                                    <Clock size={12} aria-hidden />
                                    {result.provenance.durationMs}ms
                                </span>
                                <span aria-hidden="true">•</span>
                                <span>{result.metrics.totalFiles} files</span>
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <Button size="sm" onClick={downloadMarkdown} iconLeft={<Download size={14} aria-hidden />}>
                            Export Markdown
                        </Button>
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
                            New Analysis
                        </Button>
                    </div>
                </div>
            </div>

            {emptyAnalysis && (
                <div
                    role="status"
                    data-testid="analyzer-empty-state"
                    className={`${EMPTY_BED} p-6`}
                >
                    <AlertTriangle size={20} className="mx-auto mb-2 text-[var(--warning)]" aria-hidden />
                    <h2 className="font-display text-[18px] font-medium leading-6 text-[var(--foreground)]">{NO_ANALYZABLE_MESSAGE}</h2>
                    <p className="mx-auto mt-2 max-w-xl text-[13px] leading-[19px] text-[var(--muted)]">
                        The repository contained {result.metrics.includedFiles} file{result.metrics.includedFiles === 1 ? "" : "s"}, but none
                        were source, configuration or manifest files the analyzer can describe (for example, only images or binaries).
                        Check your exclusions or choose a different repository.
                    </p>
                </div>
            )}

            {/* AI Architecture Synthesis */}
            <RepositoryAnalyzerArchitectureSummary
                summary={result.ai || result.architectureSummary}
                aiRequested={enableAi}
            />

            {/* Repo brief (server-generated; absent on older results) */}
            <RepoBriefPanel
                brief={result.brief}
                approxTokens={result.briefApproxTokens}
                repoName={result.repository.name}
            />

            {/* Interactive Relationship & Intelligence Explorers */}
            <div className={`${PANEL} space-y-6`}>
                <div className="flex flex-col justify-between gap-4 border-b border-[var(--outline)] pb-4 lg:flex-row lg:items-end">
                    <div>
                        <h2 className={HEADING}>
                            Interactive Architecture Explorers
                        </h2>
                        <p className="text-[13px] text-[var(--muted)]">
                            Explore semantic relationship graphs, blast radius, execution flows, and engineering hotspots.
                        </p>
                    </div>
                    <div className={`${TAB_STRIP} max-w-full border-b-0`}>
                        <button type="button" onClick={() => setActiveExplorerTab("topology")} className={tabClass(activeExplorerTab === "topology")}>
                            <Layers size={14} aria-hidden />
                            Topology
                        </button>
                        <button type="button" onClick={() => setActiveExplorerTab("flow")} className={tabClass(activeExplorerTab === "flow")}>
                            <Activity size={14} aria-hidden />
                            Flows
                        </button>
                        <button type="button" onClick={() => setActiveExplorerTab("impact")} className={tabClass(activeExplorerTab === "impact")}>
                            <GitFork size={14} aria-hidden />
                            Change Impact
                        </button>
                        <button type="button" onClick={() => setActiveExplorerTab("hotspot")} className={tabClass(activeExplorerTab === "hotspot")}>
                            <Flame size={14} aria-hidden />
                            Hotspots & Scorecard
                        </button>
                    </div>
                </div>

                {activeExplorerTab === "topology" && <ArchitectureExplorer result={result} />}
                {activeExplorerTab === "flow" && <FlowExplorer result={result} />}
                {activeExplorerTab === "impact" && <ImpactExplorer result={result} />}
                {activeExplorerTab === "hotspot" && <HotspotExplorer result={result} />}
            </div>

            {/* 8 Documentation Domain Tabs */}
            <div className={`${PANEL} min-w-0 space-y-6`}>
                {/* Tab Navigation */}
                <div className={TAB_STRIP}>
                    {resultTabs.map((r) => (
                        <button
                            key={r.id}
                            type="button"
                            onClick={() => setActiveTab(r.id)}
                            className={tabClass(activeTab === r.id)}
                        >
                            {reportIcons[r.id]}
                            {r.title}
                        </button>
                    ))}
                </div>

                {/* Tab Content 1: Project Structure */}
                {activeTab === "Project Structure" && (
                    <div className="space-y-6">
                        <div className="flex items-center justify-between gap-2">
                            <h3 className={SUBHEADING}>
                                Directory Hierarchy & Filesystem Layout
                            </h3>
                            <button
                                type="button"
                                onClick={() => copyText(result.structureTree, "tree")}
                                className={TEXT_ACTION}
                            >
                                {copiedIndex === "tree" ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
                                {copiedIndex === "tree" ? "Copied" : "Copy Tree"}
                            </button>
                        </div>

                        <div className="h-[500px]">
                            <RepositoryMapExplorer result={result} />
                        </div>

                        {/* Language Distribution Breakdown */}
                        {result.metrics.languages.length > 0 && (
                            <div className="space-y-3 pt-2">
                                <h4 className={EYEBROW}>
                                    Language Distribution
                                </h4>
                                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                                    {result.metrics.languages.map((l) => (
                                        <div
                                            key={l.name}
                                            className={`${INSET} p-3 text-center`}
                                        >
                                            <p className="text-[13px] font-semibold text-[var(--foreground)]">{l.name}</p>
                                            <p className={STAT_VALUE}>
                                                {l.percentage.toFixed(1)}%
                                            </p>
                                            <p className="font-mono text-[12px] tabular-nums text-[var(--muted)]">
                                                {l.fileCount} files ({Math.round(l.bytes / 1024)} KB)
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* Tab Content 2: Technology Stack */}
                {activeTab === "Technology Stack" && (
                    <div className="space-y-4">
                        <h3 className={SUBHEADING}>
                            Evidence-Based Technology Detection ({result.technologies.length})
                        </h3>

                        {result.technologies.length === 0 ? (
                            <p className="text-[13px] italic text-[var(--muted)]">
                                No specific technologies or frameworks detected.
                            </p>
                        ) : (
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {result.technologies.map((tech) => (
                                    <div
                                        key={tech.id}
                                        className={`${INSET} flex flex-col justify-between space-y-3 p-4`}
                                    >
                                        <div>
                                            <div className="flex items-center justify-between gap-2">
                                                <h4 className="text-[15px] font-semibold text-[var(--foreground)]">
                                                    {tech.name}
                                                </h4>
                                                <Badge variant={tech.confidence === "confirmed" ? "success" : "info"}>
                                                    {tech.confidence}
                                                </Badge>
                                            </div>
                                            <p className="mt-0.5 text-[12px] capitalize text-[var(--muted)]">
                                                {tech.category} {tech.version ? `• v${tech.version}` : ""}
                                            </p>
                                        </div>

                                        {tech.negativeAssertionsPassed && tech.negativeAssertionsPassed.length > 0 && (
                                            <div className="text-[12px] text-[var(--foreground)]">
                                                ✓ Negated: {tech.negativeAssertionsPassed.join(", ")}
                                            </div>
                                        )}

                                        <Button variant="secondary" size="sm" onClick={() => openEvidenceModal(tech)} iconLeft={<Eye size={12} aria-hidden />} className="w-full">
                                            Inspect Proof ({tech.evidence.length})
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {/* Tab Content 3: Dependencies */}
                {activeTab === "Dependencies" && (
                    <div className="space-y-6">
                        {/* Runtime Dependencies */}
                        <div className="space-y-3">
                            <h3 className={SUBHEADING}>
                                Runtime Dependencies ({result.dependencies.runtime.length})
                            </h3>
                            {result.dependencies.runtime.length === 0 ? (
                                <p className="text-[13px] italic text-[var(--muted)]">
                                    No runtime dependencies declared.
                                </p>
                            ) : (
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {result.dependencies.runtime.map((d, i) => (
                                        <div
                                            key={`${d.name}-${i}`}
                                            className={`${INSET} flex items-center justify-between gap-2 p-2.5`}
                                        >
                                            <span className="max-w-[160px] truncate font-mono text-[13px] font-medium text-[var(--foreground)]">
                                                {d.name}
                                            </span>
                                            <Badge variant="neutral" className="normal-case tracking-normal">
                                                {d.version || "latest"}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Dev Dependencies */}
                        <div className="space-y-3 pt-2">
                            <h3 className={SUBHEADING}>
                                Development, Optional &amp; Indirect ({result.dependencies.development.length})
                            </h3>
                            {result.dependencies.development.length === 0 ? (
                                <p className="text-[13px] italic text-[var(--muted)]">
                                    No development, optional or indirect dependencies declared.
                                </p>
                            ) : (
                                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                                    {result.dependencies.development.map((d, i) => (
                                        <div
                                            key={`${d.name}-${i}`}
                                            className={`${INSET} flex items-center justify-between gap-2 p-2.5`}
                                        >
                                            <span className="max-w-[160px] truncate font-mono text-[13px] font-medium text-[var(--foreground)]">
                                                {d.name}
                                            </span>
                                            <span className="flex items-center gap-1.5">
                                                {d.scope && (
                                                    <Badge variant="neutral" className="normal-case tracking-normal">
                                                        {d.scope}
                                                    </Badge>
                                                )}
                                                <Badge variant="neutral" className="normal-case tracking-normal">
                                                    {d.version || "not pinned"}
                                                </Badge>
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Tab Content 4: Setup & Run Guide */}
                {activeTab === "Setup & Run Guide" && (
                    <div className="space-y-6">
                        {result.setup.prerequisites.length === 0 &&
                            result.setup.installCommands.length === 0 &&
                            result.setup.runCommands.length === 0 && (
                                <div className={`${INSET} space-y-2 p-4 text-[13px]`}>
                                    <p className="font-semibold text-[var(--foreground)]">
                                        {result.setup.message || "No setup commands detected"}
                                    </p>
                                    {result.setup.searchedFor && result.setup.searchedFor.length > 0 && (
                                        <p className="text-[var(--muted)]">
                                            Looked for: {result.setup.searchedFor.join(", ")}
                                        </p>
                                    )}
                                </div>
                            )}

                        {/* Prerequisites */}
                        {result.setup.prerequisites.length > 0 && (
                            <div className="space-y-2">
                                <h3 className={EYEBROW}>
                                    Prerequisites
                                </h3>
                                <ul className="list-disc space-y-1 pl-5 text-[14px] text-[var(--foreground)] marker:text-[var(--muted)]">
                                    {result.setup.prerequisites.map((p, i) => (
                                        <li key={i}>{p}</li>
                                    ))}
                                </ul>
                            </div>
                        )}

                        {/* Install Commands */}
                        {result.setup.installCommands.length > 0 && (
                            <div className="space-y-2">
                                <h3 className={EYEBROW}>
                                    Installation Commands
                                </h3>
                                {result.setup.installCommands.map((c, i) => commandRow(c, `install-${i}`))}
                            </div>
                        )}

                        {/* Run Commands */}
                        {result.setup.runCommands.length > 0 && (
                            <div className="space-y-2">
                                <h3 className={EYEBROW}>
                                    Execution Commands
                                </h3>
                                {result.setup.runCommands.map((c, i) => commandRow(c, `run-${i}`))}
                            </div>
                        )}
                    </div>
                )}

                {/* Tab Content 5: Environment Configuration */}
                {activeTab === "Environment Configuration" && (
                    <div className="space-y-4">
                        <h3 className={SUBHEADING}>
                            Inferred Environment Variables ({result.environment.variables.length})
                        </h3>

                        {result.environment.variables.length === 0 ? (
                            <p className="text-[13px] italic text-[var(--muted)]">
                                No environment variables detected in templates, source reads or deployment files.
                            </p>
                        ) : (
                            <EnvironmentTable
                                variables={result.environment.variables}
                                envExample={result.environment.envExample}
                            />
                        )}
                    </div>
                )}

                {/* Tab Content 6: API Overview */}
                {activeTab === "API Overview" && (
                    <div className="space-y-4">
                        <h3 className={SUBHEADING}>
                            Detected API Endpoints & Routes ({result.routes.length})
                        </h3>

                        {result.routes.length === 0 ? (
                            <p className="text-[13px] italic text-[var(--muted)]">
                                No static REST or RPC endpoints detected.
                            </p>
                        ) : (
                            <div className={TABLE_WRAP}>
                                <table className={TABLE}>
                                    <thead className={THEAD}>
                                        <tr>
                                            <th className={TH}>Method</th>
                                            <th className={TH}>Endpoint Path</th>
                                            <th className={TH}>Source File</th>
                                            <th className={TH}>Handler</th>
                                        </tr>
                                    </thead>
                                    <tbody className={TBODY}>
                                        {result.routes.map((r, i) => (
                                            <tr key={i} className={TR}>
                                                <td className={TD}>
                                                    <Badge variant="code">{r.method}</Badge>
                                                </td>
                                                <td className={`${TD_MONO} font-semibold text-[var(--foreground)]`}>
                                                    {r.path}
                                                </td>
                                                <td className={`${TD_MONO} text-[12px] text-[var(--muted)]`}>
                                                    {r.sourceFile}
                                                    {r.lineNumber ? `:${r.lineNumber}` : ""}
                                                </td>
                                                <td className={`${TD_MONO} text-[12px] text-[var(--muted)]`}>
                                                    {r.inferredHandler || "inline"}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}

                {/* Tab Content 7: Testing */}
                {activeTab === "Testing" && (
                    <div className="space-y-4">
                        <h3 className={SUBHEADING}>
                            Testing Frameworks & Test Commands
                        </h3>

                        <div className={`${INSET} space-y-3 p-4`}>
                            <div>
                                <p className="text-[13px] font-semibold text-[var(--muted)]">
                                    Detected Test Frameworks:
                                </p>
                                <div className="flex flex-wrap gap-2 pt-1">
                                    {result.testing.frameworks.length === 0 ? (
                                        <span className="text-[13px] italic text-[var(--muted)]">None detected</span>
                                    ) : (
                                        result.testing.frameworks.map((f, i) => (
                                            <Badge key={i} variant="neutral" className="normal-case tracking-normal text-[12px]">
                                                {f}
                                            </Badge>
                                        ))
                                    )}
                                </div>
                            </div>

                            {result.testing.testCommands.length > 0 && (
                                <div className="pt-2">
                                    <p className="text-[13px] font-semibold text-[var(--muted)]">
                                        Test Commands:
                                    </p>
                                    <div className="space-y-2 pt-1">
                                        {result.testing.testCommands.map((cmd, i) => (
                                            <div
                                                key={i}
                                                className="flex items-center justify-between gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-2.5 font-mono text-[13px]"
                                            >
                                                <span className="min-w-0 break-all">{cmd}</span>
                                                {copyButton(cmd, `test-${i}`)}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {activeTab === "Diagrams" && <DiagramsPanel diagrams={result.diagrams} repoName={result.repository.name} />}
                {activeTab === "Docs" && <DocsPanel docs={result.docs} repoName={result.repository.name} />}

                {/* Tab Content 8: Deployment */}
                {activeTab === "Deployment" && (
                    <div className="space-y-4">
                        <h3 className={SUBHEADING}>
                            Containerization & CI/CD Pipelines
                        </h3>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div className={`${INSET} space-y-2 p-4`}>
                                <p className="text-[14px] font-semibold text-[var(--foreground)]">
                                    Docker Available
                                </p>
                                <p className={STAT_VALUE.replace("mt-1 ", "")}>
                                    {result.deployment.dockerAvailable ? "Yes" : "No"}
                                </p>
                                {result.deployment.dockerfilePaths.length > 0 && (
                                    <p className="font-mono text-[12px] text-[var(--muted)] [overflow-wrap:anywhere]">
                                        {result.deployment.dockerfilePaths.join(", ")}
                                    </p>
                                )}
                            </div>

                            <div className={`${INSET} space-y-2 p-4`}>
                                <p className="text-[14px] font-semibold text-[var(--foreground)]">
                                    CI/CD Workflows
                                </p>
                                <p className={STAT_VALUE.replace("mt-1 ", "")}>
                                    {result.deployment.ciWorkflows.length} Workflows
                                </p>
                                {result.deployment.ciWorkflows.length > 0 && (
                                    <ul className="space-y-0.5 font-mono text-[12px] text-[var(--muted)]">
                                        {result.deployment.ciWorkflows.map((w, i) => (
                                            <li key={i} className="[overflow-wrap:anywhere]">{w.name || w.path}</li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Evidence Inspector Modal */}
            {evidenceModalTech && (
                <EvidenceExplorer
                    isOpen={!!evidenceModalTech}
                    onClose={closeEvidenceModal}
                    title={evidenceModalTech.name}
                    evidenceList={evidenceModalTech.evidence.map((ev, i) => ({
                        id: `tech-ev-${i}`,
                        sourceType: "technology",
                        filePath: ev.filePath,
                        lineStart: ev.lineNumber,
                        lineEnd: ev.lineNumber,
                        symbol: null,
                        detector: ev.ruleType,
                        confidence: evidenceModalTech.confidence === "confirmed" ? "CONFIRMED" : "STRONGLY_INFERRED",
                        description: ev.detail
                    })) as unknown as Evidence[]}
                    negativeAssertions={evidenceModalTech.negativeAssertionsPassed}
                />
            )}
        </div>
    );
}
