import Link from "next/link";
import type { ReactNode } from "react";
import { useTools } from "@/context/ToolContext";

type Category =
    | "all"
    | "organize"
    | "edit"
    | "convert"
    | "create"
    | "security"
    | "optimize"
    | "studio";

export function MobileLink({
                               href,
                               icon,
                               text,
                               close,
                           }: {
    href: string;
    icon: ReactNode;
    text: string;
    close: () => void;
}) {
    return (
        <Link
            href={href}
            onClick={close}
            className="
        flex items-center gap-3 rounded-[var(--radius-press)] px-3 py-2
        text-[13px] font-semibold text-[var(--foreground)]
        transition-colors duration-[var(--duration-stamp)]
        hover:bg-[var(--container)]
      "
        >
            {icon}
            <span className="truncate">{text}</span>
        </Link>
    );
}

export function ToolGroup({
                              title,
                              icon,
                              category,
                              close,
                          }: {
    title: string;
    icon: ReactNode;
    category: Category;
    close: () => void;
}) {
    const { tools: allTools } = useTools();
    const tools = allTools.filter((t) => (t.category || (t as any).Category) === category);

    return (
        <div className="mt-4">
            <div className="mb-2 flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--muted)]">
                {icon}
                {title}
            </div>

            <div className="space-y-0.5">
                {tools.map((tool) => (
                    <Link
                        key={tool.href}
                        href={tool.href}
                        onClick={close}
                        className="
              block rounded-[var(--radius-press)] px-2.5 py-1.5 text-[13px] font-normal
              text-[var(--foreground)]
              transition-colors duration-[var(--duration-stamp)]
              hover:bg-[var(--container)]
            "
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="truncate">{tool.title}</span>

                            {tool.isNew && (
                                <span className="
                  rounded-[var(--radius-press)] bg-[var(--primary)]
                  px-1.5 py-0.5 font-mono text-[11px]
                  font-medium uppercase tracking-wider text-[var(--on-primary)]
                ">
                  NEW
                </span>
                            )}
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}
