"use client";

import {useEffect, useId, useRef, useState, type ReactNode} from "react";
import Link from "next/link";
import {usePathname} from "next/navigation";
import {
    ChevronDown,
    Cpu,
    FileText,
    FolderKanban,
    LogOut,
    Shield,
    ShieldAlert,
    Wand2,
    Zap,
    type LucideIcon,
} from "lucide-react";
import clsx from "clsx";
import ThemeToggle from "./ThemeToggle";
import ToolSearch from "./ui/ToolSearch";
import {Badge} from "@/components/ui/Badge";
import {Button} from "@/components/ui/Button";
import {Wordmark} from "@/components/ui/Wordmark";
import {useTools} from "@/context/ToolContext";
import {useAuth} from "@/context/AuthContext";
import {mastheadLeft, mastheadRight} from "@/lib/mastheadStrap";
import type {ToolItem} from "@/lib/toolsData";

/**
 * Press Room masthead (spec §4 "Masthead header").
 *
 * Row 1: wordmark · nav (active = primary text + 2px primary underline) · search · account / Create Account · theme.
 * Below a double rule (1px ink, 4px gap, 1px outline): a mono strip. Left "<N> TOOLS" (+ " · FREE CLOUD PROCESSING" only in
 * free billing mode); right strap varies by route (lib/mastheadStrap.ts). Both come from the catalog and the billing
 * policy, never from constants.
 *
 * `Header` reads the contexts; `HeaderView` is the same markup driven by props so the dev review page can show
 * every state (logged out, logged in, free/normal billing) without a session.
 */

export interface HeaderViewProps {
    pathname: string;
    tools: ToolItem[];
    billingMode?: "free" | "normal" | null;
    isLoggedIn: boolean;
    isGuest: boolean;
    /** Signed-in user (for the account chip initial and the admin link). */
    userEmail?: string | null;
    userRole?: string | null;
    /** Subscription tier, shown in the account chip when billing is in normal mode. */
    tier?: string | null;
    hasSubscription?: boolean;
    onLogout?: () => void | Promise<void>;
    /** Sticky to the viewport (site layout). The dev review page renders several headers and turns it off. */
    sticky?: boolean;
}

const navBase =
    "inline-flex items-center gap-1 border-b-2 px-1 py-1.5 text-[14px] font-semibold leading-[18px] tracking-[0.2px] transition-colors duration-[var(--duration-stamp)]";
const navActive = "border-[var(--primary)] text-[var(--primary)]";
const navIdle = "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]";

function NavLink({href, active, children}: { href: string; active: boolean; children: ReactNode }) {
    return (
        <Link href={href} aria-current={active ? "page" : undefined} className={clsx(navBase, active ? navActive : navIdle)}>
            {children}
        </Link>
    );
}

const columnHeading =
    "flex items-center gap-1.5 border-b border-[var(--outline)] pb-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--muted)]";
const menuLink =
    "flex items-center justify-between rounded-[var(--radius-press)] px-2 py-1 text-[13px] text-[var(--foreground)] transition-colors duration-[var(--duration-stamp)] hover:bg-[var(--container)]";

