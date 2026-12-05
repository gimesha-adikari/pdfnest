"use client";
import { controlClass } from "@/components/ui/Field";

import React, { useState } from "react";
import Link from "next/link";
import { submitContactTicket, ClientError } from "@/lib/api";
import {
    Mail,
    MessageSquare,
    Send,
    LifeBuoy,
    Bug,
    CreditCard,
    Shield,
    Scale,
    Clock3,
    ArrowRight,
    Paperclip,
    CircleHelp,
    Calendar,
    Loader2,
} from "lucide-react";

export default function ContactForm() {
    const categories = [
        { title: "General", value: "General Support", icon: LifeBuoy, color: "text-[var(--foreground)]" },
        { title: "Technical", value: "Technical Issue", icon: Bug, color: "text-[var(--foreground)]" },
        { title: "Billing", value: "Billing & Refunds", icon: CreditCard, color: "text-[var(--foreground)]" },
        { title: "Security", value: "Security Report", icon: Shield, color: "text-[var(--foreground)]" },
        { title: "Legal", value: "Legal / DMCA", icon: Scale, color: "text-[var(--foreground)]" },
    ];

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        category: "General Support",
        subject: "",
        message: "",
    });

    const [files, setFiles] = useState<File[]>([]);
    const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            // Match the backend attachment limit before constructing the request.
            const selectedFiles = Array.from(e.target.files).slice(0, 5);
            setFiles(selectedFiles);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus("submitting");
        setErrorMessage("");

        const payload = new FormData();
        payload.append("name", formData.name);
        payload.append("email", formData.email);
        payload.append("category", formData.category);
        payload.append("subject", formData.subject);
        payload.append("message", formData.message);

        files.forEach((file) => {
            payload.append("attachments", file);
        });

        try {
            const res = await submitContactTicket(payload);
            setStatus("success");
            setSuccessMessage(`Ticket #${res.ticketNumber}: ${res.message}`);
            setFormData({ name: "", email: "", category: "General Support", subject: "", message: "" });
            setFiles([]);
        } catch (err) {
            setStatus("error");
            const error = err as ClientError;
            setErrorMessage(error.message || "An unexpected error occurred. Please try again.");
        }
    };

    return (
        <main className="mx-auto max-w-7xl px-6 py-16">
            {/* Hero */}
            <section className="mb-14">
                <div className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] px-4 py-1.5 text-sm font-semibold text-[var(--foreground)]">
                    <Mail className="h-4 w-4" />
                    Contact Us
                </div>
                <h1 className="mt-6 text-5xl font-display font-medium tracking-tight">We're here to help.</h1>
                <p className="mt-5 max-w-3xl text-lg leading-8 text-[var(--muted)]">
                    Have a question, found a bug, need billing assistance, or want to report a security issue? Send us a message and we'll get back to you as quickly as possible.
                </p>
                <div className="mt-8 flex flex-wrap gap-4">
                    <div className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] px-4 py-2 text-sm">
                        <Clock3 className="h-4 w-4 text-[var(--foreground)]" />
                        Average response: 1–2 business days
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] px-4 py-2 text-sm">
                        <Calendar className="h-4 w-4 text-[var(--foreground)]" />
                        Monday – Friday (Sri Lanka Time, UTC+5:30)
                    </div>
                </div>
            </section>

            {/* Categories */}
            <section className="mb-10">
                <h2 className="mb-5 text-xl font-display font-medium">What can we help you with?</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {categories.map((category) => (
                        <button
                            key={category.title}
                            type="button"
                            onClick={() => setFormData({ ...formData, category: category.value })}
                            className={`group rounded-[var(--radius-press)] border bg-[var(--surface)] p-6 text-left transition-colors   ${
                                formData.category === category.value ? "border-[var(--primary)] ring-1 " : "border-[var(--outline)] hover:border-[var(--ink)]"
                            }`}
                        >
                            <category.icon className={`h-7 w-7 ${category.color}`} />
                            <h3 className="mt-4 font-display font-medium">{category.title}</h3>
                            <p className="mt-2 text-sm text-[var(--muted)]">
                                Get help with {category.title.toLowerCase()} inquiries.
                            </p>
                        </button>
                    ))}
                </div>
            </section>

            <div className="grid gap-10 lg:grid-cols-[1fr_360px]">
                {/* Form */}
                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-8 flex items-center gap-3">
                        <MessageSquare className="h-6 w-6 text-[var(--foreground)]" />
                        <h2 className="text-2xl font-display font-medium">Send us a message</h2>
                    </div>

                    {status === "success" && (
                        <div className="mb-6 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-4 text-[var(--foreground)]">
                            <h4 className="font-semibold">Message Sent!</h4>
                            <p className="text-sm">{successMessage}</p>
                        </div>
                    )}

                    {status === "error" && (
                        <div className="mb-6 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-4 text-[var(--foreground)]">
                            <h4 className="font-semibold">Failed to send message</h4>
                            <p className="text-sm">{errorMessage}</p>
                        </div>
                    )}

                    <form className="space-y-6" onSubmit={handleSubmit}>
                        <div className="grid gap-6 md:grid-cols-2">
                            <div>
                                <label htmlFor="contact-name" className="mb-2 block text-sm font-medium">
                                    Name
                                </label>
                                <input
                                    type="text"
                                    id="contact-name"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    placeholder="Your name (optional)"
                                    disabled={status === "submitting"}
                                    className={`${controlClass}`}
                                />
                            </div>
                            <div>
                                <label htmlFor="contact-email" className="mb-2 block text-sm font-medium">
                                    Email *
                                </label>
                                <input
                                    type="email"
                                    id="contact-email"
                                    name="email"
                                    required
                                    value={formData.email}
                                    onChange={handleChange}
                                    placeholder="you@example.com"
                                    disabled={status === "submitting"}
                                    className={`${controlClass}`}
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="contact-category" className="mb-2 block text-sm font-medium">
                                Category *
                            </label>
                            <select
                                id="contact-category"
                                name="category"
                                required
                                value={formData.category}
                                onChange={handleChange}
                                disabled={status === "submitting"}
                                className={`${controlClass}`}
                            >
                                <option value="General Support">General Support</option>
                                <option value="Technical Issue">Technical Issue</option>
                                <option value="Billing & Refunds">Billing & Refunds</option>
                                <option value="Security Report">Security Report</option>
                                <option value="Legal / DMCA">Legal / DMCA</option>
                                <option value="Feature Request">Feature Request</option>
                            </select>
                        </div>

                        <div>
                            <label htmlFor="contact-subject" className="mb-2 block text-sm font-medium">
                                Subject *
                            </label>
                            <input
                                type="text"
                                id="contact-subject"
                                name="subject"
                                required
                                value={formData.subject}
                                onChange={handleChange}
                                placeholder="Brief summary"
                                disabled={status === "submitting"}
                                className={`${controlClass}`}
                            />
                        </div>

                        <div>
                            <label htmlFor="contact-message" className="mb-2 block text-sm font-medium">
                                Message *
                            </label>
                            <textarea
                                rows={8}
                                id="contact-message"
                                name="message"
                                required
                                value={formData.message}
                                onChange={handleChange}
                                placeholder="Describe your issue..."
                                disabled={status === "submitting"}
                                className={`${controlClass}`}
                            />
                        </div>

                        <div className="relative rounded-[var(--radius-press)] border border-dashed border-[var(--outline)] bg-[var(--background)] p-5 transition-colors hover:border-[var(--ink)]">
                            <input
                                type="file"
                                id="contact-attachments"
                                multiple
                                onChange={handleFileChange}
                                disabled={status === "submitting"}
                                className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
                                accept=".png,.jpg,.jpeg,.gif,.webp,.pdf"
                            />
                            <div className="flex items-center gap-3">
                                <Paperclip className="h-5 w-5 text-[var(--foreground)]" />
                                <div>
                                    <label htmlFor="contact-attachments" className="block font-medium">
                                        {files.length > 0
                                            ? `${files.length} file(s) attached`
                                            : "Add Attachments (Max 10MB)"}
                                    </label>
                                    <p className="text-sm text-[var(--muted)]">
                                        {files.length > 0
                                            ? files.map(f => f.name).join(", ")
                                            : "Upload screenshots or PDFs to help us diagnose your issue faster."}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={status === "submitting"}
                            className="inline-flex items-center gap-2 rounded-[var(--radius-press)] bg-[var(--primary)] px-6 py-3 font-semibold text-[var(--on-primary)] transition disabled:"
                        >
                            {status === "submitting" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                            {status === "submitting" ? "Sending..." : "Send Message"}
                        </button>
                    </form>
                </section>

                <aside className="space-y-6">
                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-7">
                        <div className="flex items-center gap-3">
                            <Clock3 className="h-6 w-6 text-[var(--foreground)]" />
                            <h3 className="text-xl font-display font-medium">Response Times</h3>
                        </div>
                        <div className="mt-6 space-y-4 text-sm">
                            <div className="flex justify-between">
                                <span>General</span>
                                <span className="font-medium">1–2 Days</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Billing</span>
                                <span className="font-medium">1 Business Day</span>
                            </div>
                            <div className="flex justify-between">
                                <span>Security</span>
                                <span className="font-medium">Priority</span>
                            </div>
                        </div>
                    </div>

                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-7">
                        <h3 className="text-xl font-display font-medium">Helpful Resources</h3>
                        <div className="mt-6 space-y-3">
                            {[
                                { href: "/security", label: "Security" },
                                { href: "/refund", label: "Refund Policy" },
                                { href: "/privacy", label: "Privacy Policy" },
                                { href: "/terms", label: "Terms of Service" },
                                { href: "/about", label: "About Platen PDF" },
                            ].map((item) => (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className="flex items-center justify-between rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-4 transition hover:border-[var(--ink)]"
                                >
                                    <span>{item.label}</span>
                                    <ArrowRight className="h-4 w-4" />
                                </Link>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-7">
                        <div className="flex items-center gap-3">
                            <CircleHelp className="h-6 w-6 text-[var(--muted)]" />
                            <h3 className="text-xl font-display font-medium">System Status</h3>
                        </div>
                        <div className="mt-5 flex items-center gap-3">
                            <span className="h-3 w-3 rounded-[var(--radius-press)] bg-[var(--muted)]" />
                            <span className="font-medium">Service availability varies</span>
                        </div>
                        <p className="mt-4 text-sm leading-7 text-[var(--muted)]">
                            This page is not a live service monitor. If a tool is unavailable, try again later or contact support.
                        </p>
                    </div>
                </aside>
            </div>
        </main>
    );
}
