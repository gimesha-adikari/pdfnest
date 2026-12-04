import React, { useState } from "react";
import { CanonicalAnalysisResult, ComponentDescription, Evidence } from "../../../types/analyzer";
import { Boxes, Layers, Server, Code, Database, Cpu } from "lucide-react";
import EvidenceExplorer from "./EvidenceExplorer";
import { EYEBROW, HEADING, INSET, PANEL, optionClass } from "../analyzerStyles";

interface ArchitectureExplorerProps {
    result: CanonicalAnalysisResult;
}

/** "." is the repository root. */
function moduleLabel(path: string): string {
    return path === "." ? "(root)" : path;
}

const VISIBLE_DEPENDENCIES = 5;

/** Compact "Depends on" list: top entries visible, the rest behind a collapsed "+N more". Renders nothing when empty. */
export function ModuleDependsOn({ items }: { items?: { name: string; imports: number }[] }) {
    if (!items || items.length === 0) return null;
    const visible = items.slice(0, VISIBLE_DEPENDENCIES);
    const rest = items.slice(VISIBLE_DEPENDENCIES);
    const row = (d: { name: string; imports: number }) => (
        <li key={d.name} className="flex justify-between gap-2">
            <span className="truncate">{d.name}</span>
            <span className="shrink-0 tabular-nums">{d.imports}</span>
        </li>
    );
    return (
        <div className="px-2 text-[11px] text-[var(--muted)]">
            <div className={`mb-0.5 ${EYEBROW}`}>Depends on</div>
            <ul className="space-y-0.5">{visible.map(row)}</ul>
            {rest.length > 0 && (
                <details>
                    <summary className="cursor-pointer select-none mt-0.5">+{rest.length} more</summary>
                    <ul className="space-y-0.5 mt-0.5">{rest.map(row)}</ul>
                </details>
            )}
        </div>
    );
}