function AccountMenu({
    email,
    label,
    pro,
    onLogout,
}: { email?: string | null; label: string; pro: boolean; onLogout?: () => void | Promise<void> }) {
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const panelId = useId();
    const initial = (email?.trim()?.[0] ?? "A").toUpperCase();

    useEffect(() => {
        if (!open) return;
        const onKey = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setOpen(false);
                buttonRef.current?.focus();
            }
        };
        const onPointer = (event: MouseEvent) => {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
        };
        window.addEventListener("keydown", onKey);
        window.addEventListener("mousedown", onPointer);
        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener("mousedown", onPointer);
        };
    }, [open]);

    return (
        <div ref={rootRef} className="relative">
            <button
                ref={buttonRef}
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                onClick={() => setOpen((value) => !value)}
                className={clsx(
                    "flex h-9 items-center gap-2 rounded-[var(--radius-press)] border bg-[var(--surface)] pl-1 pr-2.5 text-[var(--foreground)] transition-colors duration-[var(--duration-stamp)] hover:border-[var(--ink)]",
                    pro ? "border-[var(--primary)]" : "border-[var(--outline)]",
                )}
            >
                <span
                    aria-hidden="true"
                    className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-press)] bg-[var(--primary)] font-mono text-[13px] font-medium text-[var(--on-primary)]"
                >
                    {initial}
                </span>
                <span className="hidden items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.8px] sm:flex">
                    <Zap size={12} aria-hidden className={pro ? "text-[var(--primary)] motion-safe:animate-pulse" : "text-[var(--muted)]"}/>
                    {label}
                </span>
                <ChevronDown size={12} aria-hidden className={clsx("text-[var(--muted)] transition-transform duration-[var(--duration-stamp)]", open && "rotate-180")}/>
            </button>

            {open && (
                <div
                    id={panelId}
                    className="absolute right-0 top-full z-50 mt-2 w-56 rounded-[var(--radius-press-lg)] border border-[var(--ink)] bg-[var(--surface)] p-1.5 [box-shadow:var(--shadow-stamp)]"
                >
                    {email ? (
                        <p className="truncate border-b border-[var(--outline)] px-2 pb-1.5 pt-1 font-mono text-[11px] font-medium text-[var(--muted)]">{email}</p>
                    ) : null}
                    <Link href="/dashboard" onClick={() => setOpen(false)} className={clsx(menuLink, "mt-1")}>
                        Dashboard
                    </Link>
                    <Link href="/dashboard/studio-sessions" onClick={() => setOpen(false)} className={menuLink}>
                        Saved Studio Sessions
                    </Link>
                    <button
                        type="button"
                        title="Sign Out"
                        onClick={() => {
                            setOpen(false);
                            void onLogout?.();
                        }}
                        className={clsx(menuLink, "w-full text-left")}
                    >
                        <span>Sign Out</span>
                        <LogOut size={14} aria-hidden className="text-[var(--muted)]"/>
                    </button>
                </div>
            )}
        </div>
    );
}

