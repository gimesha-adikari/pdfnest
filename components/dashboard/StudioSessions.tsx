"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FILE_RETENTION_COPY } from "@/lib/fileRetentionCopy";
import { AlertTriangle, BookOpen, Check, ChevronLeft, ChevronRight, FileText, MoreHorizontal, Pencil, RefreshCw, Search, Trash2, X } from "lucide-react";
import { studioV2Api, studioV2PageTileURL, StudioSessionSummaryDTO } from "@/lib/studio-v2/api";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Button";
import { DIALOG_BACKDROP, DIALOG_SURFACE } from "@/components/ui/surfaces";

const MONO = "font-mono text-[11px] font-medium uppercase leading-[15px] tracking-[0.8px] tabular-nums";
const FIELD = "w-full rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--surface)] text-[15px] leading-[22px] text-[var(--foreground)] placeholder:text-[var(--muted)] outline-none hover:border-[var(--ink)] focus:border-[var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]";

function sessionTitle(item: StudioSessionSummaryDTO) {
  const title = item.session.title?.trim();
  if (title) return title;
  const filename = item.document.original_filename || item.document.original_file_name || "";
  return filename.replace(/\.pdf$/i, "") || "Untitled Studio Session";
}

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Recently edited";
  return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

function Skeletons({ compact }: { compact: boolean }) {
  return <div className={compact ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "border-t border-[var(--outline)]"} aria-label="Loading Studio sessions" aria-busy="true">
    {Array.from({ length: compact ? 3 : 5 }).map((_, index) => <div key={index} className={compact ? "h-72 motion-safe:animate-pulse rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)]" : "h-28 motion-safe:animate-pulse border-b border-[var(--outline)] bg-[var(--container)]"} />)}
  </div>;
}

function SessionCard({ item, onDelete, onRename, compact, now }: { item: StudioSessionSummaryDTO; onDelete: (item: StudioSessionSummaryDTO) => void; onRename: (item: StudioSessionSummaryDTO) => void; compact: boolean; now: number }) {
  const expired = new Date(item.session.expires_at).getTime() <= now;
  const title = sessionTitle(item);
  const filename = item.document.original_filename || item.document.original_file_name || "PDF document";
  const tile = item.preview_page_id && item.active_version?.id ? studioV2PageTileURL(item.session.id, item.active_version.id, item.preview_page_id) : "";
  return <article className={`group relative ${compact ? "overflow-hidden rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] transition-colors hover:border-[var(--ink)]" : "flex items-center gap-5 border-b border-[var(--outline)] px-1 py-4 transition-colors hover:bg-[var(--container)]"}`}>
    <div className={compact ? "aspect-[16/9] border-b border-[var(--outline)] bg-[var(--page-paper)]" : "h-20 w-28 shrink-0 overflow-hidden rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--page-paper)]"}>
      {tile ? <img src={tile} alt="" className="h-full w-full object-cover opacity-90" /> : <div className="flex h-full items-center justify-center text-[var(--page-overlay-ink)]"><FileText size={compact ? 30 : 24} aria-hidden="true" /></div>}
    </div>
    <div className={compact ? "p-4" : "min-w-0 flex-1"}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><h3 className="truncate font-display text-[17px] font-medium leading-[22px] text-[var(--foreground)]">{title}</h3><p className={`mt-1 truncate normal-case ${MONO} text-[var(--muted)]`}>{filename}</p></div>
        <div className="relative shrink-0"><details><summary className="flex h-8 w-8 cursor-pointer list-none items-center justify-center rounded-[var(--radius-press)] border border-transparent text-[var(--muted)] hover:border-[var(--outline-strong)] hover:bg-[var(--container)] hover:text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]" aria-label={`Actions for ${title}`}><MoreHorizontal size={18} /></summary><div className="absolute right-0 top-9 z-20 w-36 rounded-[var(--radius-press-lg)] border border-[var(--ink)] bg-[var(--surface)] p-1 [box-shadow:var(--shadow-dialog)]"><button onClick={() => onRename(item)} className="flex w-full items-center gap-2 rounded-[var(--radius-press)] px-3 py-2 text-left text-[13px] text-[var(--foreground)] hover:bg-[var(--container)]"><Pencil size={13} aria-hidden="true"/> Rename</button><button onClick={() => onDelete(item)} className="flex w-full items-center gap-2 rounded-[var(--radius-press)] px-3 py-2 text-left text-[13px] text-[var(--foreground)] hover:bg-[var(--container)]"><Trash2 size={13} className="text-[var(--error)]" aria-hidden="true"/> Delete</button></div></details></div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 ${MONO} text-[var(--muted)]"><span>{item.document.initial_page_count} {item.document.initial_page_count === 1 ? "page" : "pages"}</span><span>Edited {formatDate(item.session.last_accessed_at)}</span><span className={`inline-flex items-center gap-1 rounded-[var(--radius-press)] border px-1.5 ${expired ? "border-[var(--warning)] text-[var(--warning-text)]" : "border-[var(--outline-strong)] text-[var(--foreground)]"}`}>{expired ? "Expired" : "Saved"}</span></div>
      <Link href={expired ? "#" : `/studio-v2?session_id=${encodeURIComponent(item.session.id)}`} aria-disabled={expired} onClick={(event) => { if (expired) event.preventDefault(); }} className={`mt-4 inline-flex min-h-9 w-full items-center justify-center rounded-[var(--radius-press)] border px-3 py-2 text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] ${expired ? "cursor-not-allowed border-[var(--outline)] bg-[var(--container)] text-[var(--muted)]" : "border-[var(--ink)] bg-[var(--surface)] text-[var(--foreground)] [box-shadow:var(--shadow-stamp)] hover:bg-[var(--container)]"}`}>{expired ? "Session unavailable" : "Continue editing"}</Link>
    </div>
  </article>;
}

