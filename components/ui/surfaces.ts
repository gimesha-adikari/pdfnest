/**
 * Shared Press Room surface classes for dialogs and toasts (spec §8 "Modals, toasts, tooltips").
 *
 * The project has no shared dialog or toast component to wrap: AuthModal, PolicyConsentDialog, CommandSystem and the
 * MobileNav drawer each build their own surface, and GlobalNotifications builds its own dark toast. These constants are
 * the single description of the new look; each of those components adopts them when its stage restyles it (the
 * MobileNav drawer already does). No dialog library is introduced.
 *
 * Pairs: foreground / muted on --surface; status colour only as the 4px left rule (decoration).
 */
/**
 * Backdrop: --scrim. Paper = ink at 50% (spec). Darkroom = page colour #15130F at 75% (derived, stage 6): ink at 50% would be a cream
 * veil on a dark page. The dialog edge is its 1px ink border (>= 13:1 against either veil).
 */
export const DIALOG_BACKDROP = "fixed inset-0 bg-[var(--scrim)]";

/** Dialog panel: surface, 1px ink, 4px radius, hard 4px shadow (shadow-ink), 150ms fade + 4px rise (none under reduced motion). */
export const DIALOG_SURFACE =
    "rounded-[var(--radius-press-lg)] border border-[var(--ink)] bg-[var(--surface)] text-[var(--foreground)] " +
    "[box-shadow:var(--shadow-dialog)] motion-safe:animate-[dialog-rise_150ms_cubic-bezier(0.2,0,0,1)]";

export const DIALOG_TITLE = "border-b border-[var(--outline)] pb-3 font-display text-[22px] font-medium leading-7 tracking-[-0.25px]";

export type ToastStatus = "success" | "warning" | "error" | "info";

const toastRule: Record<ToastStatus, string> = {
    success: "border-l-[var(--success)]",
    warning: "border-l-[var(--warning)]",
    error: "border-l-[var(--error)]",
    info: "border-l-[var(--info)]",
};

/** Toast: surface, 1px ink, 4px status rule on the left, 2px hard shadow. Pair the colour with an icon and a label. */
export function toastSurface(status: ToastStatus): string {
    return `rounded-[var(--radius-press)] border border-l-4 border-[var(--ink)] ${toastRule[status]} bg-[var(--surface)] text-[var(--foreground)] [box-shadow:var(--shadow-stamp)]`;
}