export function HeaderView({
    pathname,
    tools,
    billingMode,
    isLoggedIn,
    isGuest,
    userEmail,
    userRole,
    tier,
    hasSubscription = true,
    onLogout,
    sticky = true,
}: HeaderViewProps) {
    const [forceHide, setForceHide] = useState(false);

    const closeMenu = () => {
        setForceHide(true);
        setTimeout(() => setForceHide(false), 150);
    };

    const byCategory = (category: ToolItem["category"]) => tools.filter((tool) => tool.category === category && !!tool.href);

    const columns: Array<{ title: string; category: ToolItem["category"]; Icon: LucideIcon; limit: number; showNew?: boolean; color: string }> = [
        {title: "Organize", category: "organize", Icon: FolderKanban, limit: 5, color: "text-[var(--cat-organize)]"},
        {title: "Edit", category: "edit", Icon: FileText, limit: 5, showNew: true, color: "text-[var(--cat-edit)]"},
        {title: "Convert", category: "convert", Icon: Cpu, limit: 5, color: "text-[var(--cat-convert)]"},
    ];
    const securityTools = byCategory("security");

    const renderToolLinks = (list: ToolItem[], limit: number, showNew?: boolean) => (
        <div className="space-y-0.5">
            {list.slice(0, limit).map((tool, idx) => (
                <Link key={tool.href || idx} href={tool.href} prefetch={false} onClick={closeMenu} className={menuLink}>
                    <span className="truncate">{tool.title}</span>
                    {showNew && tool.isNew && (
                        <span className="rounded-[var(--radius-press)] bg-[var(--primary)] px-1 py-0.5 font-mono text-[11px] font-medium uppercase leading-[11px] text-[var(--on-primary)]">
                            NEW
                        </span>
                    )}
                </Link>
            ))}
        </div>
    );

    const isPro = billingMode === "normal" && tier === "pro";
    const chipLabel = billingMode === "free" ? "Account" : (tier ?? "Account");

    return (
        <>
        {/* Only the masthead bar is sticky (its height is --header-h, see globals.css); the strip below scrolls away. */}
        <header className={clsx(sticky ? "sticky top-0 z-50" : "relative", "w-full border-b border-[var(--ink)] bg-[var(--header-bg)]/90 backdrop-blur-md")}>
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="flex h-[calc(var(--header-h)-1px)] items-center justify-between gap-4">
                    {/* BRAND */}
                    <Link href="/" className="group flex shrink-0 items-center rounded-[var(--radius-press)]">
                        <Wordmark textClassName="transition-colors duration-[var(--duration-stamp)] group-hover:text-[var(--primary)]"/>
                    </Link>

                    {/* PRIMARY NAVIGATION */}
                    <nav className="hidden items-center gap-5 md:flex">
                        <NavLink href="/" active={pathname === "/"}>Home</NavLink>

                        {/* TOOLS MEGA MENU */}
                        <div className="group/menu relative">
                            <button
                                type="button"
                                className={clsx(navBase, pathname.startsWith("/tools") ? navActive : navIdle)}
                            >
                                <span>Tools</span>
                                <ChevronDown
                                    size={12}
                                    aria-hidden
                                    className="transition-transform duration-[var(--duration-stamp)] group-hover/menu:rotate-180 group-focus-within/menu:rotate-180"
                                />
                            </button>

                            <div
                                style={forceHide ? {display: "none"} : undefined}
                                className="
                                    invisible absolute left-1/2 top-full z-50 w-[820px] -translate-x-1/2 pt-2 opacity-0
                                    transition-opacity duration-[var(--duration-sheet)]
                                    group-hover/menu:visible group-hover/menu:opacity-100
                                    group-focus-within/menu:visible group-focus-within/menu:opacity-100
                                "
                            >
                                <div className="rounded-[var(--radius-press-lg)] border border-[var(--ink)] bg-[var(--surface)] p-6 [box-shadow:var(--shadow-stamp)]">
                                    <div className="mb-4 flex items-center justify-between border-b border-[var(--outline)] pb-3">
                                        <div className="flex items-center gap-2">
                                            {billingMode === "free" && (
                                                <Badge variant="success" role="status" className="hidden lg:inline-flex">
                                                    Processing is free
                                                </Badge>
                                            )}
                                            <h3 className="font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--foreground)]">
                                                All tools by category
                                            </h3>
                                            <span className="text-[13px] text-[var(--muted)]">
                                                — Precision utilities & workspaces
                                            </span>
                                        </div>

                                        <Link
                                            href="/tools"
                                            onClick={closeMenu}
                                            className="flex items-center gap-1 font-mono text-[13px] font-medium uppercase tracking-[0.4px] text-[var(--primary)] transition-colors hover:text-[var(--foreground)]"
                                        >
                                            View all {tools.length} tools →
                                        </Link>
                                    </div>

                                    <div className="grid grid-cols-4 gap-5">
                                        {columns.map(({title, category, Icon, limit, showNew, color}) => (
                                            <div key={category} className="space-y-2">
                                                <div className={columnHeading}>
                                                    <Icon size={13} aria-hidden className={color}/>
                                                    <span>{title}</span>
                                                </div>
                                                {renderToolLinks(byCategory(category), limit, showNew)}
                                            </div>
                                        ))}

                                        {/* SECURITY + ECOSYSTEM */}
                                        <div className="space-y-4">
                                            <div className="space-y-2">
                                                <div className={columnHeading}>
                                                    <Shield size={13} aria-hidden className="text-[var(--cat-security)]"/>
                                                    <span>Security</span>
                                                </div>
                                                {renderToolLinks(securityTools, 3)}
                                            </div>

                                            <div className="space-y-1.5 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-2.5">
                                                <div className="flex items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--muted)]">
                                                    <Wand2 size={11} aria-hidden className="text-[var(--cat-studio)]"/>
                                                    Ecosystem
                                                </div>

                                                <Link href="/studio-v2" onClick={closeMenu} className="block text-[13px] font-semibold text-[var(--foreground)] transition-colors hover:text-[var(--primary)]">
                                                    PDF Studio →
                                                </Link>

                                                {isLoggedIn && (
                                                    <Link href="/dashboard/studio-sessions" onClick={closeMenu} className="block text-[13px] font-semibold text-[var(--foreground)] transition-colors hover:text-[var(--primary)]">
                                                        Saved Studio Sessions →
                                                    </Link>
                                                )}

                                                <Link href="/repository-analyzer" onClick={closeMenu} className="block text-[13px] font-semibold text-[var(--foreground)] transition-colors hover:text-[var(--primary)]">
                                                    Repository Analyzer →
                                                </Link>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Pricing is only shown after normal policy is confirmed. */}
                        {billingMode === "normal" && (
                            <NavLink href="/pricing" active={pathname === "/pricing"}>Pricing</NavLink>
                        )}

                        <NavLink href="/about" active={pathname === "/about"}>About</NavLink>

                        <ToolSearch/>

                        {isLoggedIn && userRole === "admin" && (
                            <Link
                                href="/admin"
                                className="flex items-center gap-1.5 rounded-[var(--radius-press)] border border-[var(--primary)] px-2.5 py-1 font-mono text-[11px] font-medium uppercase tracking-[0.8px] text-[var(--foreground)] transition-colors duration-[var(--duration-stamp)] hover:bg-[var(--container)]"
                            >
                                <ShieldAlert size={12} aria-hidden className="text-[var(--primary)]"/>
                                Admin
                            </Link>
                        )}
                    </nav>

                    {/* SECONDARY ACTIONS */}
                    <div className="flex shrink-0 items-center gap-3">
                        {isLoggedIn && hasSubscription ? (
                            <AccountMenu email={userEmail} label={chipLabel} pro={isPro} onLogout={onLogout}/>
                        ) : (
                            <>
                                <Link
                                    href={`/login?callbackUrl=${encodeURIComponent(pathname)}`}
                                    className="hidden px-1 py-1.5 text-[14px] font-semibold leading-[18px] tracking-[0.2px] text-[var(--foreground)] transition-colors duration-[var(--duration-stamp)] hover:text-[var(--primary)] sm:block"
                                >
                                    Sign In
                                </Link>

                                {isGuest && (
                                    <Button size="sm" href={`/register?callbackUrl=${encodeURIComponent(pathname)}`}>
                                        Create Account
                                    </Button>
                                )}
                            </>
                        )}

                        <ThemeToggle/>
                    </div>
                </div>

            </div>
        </header>

        {/* METADATA STRIP: the masthead's ink rule above, a 4px gap, then a 1px outline rule (double rule), then mono-sm text. Not sticky. */}
        <div className="mx-auto mt-1 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4 border-t border-[var(--outline)] py-1.5 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px]">
                <span className="min-w-0 truncate text-[var(--muted)]">{mastheadLeft(tools.length, billingMode)}</span>
                <span className="hidden shrink-0 text-[var(--secondary)] sm:block">{mastheadRight(pathname, tools)}</span>
            </div>
        </div>
        </>
    );
}

export default function Header() {
    const {
        subscription,
        billingPolicy,
        isLoggedIn,
        isGuest,
        logout,
        user,
    } = useAuth();

    const {tools} = useTools();
    const pathname = usePathname();

    return (
        <HeaderView
            pathname={pathname}
            tools={tools}
            billingMode={billingPolicy?.mode ?? null}
            isLoggedIn={isLoggedIn}
            isGuest={isGuest}
            userEmail={user?.email}
            userRole={user?.role}
            tier={subscription?.tier}
            hasSubscription={Boolean(subscription)}
            onLogout={logout}
        />
    );
}
