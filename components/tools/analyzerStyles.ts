/**
 * Press Room class strings shared by the Repository Analyzer views (stage 5b). Strings only, no imports, so any loader or
 * unit test can read this file. Every value is a token or comes from docs/design/press-room-spec.md; (D) marks derived rules.
 *
 * Surfaces: panels sit on --background (cards on surface, never on container). Insets sit inside a panel and use --background.
 * Text pairs used here: foreground / muted on --surface, --background and --container; primary on --surface and --background;
 * on-primary on primary. Primary and secondary are never used as text on --container (4.14 / 4.47 in Paper).
 * Vermilion (--primary, --error) is the call-to-action and error colour only: errors always carry an icon and text.
 */

/** Panel: surface, 1px outline, 2px radius, 24px padding (spec §4 card). */
export const PANEL = "rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6 text-[var(--foreground)]";

/** Inset tile inside a panel: --background fill so muted text keeps 5.1+ in both themes. */
export const INSET = "rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)]";

/** Mono-sm label: 11px uppercase, muted (spec §2 mono-sm). */
export const EYEBROW = "font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--muted)]";

/** Mono-sm label in ink (counts, section labels that carry meaning). */
export const EYEBROW_INK = "font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--foreground)]";

/** Page / result title: Fraunces 500 (spec §2 headline-lg, scaled to the Analyzer's dense layout). */
export const TITLE = "font-display text-[24px] font-medium leading-[30px] tracking-[-0.25px] text-[var(--foreground)]";

/** Panel heading: Fraunces 500 18/24 (spec title-sm, (D) used for card titles in dense views). */
export const HEADING = "font-display text-[18px] font-medium leading-6 text-[var(--foreground)]";

/** Sub-heading inside a view. */
export const SUBHEADING = "font-display text-[16px] font-medium leading-6 text-[var(--foreground)]";

/** Body copy, body-sm 13/19 muted. */
export const BODY_MUTED = "text-[13px] leading-[19px] text-[var(--muted)]";

/** Section rule under a panel header (spec §3 section bar). */
export const SECTION_BAR = "border-b border-[var(--outline)] pb-4";

/** Result / explorer tab: nav pattern (spec §8 Tabs): label-lg, active primary + 2px primary underline, idle muted to ink. */
export const TAB_BASE =
    "inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3 py-2 text-[14px] font-semibold leading-[18px] tracking-[0.2px] " +
    "transition-colors duration-[var(--duration-stamp)]";
export const TAB_ACTIVE = "border-[var(--primary)] text-[var(--primary)]";
export const TAB_IDLE = "border-transparent text-[var(--muted)] hover:text-[var(--foreground)]";
export const TAB_STRIP = "flex min-w-0 gap-1 overflow-x-auto border-b border-[var(--outline)]";

export function tabClass(active: boolean): string {
    return `${TAB_BASE} ${active ? TAB_ACTIVE : TAB_IDLE}`;
}

/** The three source tabs (Git URL / Local Directory / ZIP Archive): icon above the label on phones so all three fit, row from sm up. */
export const SOURCE_TAB_BASE =
    "flex flex-1 flex-col items-center justify-center gap-1 border-b-2 px-1 py-2 text-center text-[13px] font-semibold leading-[18px] tracking-[0.2px] " +
    "transition-colors duration-[var(--duration-stamp)] sm:flex-none sm:flex-row sm:gap-2 sm:whitespace-nowrap sm:px-3 sm:text-[14px]";

export function sourceTabClass(active: boolean): string {
    return `${SOURCE_TAB_BASE} ${active ? TAB_ACTIVE : TAB_IDLE}`;
}

/** Selectable chip / option card (aria-pressed or button toggles): selected = container fill + ink border (stage 5a convention). */
export const OPTION_BASE =
    "rounded-[var(--radius-press)] border text-left text-[var(--foreground)] transition-colors duration-[var(--duration-stamp)]";