export default function ArchitectureExplorer({ result }: ArchitectureExplorerProps) {
    const [selectedComponent, setSelectedComponent] = useState<ComponentDescription | null>(null);

    const archComponents = result.intelligence?.architecture || [];
    const graphEntities = result.graph?.entities || [];
    const summary = result.ai || result.architectureSummary;

    // 1. If deterministic architecture intelligence exists, build tiers from it
    let tiers: { name: string; items: ComponentDescription[]; icon: React.ReactNode }[] = [];

    if (archComponents.length > 0) {
        const tierMap: Record<string, ComponentDescription[]> = {
            Frontend: [],
            API: [],
            Queue: [],
            Worker: [],
            Storage: [],
            Database: [],
            Deployment: [],
        };

        archComponents.forEach(ac => {
            const rawEntityId = ac.entityId || (ac as unknown as { EntityID?: string }).EntityID || "";
            const ent = graphEntities.find(e => e.id === rawEntityId);
            const name = ac.path
                ? moduleLabel(ac.path)
                : ent ? ent.name : rawEntityId ? rawEntityId.replace(/^[^:]+:/, "") : "Unknown Component";
            const factIds = (ac.evidence || []).map(e => e.id).filter(Boolean);
            const tier = ac.tier || (ac as unknown as { Tier?: string }).Tier || "API";
            const confidence = ac.confidence || (ac as unknown as { Confidence?: string }).Confidence || "CONFIRMED";
            const comp: ComponentDescription = {
                name,
                role: `${tier} Component (${confidence})`,
                factIds,
                dependsOn: (ac.dependsOn || [])
                    .map(d => ({ name: moduleLabel(d.targetId.replace(/^[^:]+:/, "")), imports: d.imports }))
                    .sort((a, b) => b.imports - a.imports || a.name.localeCompare(b.name)),
            };
            if (tierMap[tier]) {
                tierMap[tier].push(comp);
            } else {
                tierMap[tier] = [comp];
            }
        });

        const tierIcons: Record<string, React.ReactNode> = {
            Frontend: <Layers size={16} />,
            API: <Server size={16} />,
            Queue: <Cpu size={16} />,
            Worker: <Cpu size={16} />,
            Storage: <Database size={16} />,
            Database: <Database size={16} />,
            Deployment: <Boxes size={16} />,
        };

        tiers = Object.entries(tierMap)
            .filter(([_, items]) => items.length > 0)
            .map(([tierName, items]) => ({
                name: tierName,
                items,
                icon: tierIcons[tierName] || <Boxes size={16} />,
            }));
    } else if (graphEntities.length > 0) {
        // Build tiers from graph entity kinds
        const routes = graphEntities.filter(e => e.kind === "route").map(e => ({ name: e.name, role: "API Route Endpoint", factIds: (e.evidence || []).map(ev => ev.id) }));
        const services = graphEntities.filter(e => e.kind === "service" || e.kind === "symbol").map(e => ({ name: e.name, role: "Service / Symbol", factIds: (e.evidence || []).map(ev => ev.id) }));
        const storage = graphEntities.filter(e => e.kind === "storage" || e.kind === "model").map(e => ({ name: e.name, role: "Storage / Data Model", factIds: (e.evidence || []).map(ev => ev.id) }));
        const configs = graphEntities.filter(e => e.kind === "config").map(e => ({ name: e.name, role: "Configuration", factIds: (e.evidence || []).map(ev => ev.id) }));

        if (routes.length > 0) tiers.push({ name: "API & Routes", items: routes.slice(0, 10), icon: <Server size={16} /> });
        if (services.length > 0) tiers.push({ name: "Services & Logic", items: services.slice(0, 10), icon: <Cpu size={16} /> });
        if (storage.length > 0) tiers.push({ name: "Data & Models", items: storage.slice(0, 10), icon: <Database size={16} /> });
        if (configs.length > 0) tiers.push({ name: "Config & Environment", items: configs.slice(0, 10), icon: <Boxes size={16} /> });
    } else if (summary && summary.keyComponents) {
        const keyComponents = summary.keyComponents;
        const frontend = keyComponents.filter(c => c.role.toLowerCase().includes("frontend") || c.role.toLowerCase().includes("ui") || c.role.toLowerCase().includes("client"));
        const api = keyComponents.filter(c => c.role.toLowerCase().includes("api") || c.role.toLowerCase().includes("gateway") || c.role.toLowerCase().includes("controller"));
        const worker = keyComponents.filter(c => c.role.toLowerCase().includes("worker") || c.role.toLowerCase().includes("queue") || c.role.toLowerCase().includes("job"));
        const storage = keyComponents.filter(c => c.role.toLowerCase().includes("database") || c.role.toLowerCase().includes("storage") || c.role.toLowerCase().includes("cache") || c.role.toLowerCase().includes("repository"));
        const classifiedIds = new Set([...frontend, ...api, ...worker, ...storage].map(c => c.name));
        const others = keyComponents.filter(c => !classifiedIds.has(c.name));

        tiers = [
            { name: "Presentation / UI", items: frontend, icon: <Layers size={16} /> },
            { name: "API / Gateway", items: api, icon: <Server size={16} /> },
            { name: "Workers / Queues", items: worker, icon: <Cpu size={16} /> },
            { name: "Data / Storage", items: storage, icon: <Database size={16} /> },
            { name: "Other Services", items: others, icon: <Boxes size={16} /> }
        ].filter(tier => tier.items.length > 0);
    }

    const handleComponentClick = (comp: ComponentDescription) => {
        setSelectedComponent(comp);
    };

    // Helper to fetch evidence for the selected component
    const getEvidenceForComponent = (comp: ComponentDescription): Evidence[] => {
        if (!comp.factIds || !result.evidence) return [];
        return result.evidence.filter(ev => comp.factIds!.includes(ev.id));
    };

    return (
        <div className="flex flex-col gap-6">
            <div className="flex min-w-0 flex-col xl:flex-row gap-6">
                {/* Topology Visualization (Left/Top) */}
                <div className={`${INSET} min-w-0 flex-1 space-y-8 overflow-x-auto p-4 sm:p-6`}>
                    <div className="flex items-center gap-2 mb-4 border-b border-[var(--outline)] pb-4">
                        <Boxes size={20} className="text-[var(--muted)]" aria-hidden />
                        <h3 className={HEADING}>System Topology</h3>
                    </div>

                    {tiers.length === 0 ? (
                        <div className="py-8 text-center text-[14px] text-[var(--muted)]">
                            Could not auto-classify component tiers.
                        </div>
                    ) : (
                        <div className="grid min-w-0 grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-6">
                            {tiers.map((tier) => (
                                <div key={tier.name} className="flex min-w-0 flex-col gap-3 relative">
                                    <div className={`mb-2 flex items-center gap-2 px-1 ${EYEBROW}`}>
                                        {tier.icon}
                                        {tier.name}
                                    </div>
                                    
                                    <div className="flex flex-col gap-3 z-10">
                                        {tier.items.map(comp => (
                                            <div key={comp.name} className="flex flex-col gap-1">
                                            <button
                                                type="button"
                                                onClick={() => handleComponentClick(comp)}
                                                className={`${optionClass(selectedComponent?.name === comp.name)} p-3`}
                                            >
                                                <div className="truncate text-[14px] font-semibold text-[var(--foreground)]">
                                                    {comp.name}
                                                </div>
                                                <div className="text-[11px] text-[var(--muted)] mt-1 line-clamp-2">
                                                    {comp.role}
                                                </div>
                                                {comp.factIds && comp.factIds.length > 0 && (
                                                    <div className="mt-2 inline-flex items-center gap-1 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase tracking-[0.8px] text-[var(--muted)]">
                                                        <Code size={11} aria-hidden />
                                                        {comp.factIds.length} facts
                                                    </div>
                                                )}
                                            </button>
                                            <ModuleDependsOn items={comp.dependsOn} />
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Data Flow (Right/Bottom) */}
                {((summary && summary.dataFlow && summary.dataFlow.length > 0) || (result.intelligence?.flow && result.intelligence.flow.length > 0)) && (
                    <div className={`${PANEL} flex h-full min-w-0 flex-col xl:w-80 xl:shrink-0`}>
                        <h3 className={`${HEADING} mb-4 border-b border-[var(--outline)] pb-4`}>
                            Data & Request Flow
                        </h3>
                        <div className="flex-1 overflow-y-auto space-y-4">
                            {summary?.dataFlow && summary.dataFlow.length > 0 ? (
                                summary.dataFlow.map((flow) => (
                                    <div key={flow.step} className="flex gap-3">
                                        <div className="flex flex-col items-center">
                                            <div className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--surface)] font-mono text-[11px] font-medium tabular-nums text-[var(--foreground)]">
                                                {flow.step}
                                            </div>
                                            <div className="w-px h-full bg-[var(--outline-strong)] mt-2" />
                                        </div>
                                        <div className="min-w-0 pb-4 pt-0.5">
                                            <p className="text-[13px] leading-[19px] text-[var(--foreground)] [overflow-wrap:anywhere]">
                                                {flow.description}
                                            </p>
                                        </div>
                                    </div>
                                ))
                            ) : (
                                (result.intelligence?.flow || []).slice(0, 5).flatMap(f => f.steps).map((step, idx) => (
                                    <div key={idx} className="flex gap-3">
                                        <div className="flex flex-col items-center">
                                            <div className="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--surface)] font-mono text-[11px] font-medium tabular-nums text-[var(--foreground)]">
                                                {idx + 1}
                                            </div>
                                            <div className="w-px h-full bg-[var(--outline-strong)] mt-2" />
                                        </div>
                                        <div className="min-w-0 pb-4 pt-0.5">
                                            <p className="text-[13px] font-semibold text-[var(--foreground)] [overflow-wrap:anywhere]">
                                                {step.action}: {step.targetId.replace(/^[^:]+:/, "")}
                                            </p>
                                            <p className="text-[11px] text-[var(--muted)] [overflow-wrap:anywhere]">
                                                From: {step.entityId.replace(/^[^:]+:/, "")} ({step.confidence})
                                            </p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* Evidence Modal Integration */}
            {selectedComponent && (
                <EvidenceExplorer
                    isOpen={!!selectedComponent}
                    onClose={() => setSelectedComponent(null)}
                    title={selectedComponent.name}
                    evidenceList={getEvidenceForComponent(selectedComponent)}
                />
            )}
        </div>
    );
}
