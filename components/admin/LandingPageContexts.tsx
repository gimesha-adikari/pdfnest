"use client";
import { controlClass } from "@/components/ui/Field";

import React from "react";

interface LandingPageContextsProps {
    homeData: Record<string, string>;
    setHomeData: React.Dispatch<React.SetStateAction<Record<string, string>>>;
    formatLabel: (key: string) => string;
}

export default function LandingPageContexts({
                                                homeData,
                                                setHomeData,
                                                formatLabel,
                                            }: LandingPageContextsProps) {
    return (
        <div className="grid gap-4 p-6 text-[var(--foreground)]">
            {Object.keys(homeData).map((key) => {
                const value = homeData[key] || "";
                const isTextArea =
                    value.length > 65 ||
                    key.toLowerCase().includes("desc") ||
                    key.toLowerCase().includes("subtitle");

                return (
                    <div
                        key={key}
                        className="space-y-2.5 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-5 "
                    >
                        <label className="block text-xs font-semibold text-[var(--foreground)]">
                            {formatLabel(key)}
                            <span className="mt-0.5 block font-mono text-[11px] text-[var(--muted)]">
                {key}
              </span>
                        </label>

                        {isTextArea ? (
                            <textarea
                                value={value}
                                onChange={(e) => setHomeData({ ...homeData, [key]: e.target.value })}
                                rows={3}
                                className={`${controlClass}`}
                            />
                        ) : (
                            <input
                                type="text"
                                value={value}
                                onChange={(e) => setHomeData({ ...homeData, [key]: e.target.value })}
                                className={`${controlClass}`}
                            />
                        )}
                    </div>
                );
            })}
        </div>
    );
}