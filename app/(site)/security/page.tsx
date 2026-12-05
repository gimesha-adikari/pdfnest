import { FILE_RETENTION_COPY } from "@/lib/fileRetentionCopy";
import Link from "next/link";
import {
    ShieldCheck,
    Lock,
    FileLock2,
    TriangleAlert,
    Bug,
    Calendar,
    CheckCircle2,
    Clock3,
    Shield,
} from "lucide-react";
import {EmailButton} from "@/components/ui/EmailButton";
import {EMAILS} from "@/lib/constants";

export const metadata = {
    title: "Security | Platen PDF",
    description: "Security information for Platen PDF.",
};

export default function SecurityPage() {
    return (
        <main className="mx-auto max-w-6xl px-6 py-16">
            {/* Hero */}

            <div className="mb-14">
                <div className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] px-4 py-1.5 text-sm font-semibold text-[var(--foreground)]">
                    <ShieldCheck className="h-4 w-4" />
                    Security Center
                </div>

                <h1 className="mt-6 text-5xl font-display font-medium tracking-tight text-[var(--foreground)]">
                    Security is built into every document.
                </h1>

                <p className="mt-5 max-w-3xl text-lg leading-8 text-[var(--muted)]">
                    We design Platen PDF with security in mind—from encrypted
                    connections and secure authentication to workflow-specific file
                    retention and cleanup.
                </p>

                <div className="mt-8 flex flex-wrap gap-4">
                    <div className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] px-4 py-2 text-sm">
                        <Calendar className="h-4 w-4 text-[var(--foreground)]" />
                        Effective July 31, 2026
                    </div>
                </div>
            </div>

            {/* Security at a Glance */}

            <section className="mb-10">
                <h2 className="mb-6 text-2xl font-display font-medium">
                    Security at a Glance
                </h2>

                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
                    {[
                        {
                            icon: Lock,
                            color: "text-[var(--foreground)]",
                            title: "HTTPS Encryption",
                            text: "All communication is encrypted in transit.",
                        },
                        {
                            icon: Clock3,
                            color: "text-[var(--success)]",
                            title: "File Retention and Cleanup",
                            text: FILE_RETENTION_COPY.summary,
                        },
                        {
                            icon: Shield,
                            color: "text-[var(--warning)]",
                            title: "Secure Authentication",
                            text: "Protected login and account security controls.",
                        },
                        {
                            icon: ShieldCheck,
                            color: "text-[var(--info)]",
                            title: "Continuous Protection",
                            text: "Monitoring and infrastructure safeguards.",
                        },
                    ].map((item) => (
                        <div
                            key={item.title}
                            className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-6 transition-colors "
                        >
                            <item.icon className={`h-8 w-8 ${item.color}`} />

                            <h3 className="mt-5 text-lg font-display font-medium">
                                {item.title}
                            </h3>

                            <p className="mt-3 text-[15px] leading-[24px] text-[var(--muted)]">
                                {item.text}
                            </p>
                        </div>
                    ))}
                </div>
            </section>

            {/* Intro */}

            <div className="mb-10 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-8">
                <p className="leading-8 text-[var(--muted)]">
                    Protecting your files and account is one of our highest
                    priorities. We continuously improve our security controls
                    and infrastructure to help keep your data safe while
                    delivering a fast document processing experience.
                </p>
            </div>

            <div className="space-y-8">

                {/* Measures */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-8 flex items-center gap-3">
                        <Lock className="h-6 w-6 text-[var(--foreground)]" />
                        <h2 className="text-2xl font-display font-medium">
                            Security Measures
                        </h2>
                    </div>

                    <div className="grid gap-5 md:grid-cols-2">
                        {[
                            "HTTPS encryption for all communications",
                            "Secure authentication and account protection",
                            "Role-based access controls",
                            "Infrastructure monitoring and logging",
                            "Protection against abuse and malicious activity",
                            "Temporary file storage only when necessary",
                            "Workflow-specific retention and cleanup",
                            "Continuous security improvements",
                        ].map((item) => (
                            <div
                                key={item}
                                className="flex items-start gap-3 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-5"
                            >
                                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[var(--success)]" />

                                <span className="text-[15px] leading-[24px] text-[var(--muted)]">
                                    {item}
                                </span>
                            </div>
                        ))}
                    </div>
                </section>

                {/* File Handling */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-8 flex items-center gap-3">
                        <FileLock2 className="h-6 w-6 text-[var(--info)]" />
                        <h2 className="text-2xl font-display font-medium">
                            File Handling
                        </h2>
                    </div>

                    <p className="leading-8 text-[var(--muted)]">
                        {FILE_RETENTION_COPY.processing}
                    </p>
                    <p className="mt-4 leading-8 text-[var(--muted)]">
                        {FILE_RETENTION_COPY.exports}
                    </p>
                    <p className="mt-4 leading-8 text-[var(--muted)]">
                        {FILE_RETENTION_COPY.cleanup}
                    </p>

                    <div className="mt-8 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-6">
                        <div className="flex items-start gap-3">
                            <ShieldCheck className="mt-1 h-6 w-6 text-[var(--success)]" />

                            <div>
                                <h3 className=" font-display font-medium">
                                    Privacy by Design
                                </h3>

                                <p className="mt-2 leading-7 text-[var(--muted)]">
                                    Processing files, active session assets and downloadable exports have different lifecycles.
                                    See our Privacy Policy for file handling and your separate account-data rights.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Security Disclaimer */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-8">
                    <div className="mb-8 flex items-center gap-3">
                        <TriangleAlert className="h-6 w-6 text-[var(--warning)]" />
                        <h2 className="text-2xl font-display font-medium">
                            Security Disclaimer
                        </h2>
                    </div>

                    <p className="leading-8 text-[var(--muted)]">
                        While we follow industry best practices and continually
                        improve our security controls, no internet service or
                        software platform can guarantee absolute protection
                        against every possible attack, hardware failure, or
                        security incident.
                    </p>
                </section>

                {/* Report */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-8">
                    <div className="mb-8 flex items-center gap-3">
                        <Bug className="h-6 w-6 text-[var(--error)]" />
                        <h2 className="text-2xl font-display font-medium">
                            Report a Security Issue
                        </h2>
                    </div>

                    <p className="leading-8 text-[var(--muted)]">
                        If you discover a security vulnerability, suspect
                        unauthorized access, or notice suspicious behavior,
                        please let us know immediately. Responsible disclosure
                        helps us protect everyone using Platen PDF.
                    </p>

                    <EmailButton
                        email={EMAILS.contact}
                        className="inline-flex rounded-[var(--radius-press)] border px-5 py-3"
                    >
                        Report a Security Issue
                    </EmailButton>
                </section>

                {/* Updates */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <h2 className="mb-6 text-2xl font-display font-medium">
                        Changes to This Page
                    </h2>

                    <p className="leading-8 text-[var(--muted)]">
                        As our infrastructure, security practices, and services
                        evolve, we may update this page to reflect new
                        protections, operational improvements, or legal
                        requirements. The latest version will always be
                        published here.
                    </p>
                </section>

            </div>
        </main>
    );
}