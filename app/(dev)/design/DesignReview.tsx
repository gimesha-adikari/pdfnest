"use client";

/**
 * TEMPORARY (stage 2): renders every Press Room primitive and the Header/Footer states in both themes side by side.
 * Each column carries its own data-theme, so both palettes are visible at once regardless of the OS/toggle setting.
 * Decide at stage 7 whether to delete this file together with page.tsx.
 */

import { useState, type ReactNode } from "react";
import dynamic from "next/dynamic";
import { Merge, PenLine, Trash2, Download, CheckCircle2, AlertTriangle, XCircle, Info } from "lucide-react";
import { HeaderView } from "@/components/Header";
import { FooterView } from "@/components/Footer";
import {
    Badge, Button, Card, Checkbox, Field, Input, MarginNote, Radio, Receipt, Roller, Select, StatusDot, Switch, Tabs, Textarea, ToolCardShell,
    DIALOG_SURFACE, DIALOG_TITLE, toastSurface,
} from "@/components/ui";
import { PlatenBed } from "@/components/pdf/PdfUploader";
import type { ButtonSize, ButtonVariant, TabCategory } from "@/components/ui";
// The Markdown renderer sanitises differently on server and client, so the sample renders on the client only.
const MarkdownView = dynamic(() => import("@/components/markdown/MarkdownView"), { ssr: false });
import { ToolProvider } from "@/context/ToolContext";
import { NAV_TOOLS_FALLBACK } from "@/lib/toolsData";
import { getToolCode, TOOL_CATEGORY_LABEL } from "@/lib/toolCodes";

const categories: TabCategory[] = ["organize", "edit", "convert", "create", "security", "optimize", "studio"];
const variants: ButtonVariant[] = ["primary", "secondary", "ghost", "destructive", "link"];
const sizes: ButtonSize[] = ["sm", "md", "lg"];

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="min-w-0 space-y-3">
            <h2 className="border-b border-[var(--outline)] pb-1 font-mono text-[11px] font-medium uppercase tracking-wider text-[var(--muted)]">{title}</h2>
            <div className="overflow-x-auto">{children}</div>
        </section>
    );
}