export default function StudioSessions({ compact = false }: { compact?: boolean }) {
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const [items, setItems] = useState<StudioSessionSummaryDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<"edited" | "created">("edited");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ kind: "delete" | "rename"; item: StudioSessionSummaryDTO } | null>(null);
  const [title, setTitle] = useState("");
  const [now] = useState(() => Date.now());
  const pageSize = compact ? 6 : 12;

  const load = useCallback(async () => { if (authLoading || !isLoggedIn) return; setLoading(true); setError(null); try { const response = await studioV2Api.listSessions({ query, sort, page, pageSize }); setItems(response.sessions || []); setTotal(response.total || 0); } catch (err) { setError(err instanceof Error ? err.message : "We couldn't load your Studio sessions."); } finally { setLoading(false); } }, [authLoading, isLoggedIn, page, pageSize, query, sort]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const visibleItems = useMemo(() => compact ? items.slice(0, 6) : items, [compact, items]);
  if (authLoading || (!isLoggedIn && loading)) return null;
  if (!isLoggedIn) return null;

  const openRename = (item: StudioSessionSummaryDTO) => { setTitle(sessionTitle(item)); setDialog({ kind: "rename", item }); };
  const confirm = async () => { if (!dialog) return; try { if (dialog.kind === "delete") { await studioV2Api.deleteSession(dialog.item.session.id); setItems((current) => current.filter((item) => item.session.id !== dialog.item.session.id)); setTotal((current) => Math.max(0, current - 1)); } else { const response = await studioV2Api.renameSession(dialog.item.session.id, title); setItems((current) => current.map((item) => item.session.id === dialog.item.session.id ? { ...item, session: { ...item.session, title: response.title } } : item)); } setDialog(null); } catch (err) { setError(err instanceof Error ? err.message : "The session action failed."); } };

  return <section className={compact ? "space-y-5" : "mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6 lg:px-8"}>
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><div className="flex items-center gap-2 text-[var(--secondary)]"><BookOpen size={16} aria-hidden="true"/><span className={MONO}>Workspace library</span></div><h2 className={`mt-2 font-display font-medium text-[var(--foreground)] ${compact ? "text-[22px] leading-7 tracking-[-0.25px]" : "text-[30px] leading-[34px] tracking-[-0.5px]"}`}>Studio Sessions</h2><p className="mt-1 text-[15px] leading-[22px] text-[var(--muted)]">Continue editing your saved PDF Studio work.</p></div>{compact ? <Link href="/dashboard/studio-sessions" className="text-[13px] font-semibold text-[var(--foreground)] underline decoration-[var(--outline-strong)] underline-offset-4 hover:decoration-[var(--ink)]">View all <span aria-hidden="true">→</span></Link> : null}</div>
    {!compact && <div className="flex flex-col gap-3 sm:flex-row"><label className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" size={16} aria-hidden="true"/><input value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search sessions or PDF filenames" className={`${FIELD} py-2.5 pl-10 pr-4`} /></label><select value={sort} onChange={(event) => { setSort(event.target.value as "edited" | "created"); setPage(1); }} aria-label="Sort Studio sessions" className={`${FIELD} w-auto px-3 py-2.5`}><option value="edited">Last edited</option><option value="created">Recently created</option></select></div>}
    {loading ? <Skeletons compact={compact} /> : error ? <div role="alert" className="rounded-[var(--radius-press)] border border-[var(--outline)] border-l-2 border-l-[var(--error)] bg-[var(--surface)] p-6"><p className="flex items-start gap-2 text-[15px] leading-[22px] text-[var(--foreground)]"><AlertTriangle size={18} className="mt-0.5 shrink-0 text-[var(--error)]" aria-hidden="true"/><span>{error}</span></p><Button variant="secondary" size="sm" className="mt-4" onClick={() => void load()} iconLeft={<RefreshCw size={14} aria-hidden="true"/>}>Try again</Button></div> : visibleItems.length === 0 ? <div className="rounded-[var(--radius-press)] border border-dashed border-[var(--outline-strong)] bg-[var(--surface)] px-6 py-14 text-center"><FileText className="mx-auto text-[var(--muted)]" size={24} aria-hidden="true"/><h3 className="mt-4 font-display text-[22px] font-medium leading-7 tracking-[-0.25px] text-[var(--foreground)]">No Studio sessions yet</h3><p className="mx-auto mt-2 max-w-md text-[13px] leading-[19px] text-[var(--muted)]">Your saved Studio work will appear here so you can continue editing whenever you return.</p><Button href="/studio-v2" variant="primary" size="sm" className="mt-5">Open PDF Studio</Button></div> : <div className={compact ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "border-t border-[var(--outline)]"}>{visibleItems.map((item) => <SessionCard key={item.session.id} item={item} onDelete={(selected) => setDialog({ kind: "delete", item: selected })} onRename={openRename} compact={compact} now={now}/>)}</div>}
    {!compact && pages > 1 && <div className="flex items-center justify-between border-t border-[var(--outline)] pt-4"><span className={`${MONO} text-[var(--muted)]`}>Page {page} of {pages}</span><div className="flex gap-2"><button disabled={page === 1} onClick={() => setPage((current) => current - 1)} className="rounded-[var(--radius-press)] border border-[var(--outline-strong)] p-2 text-[var(--foreground)] hover:border-[var(--ink)] hover:bg-[var(--container)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:text-[var(--muted)]" aria-label="Previous page"><ChevronLeft size={16}/></button><button disabled={page === pages} onClick={() => setPage((current) => current + 1)} className="rounded-[var(--radius-press)] border border-[var(--outline-strong)] p-2 text-[var(--foreground)] hover:border-[var(--ink)] hover:bg-[var(--container)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)] disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:text-[var(--muted)]" aria-label="Next page"><ChevronRight size={16}/></button></div></div>}
    {dialog && (
      <div className={`${DIALOG_BACKDROP} z-[100] flex items-center justify-center p-4`} role="presentation">
        <div role="dialog" aria-modal="true" aria-labelledby="studio-session-dialog-title" className={`w-full max-w-md p-6 ${DIALOG_SURFACE}`}>
          <div className="flex items-start justify-between gap-4">
            <div><h2 id="studio-session-dialog-title" className="font-display text-[22px] font-medium leading-7 tracking-[-0.25px]">{dialog.kind === "delete" ? "Delete session?" : "Rename session"}</h2>{dialog.kind === "delete" && <p className="mt-2 text-[13px] leading-[19px] text-[var(--muted)]">{FILE_RETENTION_COPY.studioSessionRemoval}</p>}</div>
            <button onClick={() => setDialog(null)} aria-label="Close dialog" className="rounded-[var(--radius-press)] border border-transparent p-1 text-[var(--muted)] hover:border-[var(--outline-strong)] hover:bg-[var(--container)] hover:text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ink)]"><X size={18} aria-hidden="true"/></button>
          </div>
          {dialog.kind === "rename" && <input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} maxLength={255} className={`mt-5 ${FIELD} px-3 py-2`} />}
          <div className="mt-6 flex justify-end gap-2"><Button variant="secondary" size="sm" onClick={() => setDialog(null)}>Cancel</Button><Button variant={dialog.kind === "delete" ? "destructive" : "primary"} size="sm" onClick={() => void confirm()} disabled={dialog.kind === "rename" && !title.trim()}>{dialog.kind === "delete" ? "Delete" : <><Check size={14} className="mr-1 inline" aria-hidden="true"/> Save</>}</Button></div>
        </div>
      </div>
    )}
  </section>;
}
