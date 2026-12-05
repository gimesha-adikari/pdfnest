import React, { useState, useMemo } from "react";
import { CanonicalAnalysisResult, GraphEntity, GraphEdge } from "../../../types/analyzer";
import { Target, Layers, ArrowRight, ShieldAlert, GitCommit, FileCode, CheckCircle2 } from "lucide-react";
import EvidenceExplorer from "./EvidenceExplorer";
import { controlClass } from "@/components/ui/Field";
import { EYEBROW, HEADING, INSET, PANEL, STAT_VALUE, SUBHEADING } from "../analyzerStyles";

interface ImpactExplorerProps {
    result: CanonicalAnalysisResult;
}

export default function ImpactExplorer({ result }: ImpactExplorerProps) {
    const [selectedId, setSelectedId] = useState<string>("");

    const graph = result.graph;
    const entities = graph?.entities || [];
    const edges = graph?.edges || [];

    // Filter to selectable entities
    const selectableEntities = useMemo(() => {
        return entities.filter(e => ["file", "symbol", "route", "service"].includes(e.kind)).sort((a, b) => a.name.localeCompare(b.name));
    }, [entities]);

    const impactData = useMemo(() => {
        if (!selectedId) return null;

        // Build adjacency list for "impacted by" (reversed dependencies)
        // If A imports B, A is impacted by B. So edge A -> B means B impacts A.
        // We want to find who is impacted by selectedId.
        const impacts = new Map<string, Set<string>>();
        const directDependencies = new Set([
            "imports", "calls", "consumes", "depends_on", "implements", "tests"
        ]);

        edges.forEach(edge => {
            if (directDependencies.has(edge.type)) {
                // edge.sourceId depends on edge.targetId
                // So edge.targetId impacts edge.sourceId
                if (!impacts.has(edge.targetId)) impacts.set(edge.targetId, new Set());
                impacts.get(edge.targetId)!.add(edge.sourceId);
            }
        });

        const direct = new Set<string>();
        const transitive = new Set<string>();
        
        // BFS to find all impacted
        const queue = [selectedId];
        const visited = new Set<string>([selectedId]);
        let depth = 0;

        while (queue.length > 0) {
            const size = queue.length;
            for (let i = 0; i < size; i++) {
                const current = queue.shift()!;
                const impacted = impacts.get(current) || new Set();
                
                impacted.forEach(imp => {
                    if (!visited.has(imp)) {
                        visited.add(imp);
                        queue.push(imp);
                        if (depth === 0) {
                            direct.add(imp);
                        } else {
                            transitive.add(imp);
                        }
                    }
                });
            }
            depth++;
        }

        const directEntities = Array.from(direct).map(id => entities.find(e => e.id === id)).filter(Boolean) as GraphEntity[];
        const transitiveEntities = Array.from(transitive).map(id => entities.find(e => e.id === id)).filter(Boolean) as GraphEntity[];
        
        const affectedRoutes = directEntities.concat(transitiveEntities).filter(e => e.kind === "route");
        const testCoverage = directEntities.concat(transitiveEntities).filter(e => e.kind === "test");

        return { direct: directEntities, transitive: transitiveEntities, affectedRoutes, testCoverage };
    }, [selectedId, edges, entities]);

    if (!graph) {
        return (
            <div className={`${INSET} flex items-center justify-center p-8`}>
                <p className="text-[14px] text-[var(--muted)]">No graph data available for impact analysis.</p>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            <div className={`${PANEL} space-y-6`}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--outline)] pb-4">
                    <div className="flex items-center gap-2">
                        <Target size={20} className="text-[var(--muted)]" aria-hidden />
                        <h3 className={HEADING}>Blast Radius Analysis</h3>
                    </div>
                    
                    <select
                        value={selectedId}
                        onChange={(e) => setSelectedId(e.target.value)}
                        className={`${controlClass} w-full md:w-auto md:min-w-[300px]`}
                    >
                        <option value="">Select an entity to analyze...</option>
                        {selectableEntities.map(e => (
                            <option key={e.id} value={e.id}>
                                {e.kind.toUpperCase()}: {e.name}
                            </option>
                        ))}
                    </select>
                </div>

                {!selectedId ? (
                    <div className="py-12 text-center text-[14px] text-[var(--muted)]">
                        Select a file, symbol, or route to compute its impact blast radius.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className={`${INSET} flex flex-col gap-1 p-4`}>
                            <span className={EYEBROW}>Direct Dependents</span>
                            <span className={STAT_VALUE.replace("mt-1 ", "")}>{impactData?.direct.length || 0}</span>
                        </div>
                        <div className={`${INSET} flex flex-col gap-1 p-4`}>
                            <span className={EYEBROW}>Transitive Impact</span>
                            <span className={STAT_VALUE.replace("mt-1 ", "")}>{impactData?.transitive.length || 0}</span>
                        </div>
                        <div className={`${INSET} flex flex-col gap-1 p-4`}>
                            <span className={EYEBROW}>Affected Routes</span>
                            <span className={STAT_VALUE.replace("mt-1 ", "")}>{impactData?.affectedRoutes.length || 0}</span>
                        </div>
                        <div className={`${INSET} flex flex-col gap-1 p-4`}>
                            <span className={EYEBROW}>Test Coverage</span>
                            <span className={STAT_VALUE.replace("mt-1 ", "")}>{impactData?.testCoverage.length || 0}</span>
                        </div>
                    </div>
                )}

                {selectedId && impactData && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                        <div className="space-y-4">
                            <h4 className={`${SUBHEADING} flex items-center gap-2`}>
                                <Layers size={16} className="text-[var(--muted)]" aria-hidden />
                                Direct Impact
                            </h4>
                            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
                                {impactData.direct.length === 0 ? (
                                    <p className="text-[13px] italic text-[var(--muted)]">No direct dependents found.</p>
                                ) : (
                                    impactData.direct.map(e => (
                                        <div key={e.id} className={`${INSET} p-3`}>
                                            <div className="truncate text-[13px] font-semibold text-[var(--foreground)]">{e.name}</div>
                                            <div className="mt-0.5 text-[12px] capitalize text-[var(--muted)]">{e.kind} • {e.path}</div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="space-y-4">
                            <h4 className={`${SUBHEADING} flex items-center gap-2`}>
                                <ShieldAlert size={16} className="text-[var(--muted)]" aria-hidden />
                                Transitive Blast Radius
                            </h4>
                            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2">
                                {impactData.transitive.length === 0 ? (
                                    <p className="text-[13px] italic text-[var(--muted)]">No transitive dependents found.</p>
                                ) : (
                                    impactData.transitive.map(e => (
                                        <div key={e.id} className={`${INSET} border-dashed p-3`}>
                                            <div className="truncate text-[13px] font-semibold text-[var(--foreground)]">{e.name}</div>
                                            <div className="mt-0.5 text-[12px] capitalize text-[var(--muted)]">{e.kind} • {e.path}</div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
