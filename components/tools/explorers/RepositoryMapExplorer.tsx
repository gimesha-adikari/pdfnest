import React, { useState } from "react";
import { CanonicalAnalysisResult, StructureNode } from "../../../types/analyzer";
import { Folder, File, ChevronRight, ChevronDown, Database } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { HEADING, INSET } from "../analyzerStyles";

interface RepositoryMapExplorerProps {
    result: CanonicalAnalysisResult;
}

export default function RepositoryMapExplorer({ result }: RepositoryMapExplorerProps) {
    const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(["/"]));

    const toggleFolder = (path: string) => {
        const next = new Set(expandedFolders);
        if (next.has(path)) {
            next.delete(path);
        } else {
            next.add(path);
        }
        setExpandedFolders(next);
    };

    const renderNode = (node: StructureNode, depth = 0) => {
        const isDir = node.type === "directory";
        const isExpanded = expandedFolders.has(node.path);
        const paddingLeft = `${depth * 1.5 + 0.5}rem`;

        return (
            <div key={node.path} className="flex flex-col">
                <button
                    type="button"
                    onClick={() => isDir && toggleFolder(node.path)}
                    className={`flex items-center gap-2 py-1.5 px-2 hover:bg-[var(--container)] text-left transition-colors rounded-[var(--radius-press)] group ${
                        !isDir ? "cursor-default" : "cursor-pointer"
                    }`}
                    style={{ paddingLeft }}
                >
                    <div className="w-4 h-4 flex items-center justify-center shrink-0">
                        {isDir && (
                            <span className="text-[var(--muted)] group-hover:text-[var(--foreground)] transition-colors">
                                {isExpanded ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
                            </span>
                        )}
                    </div>
                    
                    {isDir ? (
                        <Folder size={16} className="shrink-0 text-[var(--muted)]" aria-hidden />
                    ) : (
                        <File size={16} className="shrink-0 text-[var(--muted)]" aria-hidden />
                    )}
                    
                    <span className="truncate text-[14px] font-medium text-[var(--foreground)]">
                        {node.name}
                    </span>

                    {node.size && !isDir && (
                        <span className="ml-auto shrink-0 font-mono text-[12px] tabular-nums text-[var(--muted)]">
                            {(node.size / 1024).toFixed(1)} KB
                        </span>
                    )}
                    {node.language && !isDir && (
                        <Badge variant="code" className="ml-2 shrink-0">
                            {node.language}
                        </Badge>
                    )}
                </button>

                {isDir && isExpanded && node.children && (
                    <div className="flex flex-col">
                        {node.children
                            .slice()
                            .sort((a, b) => {
                                if (a.type !== b.type) return a.type === "directory" ? -1 : 1;
                                return a.name.localeCompare(b.name);
                            })
                            .map((child) => renderNode(child, depth + 1))}
                    </div>
                )}
            </div>
        );
    };

    const hasStructure = !!result.structure;

    return (
        <div className={`${INSET} flex h-full flex-col overflow-hidden`}>
            <div className="flex items-center justify-between border-b border-[var(--outline)] bg-[var(--surface)] px-4 py-3">
                <div className="flex items-center gap-2">
                    <Database size={16} className="text-[var(--muted)]" aria-hidden />
                    <h3 className={HEADING}>Repository Map</h3>
                </div>
                {hasStructure && (
                    <div className="font-mono text-[12px] tabular-nums text-[var(--muted)]">
                        {result.structure?.totalDirs} dirs, {result.structure?.totalFiles} files
                    </div>
                )}
            </div>

            <div className="flex-1 overflow-y-auto p-2">
                {hasStructure && result.structure?.root ? (
                    renderNode(result.structure.root)
                ) : (
                    <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-4">
                        <Folder className="h-12 w-12 text-[var(--muted)]" aria-hidden />
                        <div className="space-y-1">
                            <h4 className="text-[14px] font-semibold text-[var(--foreground)]">No Structural Data</h4>
                            <p className="max-w-[250px] text-[13px] leading-[19px] text-[var(--muted)]">
                                The detailed project structure was not included in this analysis result.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
