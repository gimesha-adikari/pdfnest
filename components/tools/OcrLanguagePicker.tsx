"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";

import {
    AUTO_LANGUAGE_LABEL,
    languageLabel,
    languageSearchText,
    languageValue,
    orderedLanguageOptions,
    selectedLanguageCodes,
} from "@/lib/languagePresentation";
import type { OcrTextV2Language } from "@/lib/ocrV2";

import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
interface OcrLanguagePickerProps {
    languages: OcrTextV2Language[];
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    /** Badge after the auto-detect option; null hides it. */
    autoBadge?: string | null;
    /** Optional short note under the auto-detect option. */
    autoNote?: string;
}

export default function OcrLanguagePicker({ languages, value, onChange, disabled = false, autoBadge = "Recommended", autoNote }: OcrLanguagePickerProps) {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const rootRef = useRef<HTMLDivElement>(null);
    const searchRef = useRef<HTMLInputElement>(null);
    const options = useMemo(() => orderedLanguageOptions(languages), [languages]);
    const filteredOptions = useMemo(() => {
        const normalizedQuery = query.trim().toLocaleLowerCase();
        if (!normalizedQuery) return options;
        return options.filter((language) => languageSearchText(language).includes(normalizedQuery));
    }, [options, query]);
    const selected = selectedLanguageCodes(value);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (event: PointerEvent) => {
            if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", onPointerDown);
        searchRef.current?.focus();
        return () => document.removeEventListener("pointerdown", onPointerDown);
    }, [open]);

    const selectAuto = () => {
        onChange("auto");
        setQuery("");
        setOpen(false);
    };

    const toggleLanguage = (code: string) => {
        const next = selected.includes(code) ? selected.filter((item) => item !== code) : [...selected, code];
        onChange(languageValue(next));
    };

    const selectedLabels = value === "auto"
        ? [AUTO_LANGUAGE_LABEL]
        : selected.map((code) => languageLabel(languages.find((language) => language.code === code) || { code, name: code }));

    return (
        <div ref={rootRef} className="relative mt-5" onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}>
            <Button variant="secondary" size="sm"
                type="button"
                role="combobox"
                aria-label="OCR language"
                aria-expanded={open}
                aria-controls="ocr-language-options"
                disabled={disabled}
                onClick={() => setOpen((current) => !current)}
                onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}
            >
                <span className="flex min-w-0 flex-wrap gap-1.5">
                    {selectedLabels.length > 0 ? selectedLabels.map((label) => (
                        <span key={label} className="rounded-[var(--radius-press)] bg-[var(--container)] px-2 py-1 text-xs font-semibold text-[var(--foreground)]">{label}</span>
                    )) : <span className="text-[var(--muted)]">Choose languages</span>}
                </span>
                <ChevronDown size={16} className="shrink-0 text-[var(--muted)]" />
            </Button>

            {open && (
                <div id="ocr-language-options" className="absolute z-30 mt-2 w-full rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-3 " role="listbox" aria-label="OCR languages" aria-multiselectable="true">
                    <div className="relative">
                        <Search size={15} className="pointer-events-none absolute left-3 top-3 text-[var(--muted)]" />
                        <Input
                            ref={searchRef}
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            onKeyDown={(event) => { if (event.key === "Escape") setOpen(false); }}
                            placeholder="Search languages..."
                            aria-label="Search languages"
                        />
                    </div>
                    <div className="mt-3 max-h-72 overflow-y-auto" role="presentation">
                        <p className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">Automatic</p>
                        <Button variant="ghost" size="sm" type="button" role="option" aria-selected={value === "auto"} onClick={selectAuto}>
                            <span>{AUTO_LANGUAGE_LABEL}{autoBadge && <> <span className="ml-1 text-xs font-normal text-[var(--foreground)]">{autoBadge}</span></>}{autoNote && <span className="mt-0.5 block text-xs font-normal text-[var(--muted)]">{autoNote}</span>}</span>
                            {value === "auto" && <Check size={15} className="text-[var(--primary)]" />}
                        </Button>
                        <p className="mt-3 px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">Languages</p>
                        {filteredOptions.length > 0 ? filteredOptions.map((language) => {
                            const isSelected = selected.includes(language.code);
                            return <button key={language.code} type="button" role="option" aria-selected={isSelected} onClick={() => toggleLanguage(language.code)} className="flex w-full items-center justify-between rounded-[var(--radius-press)] px-2 py-2.5 text-left text-sm hover:bg-[var(--container)]"><span>{languageLabel(language)}</span>{isSelected && <Check size={15} className="text-[var(--primary)]" />}</button>;
                        }) : <p className="px-2 py-3 text-xs text-[var(--muted)]">No matching languages.</p>}
                    </div>
                    {selected.length > 0 && value !== "auto" && <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--outline)] pt-3">{selected.map((code) => { const label = languageLabel(languages.find((language) => language.code === code) || { code, name: code }); return <button key={code} type="button" onClick={() => toggleLanguage(code)} className="inline-flex items-center gap-1 rounded-[var(--radius-press)] border border-[var(--outline)] px-2 py-1 text-xs text-[var(--muted)] hover:border-[var(--ink)]" aria-label={`Remove ${label}`}><span>{label}</span><X size={12} /></button>; })}</div>}
                </div>
            )}
        </div>
    );
}