export const OPTION_ON = "border-[var(--ink)] bg-[var(--container)]";
export const OPTION_OFF = "border-[var(--outline-strong)] bg-[var(--surface)] hover:border-[var(--ink)]";

export function optionClass(selected: boolean): string {
    return `${OPTION_BASE} ${selected ? OPTION_ON : OPTION_OFF}`;
}

/** Text-style action (Select all, Add pattern): primary on surface, underlined (spec §8 links). */
export const TEXT_ACTION =
    "inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--primary)] underline decoration-1 underline-offset-2 hover:text-[var(--foreground)]";
export const TEXT_ACTION_MUTED =
    "inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--muted)] underline decoration-1 underline-offset-2 hover:text-[var(--foreground)]";

/** Secondary command (copy, download, zoom) when a Button would need a router: 1px ink border, hover container (spec §8). */
export const COMMAND =
    "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-[var(--radius-press)] border border-[var(--ink)] bg-transparent px-3 py-1.5 " +
    "text-[13px] font-semibold leading-[18px] tracking-[0.2px] text-[var(--foreground)] transition-colors duration-[var(--duration-stamp)] " +
    "hover:bg-[var(--container)] disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)] disabled:text-[var(--muted)] " +
    "disabled:hover:bg-[var(--container)]";

/** Icon-only copy / remove control inside a row. */
export const ROW_ICON_BUTTON =
    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-press)] border border-transparent text-[var(--muted)] " +
    "transition-colors duration-[var(--duration-stamp)] hover:border-[var(--outline-strong)] hover:bg-[var(--container)] hover:text-[var(--foreground)]";

/** Ledger table (spec §8 Tables): wrapper scrolls inside itself; header container + mono-sm; rows ruled with --outline. */
export const TABLE_WRAP = "overflow-x-auto rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)]";
export const TABLE = "w-full text-left text-[13px] leading-[19px]";
export const THEAD = "border-b border-[var(--ink)] bg-[var(--container)]";
export const TH = "px-3 py-2 font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] text-[var(--muted)] whitespace-nowrap";
export const TBODY = "divide-y divide-[var(--outline)]";
export const TR = "hover:bg-[var(--container)]";
export const TD = "px-3 py-2 align-top";
export const TD_MONO = "px-3 py-2 align-top font-mono text-[13px] leading-[18px] tabular-nums";

/** Code surface (spec §8 Code and Markdown): --surface, not --container. */
export const CODE_BLOCK =
    "max-w-full overflow-auto rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--surface)] p-4 font-mono text-[12px] leading-[18px] text-[var(--foreground)]";

/** Inline chip for a path / pattern / command token. */
export const TOKEN_CHIP =
    "inline-flex items-center gap-1.5 rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[12px] font-medium text-[var(--foreground)]";

/** Empty / status block: dashed outline platen-bed look (spec §8 Empty states). */
export const EMPTY_BED = "rounded-[var(--radius-press)] border border-dashed border-[var(--outline-strong)] bg-[var(--surface)] p-6 text-center";

/** Error block: margin-note with a primary left rule. Always render an icon and a text label with it. */
export const ERROR_NOTE =
    "rounded-[var(--radius-press)] border border-l-2 border-[var(--outline)] border-l-[var(--primary)] bg-[var(--surface)] p-4 text-[var(--foreground)] outline-none";

/** Warning / caution note: margin-note with a warning left rule; text stays ink / muted, never amber. */
export const WARNING_NOTE =
    "rounded-[var(--radius-press)] border border-l-2 border-[var(--outline)] border-l-[var(--warning)] bg-[var(--surface)] p-4 text-[var(--foreground)]";

/** Stat tile: --background inset with a mono label and a Fraunces number. */
export const STAT_VALUE = "mt-1 font-display text-[24px] font-medium leading-[30px] tabular-nums text-[var(--foreground)]";