function Specimen({ theme }: { theme: "light" | "dark" }) {
    const [tab, setTab] = useState("all");
    const [on, setOn] = useState(true);
    const [checked, setChecked] = useState(true);
    const sample = NAV_TOOLS_FALLBACK.slice(0, 3);

    return (
        <div data-theme={theme} className="min-w-0 space-y-8 bg-[var(--background)] p-6 text-[var(--foreground)]">
            <h1 className="font-display text-[32px] font-medium leading-[38px] tracking-[-0.5px]">{theme === "light" ? "Paper" : "Darkroom"}</h1>

            <Section title="Header: logged out, free billing, home">
                <HeaderView sticky={false} pathname="/" tools={NAV_TOOLS_FALLBACK} billingMode="free" isLoggedIn={false} isGuest />
            </Section>
            <Section title="Header: logged in, normal billing (pro), tool page">
                <HeaderView sticky={false} pathname="/merge-pdf" tools={NAV_TOOLS_FALLBACK} billingMode="normal" isLoggedIn isGuest={false} userEmail="reader@example.com" userRole="admin" tier="pro" />
            </Section>
            <Section title="Header: tools directory, normal billing, logged out">
                <HeaderView sticky={false} pathname="/tools" tools={NAV_TOOLS_FALLBACK} billingMode="normal" isLoggedIn={false} isGuest />
            </Section>
            <Section title="Header: narrow (390px)">
                <div className="w-[390px] max-w-full overflow-hidden border border-dashed border-[var(--outline)]">
                    <HeaderView sticky={false} pathname="/pdf-to-word" tools={NAV_TOOLS_FALLBACK} billingMode="free" isLoggedIn={false} isGuest />
                </div>
            </Section>

            <Section title="Buttons (variants x sizes, states)">
                <div className="space-y-4">
                    {variants.map((variant) => (
                        <div key={variant} className="flex flex-wrap items-center gap-4">
                            <span className="w-24 font-mono text-[11px] uppercase text-[var(--muted)]">{variant}</span>
                            {sizes.map((size) => (
                                <Button key={size} variant={variant} size={size}>{variant === "destructive" ? "Delete" : "Merge"} {size}</Button>
                            ))}
                            <Button variant={variant} disabled>Disabled</Button>
                            <Button variant={variant} loading>Merge</Button>
                        </div>
                    ))}
                    <div className="flex flex-wrap items-center gap-4">
                        <Button iconLeft={<Download size={16} aria-hidden />}>With icon</Button>
                        <Button variant="destructive" iconLeft={<Trash2 size={16} aria-hidden />}>Remove file</Button>
                        <Button href="/tools" variant="secondary">As link</Button>
                        <Button href="/tools" disabled>Disabled link</Button>
                    </div>
                </div>
            </Section>

            <Section title="Badges">
                <div className="flex flex-wrap items-center gap-3">
                    <Badge>Neutral</Badge>
                    <Badge variant="accent">New</Badge>
                    <Badge variant="code">ORG-01</Badge>
                    <Badge variant="success">Success</Badge>
                    <Badge variant="warning">Warning</Badge>
                    <Badge variant="error">Error</Badge>
                    <Badge variant="info">Info</Badge>
                    <Badge variant="stamp">Free</Badge>
                    <Badge variant="stamp" tone="info">Done</Badge>
                    <span className="inline-flex items-center gap-2 text-[13px]"><StatusDot tone="success" /> Online</span>
                </div>
            </Section>

            <Section title="Tabs (seven category rules)">
                <Tabs ariaLabel="Categories" idBase={`demo-${theme}`} value={tab} onValueChange={setTab}
                    tabs={[{ id: "all", label: "All" }, ...categories.map((c) => ({ id: c, label: TOOL_CATEGORY_LABEL[c], category: c }))]} />
                <div role="tabpanel" id={`demo-${theme}-panel`} aria-labelledby={`demo-${theme}-tab-${tab}`} className="pt-2 font-mono text-[11px] uppercase text-[var(--muted)]">
                    Selected: {tab}
                </div>
            </Section>

            <Section title="Cards">
                <div className="grid gap-4 md:grid-cols-2">
                    <Card>Plain card on --background. <Card interactive className="mt-3">Interactive card (hover border ink)</Card></Card>
                    <MarginNote title="Margin note">Left rule in primary, mono title, body in muted.</MarginNote>
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                    {sample.map((tool, index) => (
                        <ToolCardShell
                            key={tool.href}
                            code={getToolCode(tool.href)}
                            icon={index % 2 ? <PenLine size={22} className="text-[var(--secondary)]" /> : <Merge size={22} className="text-[var(--primary)]" />}
                            title={tool.title}
                            description={tool.description}
                            category={TOOL_CATEGORY_LABEL[tool.category]}
                            href={tool.href}
                            prefetch={false}
                        />
                    ))}
                </div>
            </Section>

            <Section title="Fields">
                <div className="grid gap-4 md:grid-cols-2">
                    <Field id={`name-${theme}`} label="Name" hint="Shown on your receipt."><Input placeholder="Ada Lovelace" /></Field>
                    <Field id={`email-${theme}`} label="Email" error="Enter a valid email address."><Input type="email" defaultValue="not-an-email" /></Field>
                    <Field id={`off-${theme}`} label="Disabled"><Input disabled defaultValue="Locked" /></Field>
                    <Field id={`sel-${theme}`} label="Format"><Select defaultValue="pdf"><option value="pdf">PDF</option><option value="docx">Word</option></Select></Field>
                    <Field id={`ta-${theme}`} label="Notes" className="md:col-span-2"><Textarea placeholder="Optional notes" /></Field>
                </div>
                <div className="flex flex-wrap items-center gap-6">
                    <Checkbox id={`cb-${theme}`} label="Checked" checked={checked} onChange={(event) => setChecked(event.target.checked)} />
                    <Checkbox id={`cb2-${theme}`} label="Unchecked" />
                    <Checkbox id={`cb3-${theme}`} label="Disabled" disabled />
                    <Radio id={`r1-${theme}`} name={`r-${theme}`} label="One" defaultChecked />
                    <Radio id={`r2-${theme}`} name={`r-${theme}`} label="Two" />
                    <span className="inline-flex items-center gap-2 text-[13px]"><Switch aria-label="Demo switch" checked={on} onCheckedChange={setOn} /> {on ? "On" : "Off"}</span>
                    <Switch aria-label="Disabled switch" checked={false} disabled />
                </div>
            </Section>

            <Section title="Dialog and toast surfaces">
                <div className={`${DIALOG_SURFACE} max-w-sm p-5`}>
                    <h3 className={DIALOG_TITLE}>Discard changes?</h3>
                    <p className="mt-3 text-[13px] text-[var(--muted)]">Dialog surface: ink border, 4px radius, hard 4px shadow.</p>
                    <div className="mt-4 flex gap-3"><Button size="sm" variant="secondary">Keep editing</Button><Button size="sm" variant="destructive">Discard</Button></div>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                    {([
                        ["success", CheckCircle2, "text-[var(--success)]", "Success"],
                        ["warning", AlertTriangle, "text-[var(--warning)]", "Warning"],
                        ["error", XCircle, "text-[var(--error)]", "Error"],
                        ["info", Info, "text-[var(--info)]", "Info"],
                    ] as const).map(([status, Icon, colour, label]) => (
                        <div key={status} className={`${toastSurface(status)} flex items-start gap-3 p-4`}>
                            <Icon size={18} aria-hidden="true" className={`mt-0.5 shrink-0 ${colour}`} />
                            <div className="min-w-0">
                                <div className="font-mono text-[11px] font-medium uppercase tracking-[0.8px]">{label}</div>
                                <p className="mt-1 text-[13px] leading-[19px]">Toast message text for {status}.</p>
                                <p className="mt-1 font-mono text-[11px] text-[var(--muted)]">Auto-dismisses in 5s</p>
                            </div>
                        </div>
                    ))}
                </div>
            </Section>

            <Section title="Roller progress">
                <div className="space-y-5 bg-[var(--surface)] p-4">
                    <Roller value={0} label="Pressing" />
                    <Roller value={42} label="Pressing" detail="3.2 MB" />
                    <Roller label="Queued" detail="indeterminate" />
                    <Roller value={100} state="complete" label="Done" />
                    <Roller value={30} state="failed" label="Failed" />
                </div>
            </Section>

            <Section title="Receipt result card">
                <Receipt
                    code="ORG-01"
                    rows={[{ label: "File", value: "merged.pdf" }, { label: "Size", value: "1.20 MB" }, { label: "Original", value: "1.94 MB" }]}
                    summary={{ label: "Size change", value: "−38%" }}
                    actions={<><Button size="lg" iconLeft={<Download size={18} aria-hidden="true" />}>Download File</Button><Button size="lg" variant="secondary">Process Another</Button></>}
                />
                <div className="mt-4">
                    <Receipt rows={[{ label: "File", value: "converted.docx" }]} actions={<Button size="lg">Download File</Button>} />
                </div>
            </Section>

            <Section title="Platen bed (dropzone states)">
                <div className="grid gap-4 lg:grid-cols-2">
                    {(["idle", "drag", "inspecting", "error"] as const).map((state) => (
                        <div key={state} className="space-y-1">
                            <div className="font-mono text-[11px] uppercase text-[var(--muted)]">{state}</div>
                            <PlatenBed
                                state={state}
                                title="Drop PDFs onto the platen"
                                hint={state === "inspecting" ? "Checking PDF protection locally…" : "Drop PDF files here or click to browse"}
                                limit="MAX 100 MB · PDF ONLY"
                                multiple
                                paper
                                error={state === "error" ? "This file is not a PDF." : null}
                            />
                        </div>
                    ))}
                </div>
            </Section>

            <Section title="Markdown sample">
                <Card as="section">
                    <MarkdownView source={"## Heading\n\nBody with a [link](https://example.com) and `inline code`.\n\n> Blockquote as margin note.\n\n```ts\nconst answer = 42; // comment\n```\n"} />
                </Card>
            </Section>

            <Section title="Footer">
                <FooterView billingMode="normal" />
            </Section>
        </div>
    );
}

export default function DesignReview() {
    return (
        <ToolProvider initialTools={NAV_TOOLS_FALLBACK}>
            <main className="mx-auto max-w-[1800px] space-y-4 p-4" data-grain="off">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted)]">
                    Temporary development page. Press Room primitives, Paper (left) and Darkroom (right).
                </p>
                <div className="grid gap-4 xl:grid-cols-2">
                    <Specimen theme="light" />
                    <Specimen theme="dark" />
                </div>
            </main>
        </ToolProvider>
    );
}
