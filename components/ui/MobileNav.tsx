"use client";

import { useEffect, useRef, useState, type TouchEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    X,
    FileText,
    Home,
    Info,
    PenTool,
    RefreshCw,
    Shield,
    Search,
    Menu,
    Zap,
    Sparkles,
    FolderKanban,
} from "lucide-react";

import { MobileLink, ToolGroup } from "@/components/MobileComponents";
import { requestOpenCommandPalette } from "@/components/CommandSystem";
import {useAuth} from "@/context/AuthContext";
import {Wordmark} from "@/components/ui/Wordmark";

export default function MobileNav() {
    const {billingPolicy} = useAuth();
    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);

    const pathname = usePathname();
    const startX = useRef(0);
    const currentX = useRef(0);
    const menuButtonRef = useRef<HTMLButtonElement>(null);
    const closeButtonRef = useRef<HTMLButtonElement>(null);
    const drawerRef = useRef<HTMLElement>(null);
    const unmountTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const openSidebar = () => {
        if (unmountTimer.current) clearTimeout(unmountTimer.current);
        setMounted(true);
        requestAnimationFrame(() => {
            setOpen(true);
        });
    };

    const closeSidebar = () => {
        setOpen(false);
        if (unmountTimer.current) clearTimeout(unmountTimer.current);
        unmountTimer.current = setTimeout(() => {
            setMounted(false);
        }, 300);
        // Return focus to the control that opened the drawer.
        menuButtonRef.current?.focus();
    };

    useEffect(() => {
        return () => {
            if (unmountTimer.current) clearTimeout(unmountTimer.current);
        };
    }, []);

    // Move focus into the drawer when it opens.
    useEffect(() => {
        if (open) closeButtonRef.current?.focus();
    }, [open]);

    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                if (open) closeSidebar();
                return;
            }

            // Keep Tab / Shift+Tab inside the open drawer.
            if (e.key === "Tab" && open && drawerRef.current) {
                const focusable = Array.from(
                    drawerRef.current.querySelectorAll<HTMLElement>(
                        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
                    )
                );
                if (focusable.length === 0) {
                    e.preventDefault();
                    return;
                }
                const first = focusable[0];
                const last = focusable[focusable.length - 1];
                const active = document.activeElement as HTMLElement | null;
                if (!active || !drawerRef.current.contains(active)) {
                    e.preventDefault();
                    first.focus();
                } else if (e.shiftKey && active === first) {
                    e.preventDefault();
                    last.focus();
                } else if (!e.shiftKey && active === last) {
                    e.preventDefault();
                    first.focus();
                }
            }
        };

        if (open) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }

        window.addEventListener("keydown", handleEscape);

        return () => {
            window.removeEventListener("keydown", handleEscape);
            document.body.style.overflow = "";
        };
    }, [open]);

    const handleTouchStart = (e: TouchEvent<HTMLElement> | any) => {
        startX.current = e.changedTouches[0].clientX;
        currentX.current = startX.current;
    };

    const handleTouchMove = (e: TouchEvent<HTMLElement> | any) => {
        currentX.current = e.changedTouches[0].clientX;
    };

    // Swipe right inside the open drawer to dismiss it. There is deliberately no
    // edge-swipe to open: edge gestures belong to the OS (iOS Safari and Android back).
    const handleTouchEnd = () => {
        const distance = currentX.current - startX.current;

        if (open && distance > 80) {
            closeSidebar();
        }
    };

    return (
        <>
            {/* Bottom Nav Bar */}
            <nav
                aria-label="Primary"
                className="
          md:hidden fixed bottom-4 left-4 right-4 z-50
          flex items-center justify-around
          rounded-[var(--radius-press)] border
          border-[var(--ink)]
          bg-[var(--surface)]
          px-3 py-2
          [box-shadow:var(--shadow-stamp)]
        "
            >
                <Link
                    href="/"
                    aria-current={pathname === "/" ? "page" : undefined}
                    className="flex flex-col items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--muted)] transition-colors duration-[var(--duration-stamp)] hover:text-[var(--foreground)] aria-[current=page]:text-[var(--primary)]"
                >
                    <Home size={18} />
                    <span>Home</span>
                </Link>

                <button
                    onClick={requestOpenCommandPalette}
                    className="flex flex-col items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--muted)] transition-colors duration-[var(--duration-stamp)] hover:text-[var(--foreground)] aria-[current=page]:text-[var(--primary)]"
                >
                    <Search size={18} />
                    <span>Search</span>
                </button>

                <Link
                    href="/tools"
                    aria-current={pathname === "/tools" || pathname.startsWith("/tools/") ? "page" : undefined}
                    className="flex flex-col items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--muted)] transition-colors duration-[var(--duration-stamp)] hover:text-[var(--foreground)] aria-[current=page]:text-[var(--primary)]"
                >
                    <FileText size={18} />
                    <span>Tools</span>
                </Link>

                <button
                    ref={menuButtonRef}
                    onClick={openSidebar}
                    aria-haspopup="dialog"
                    aria-expanded={open}
                    className="flex flex-col items-center gap-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--muted)] transition-colors duration-[var(--duration-stamp)] hover:text-[var(--foreground)] aria-[current=page]:text-[var(--primary)]"
                >
                    <Menu size={18} />
                    <span>Menu</span>
                </button>
            </nav>

            {/* Sidebar Slide-Out Drawer */}
            {mounted && (
                <div
                    className={`
            fixed inset-0 z-[300]
            bg-[var(--ink)]/50
            transition-opacity duration-300 motion-reduce:transition-none
            ${open ? "opacity-100" : "opacity-0"}
          `}
                    onClick={closeSidebar}
                >
                    <aside
                        ref={drawerRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="mobile-nav-title"
                        className={`
              absolute right-0 top-0 h-full w-[85%] max-w-sm
              border-l border-[var(--ink)]
              bg-[var(--surface)]
              p-6
              overflow-y-auto
              transition-transform duration-300 ease-out motion-reduce:transition-none
              ${open ? "translate-x-0" : "translate-x-full"}
            `}
                        onClick={(e) => e.stopPropagation()}
                        onTouchStart={handleTouchStart}
                        onTouchMove={handleTouchMove}
                        onTouchEnd={handleTouchEnd}
                    >
                        <div className="flex items-center justify-between border-b border-[var(--ink)] pb-4">
                            <div>
                                <h2 id="mobile-nav-title" className="m-0">
                                    <Wordmark />
                                </h2>
                            </div>

                            <button
                                ref={closeButtonRef}
                                onClick={closeSidebar}
                                aria-label="Close menu"
                                className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] text-[var(--foreground)] transition-colors duration-[var(--duration-stamp)] hover:border-[var(--ink)]"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div className="mt-5 space-y-1">
                            <MobileLink href="/" icon={<Home size={16} />} text="Home" close={closeSidebar} />
                            <MobileLink
                                href="/tools"
                                icon={<FileText size={16} />}
                                text="Tools Directory"
                                close={closeSidebar}
                            />
                            <MobileLink href="/studio-v2" icon={<Sparkles size={16} />} text="PDF Studio" close={closeSidebar} />
                            <MobileLink href="/dashboard/studio-sessions" icon={<FolderKanban size={16} />} text="Studio Sessions" close={closeSidebar} />
                            {billingPolicy?.mode === "normal" && <MobileLink href="/pricing" icon={<Zap size={16} />} text="Pricing" close={closeSidebar} />}
                            <MobileLink href="/about" icon={<Info size={16} />} text="About" close={closeSidebar} />
                        </div>

                        <div className="mt-4 space-y-3 border-t border-[var(--outline)] pt-4">
                            <ToolGroup title="Organize" icon={<RefreshCw size={14} />} category="organize" close={closeSidebar} />
                            <ToolGroup title="Edit" icon={<PenTool size={14} />} category="edit" close={closeSidebar} />
                            <ToolGroup title="Convert" icon={<RefreshCw size={14} />} category="convert" close={closeSidebar} />
                            <ToolGroup title="Create" icon={<FileText size={14} />} category="create" close={closeSidebar} />
                            <ToolGroup title="Security" icon={<Shield size={14} />} category="security" close={closeSidebar} />
                            <ToolGroup title="Optimize" icon={<Zap size={14} />} category="optimize" close={closeSidebar} />
                            <ToolGroup title="Studio" icon={<Sparkles size={14} />} category="studio" close={closeSidebar} />
                        </div>
                    </aside>
                </div>
            )}
        </>
    );
}
