"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
    ChevronDown,
    Download,
    FilePlus2,
    LayoutPanelLeft,
    LogOut,
    Redo2,
    ShieldAlert,
    Sparkles,
    Undo2,
    ZoomIn,
    ZoomOut,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import HeaderDropdown from "@/components/studio/ui/HeaderDropdown";

type StudioHeaderProps = {
    documentName?: string;
    onOpenPdf?: () => void;
    onSave?: () => void;
    onExport?: () => void;
    onUndo?: () => void;
    onRedo?: () => void;
    onZoomIn?: () => void;
    onZoomOut?: () => void;
    onToggleSidebar?: () => void;
    sidebarOpen?: boolean;
};

function MenuItem({
                      onClick,
                      icon,
                      children,
                  }: {
    onClick?: () => void;
    icon?: React.ReactNode;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className="flex w-full items-center gap-2 rounded-[var(--radius-press)] px-3 py-2 text-left text-sm font-medium hover:bg-[color:var(--background)]"
        >
            {icon}
            <span>{children}</span>
        </button>
    );
}

export default function StudioHeader({
                                         documentName,
                                         onOpenPdf,
                                         onSave,
                                         onExport,
                                         onUndo,
                                         onRedo,
                                         onZoomIn,
                                         onZoomOut,
                                         onToggleSidebar,
                                         sidebarOpen,
                                     }: StudioHeaderProps) {
    const pathname = usePathname();
    const {
        subscription,
        billingPolicy,
        isLoggedIn,
        isGuest,
        logout,
        user,
    } = useAuth();
    const isPro = subscription?.tier === "pro";

    return (
        <header className="sticky top-0 z-50 border-b border-[color:var(--outline)] bg-[var(--background)]/90 ">
            <div className="w-full px-3 sm:px-4 lg:px-6">
                <div className="flex h-16 items-center justify-between gap-3">
                    <Link href="/" className="flex items-center gap-2 rounded-[var(--radius-press)] p-1">
                        <div className="relative h-10 w-10 overflow-hidden rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--accent-subtle)] ">
                            <Image
                                src="/platen-logo.svg"
                                alt="Platen"
                                fill
                                className="object-contain p-1"
                                priority
                            />
                        </div>

                        <div className="leading-tight">
                            <span className="block font-display text-[17px] font-medium leading-[22px] text-[var(--foreground)]">
                                Platen PDF Studio
                            </span>
                            <span className="block font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--muted)]">
                                {documentName || "No document loaded"}
                            </span>
                        </div>
                    </Link>

                    <div className="hidden md:flex items-center gap-2">
                        <HeaderDropdown title="File">
                            <summary className="list-none cursor-pointer rounded-[var(--radius-press)] px-3 py-2 text-sm font-semibold hover:bg-[color:var(--outline)]/30">
                                File <ChevronDown size={14} className="inline-block align-middle transition group-open:rotate-180" />
                            </summary>
                            <div className="absolute left-0 top-full mt-2 w-56 rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--surface)] p-2 ">
                                <MenuItem icon={<FilePlus2 size={14} />} onClick={onOpenPdf}>Open PDF</MenuItem>
                                <MenuItem icon={<Download size={14} />} onClick={onExport}>Export</MenuItem>
                                <MenuItem icon={<Sparkles size={14} />} onClick={onSave}>Save</MenuItem>
                                <div className="my-2 h-px bg-[color:var(--outline)]" />
                                <MenuItem icon={<LayoutPanelLeft size={14} />} onClick={onToggleSidebar}>
                                    {sidebarOpen ? "Hide sidebar" : "Show sidebar"}
                                </MenuItem>

                                <MenuItem
                                    icon={<Download size={14} />}
                                    onClick={onExport}
                                >
                                    Export
                                </MenuItem>
                            </div>
                        </HeaderDropdown>

                        <HeaderDropdown title="Edit">
                            <summary className="list-none cursor-pointer rounded-[var(--radius-press)] px-3 py-2 text-sm font-semibold hover:bg-[color:var(--outline)]/30">
                                Edit <ChevronDown size={14} className="inline-block align-middle transition group-open:rotate-180" />
                            </summary>
                            <div className="absolute left-0 top-full mt-2 w-56 rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--surface)] p-2 ">
                                <MenuItem icon={<Undo2 size={14} />} onClick={onUndo}>Undo</MenuItem>
                                <MenuItem icon={<Redo2 size={14} />} onClick={onRedo}>Redo</MenuItem>
                            </div>
                        </HeaderDropdown>

                        <HeaderDropdown title="View">
                            <summary className="list-none cursor-pointer rounded-[var(--radius-press)] px-3 py-2 text-sm font-semibold hover:bg-[color:var(--outline)]/30">
                                View <ChevronDown size={14} className="inline-block align-middle transition group-open:rotate-180" />
                            </summary>
                            <div className="absolute left-0 top-full mt-2 w-56 rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--surface)] p-2 ">
                                <MenuItem icon={<ZoomOut size={14} />} onClick={onZoomOut}>Zoom out</MenuItem>
                                <MenuItem icon={<ZoomIn size={14} />} onClick={onZoomIn}>Zoom in</MenuItem>
                                <MenuItem icon={<LayoutPanelLeft size={14} />} onClick={onToggleSidebar}>
                                    {sidebarOpen ? "Hide sidebar" : "Show sidebar"}
                                </MenuItem>
                            </div>
                        </HeaderDropdown>

                        <HeaderDropdown title="Help">
                            <summary className="list-none cursor-pointer rounded-[var(--radius-press)] px-3 py-2 text-sm font-semibold hover:bg-[color:var(--outline)]/30">
                                Help <ChevronDown size={14} className="inline-block align-middle transition group-open:rotate-180" />
                            </summary>
                            <div className="absolute left-0 top-full mt-2 w-64 rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--surface)] p-2 ">
                                <Link href="/about" className="flex items-center gap-2 rounded-[var(--radius-press)] px-3 py-2 text-sm font-medium hover:bg-[color:var(--background)]">
                                    About Platen PDF Studio
                                </Link>
                                <Link href="/tools" className="flex items-center gap-2 rounded-[var(--radius-press)] px-3 py-2 text-sm font-medium hover:bg-[color:var(--background)]">
                                    Browse tools
                                </Link>
                                <button type="button" className="flex w-full items-center gap-2 rounded-[var(--radius-press)] px-3 py-2 text-left text-sm font-medium hover:bg-[color:var(--background)]">
                                    Keyboard shortcuts
                                </button>
                            </div>
                        </HeaderDropdown>
                    </div>

                    <div className="flex items-center gap-2">
                        {isLoggedIn && !isPro && billingPolicy?.purchases_enabled === true && (
                            <Link
                                href="/subscribe"
                                className="hidden sm:inline-flex items-center gap-1 rounded-[var(--radius-press)] border border-[var(--warning)] bg-[var(--warning-subtle)] px-3 py-1.5 text-xs font-bold text-[var(--warning-text)] hover:bg-[var(--warning-subtle)] transition"
                            >
                                <Sparkles size={12} className="animate-pulse" />
                                Go Pro
                            </Link>
                        )}

                        {isLoggedIn && user?.role === "admin" && (
                            <Link
                                href="/admin"
                                className="hidden md:inline-flex items-center gap-1 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--accent-subtle)] px-3 py-1.5 text-xs font-bold text-[var(--foreground)] hover:bg-[var(--container)] transition"
                            >
                                <ShieldAlert size={12} />
                                Admin
                            </Link>
                        )}

                        {isLoggedIn ? (
                            <>
                                <Link
                                    href="/dashboard"
                                    className="rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--background)] px-3 py-2 text-xs font-bold hover:bg-[var(--surface)] transition"
                                >
                                    Dashboard
                                </Link>
                                <button
                                    onClick={logout}
                                    className="rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--background)] px-3 py-2 text-xs font-bold hover:bg-[var(--surface)] transition"
                                    title="Sign out"
                                >
                                    <LogOut size={14} />
                                </button>
                            </>
                        ) : (
                            <div className="flex items-center gap-2">
                                {isGuest && (
                                    <Link
                                        href={`/register?callbackUrl=${encodeURIComponent(pathname)}`}
                                        className="rounded-[var(--radius-press)] bg-[var(--primary-container)] px-3 py-2 text-xs font-bold text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] transition"
                                    >
                                        Create Account
                                    </Link>
                                )}

                                <Link
                                    href={`/login?callbackUrl=${encodeURIComponent(pathname)}`}
                                    className="rounded-[var(--radius-press)] border border-[color:var(--outline)] bg-[var(--background)] px-3 py-2 text-xs font-bold hover:bg-[var(--surface)] transition"
                                >
                                    Sign in
                                </Link>
                            </div>
                        )}

                        <ThemeToggle />
                    </div>
                </div>
            </div>
        </header>
    );
}
