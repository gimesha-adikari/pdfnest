import Link from "next/link";
import {
    Cookie,
    ShieldCheck,
    Settings2,
    BarChart3,
    Calendar,
    ChevronRight,
} from "lucide-react";

export const metadata = {
    title: "Cookie Policy | Platen PDF",
    description: "Cookie Policy for Platen PDF.",
};

export default function CookiePolicyPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            {/* Hero */}

            <div className="mb-14">
                <div className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] px-4 py-1.5 text-sm font-semibold text-[var(--foreground)]">
                    <Cookie className="h-4 w-4" />
                    Cookie Policy
                </div>

                <h1 className="mt-6 text-5xl font-display font-medium tracking-tight text-[var(--foreground)]">
                    How Platen PDF uses cookies.
                </h1>

                <p className="mt-5 max-w-3xl text-lg leading-8 text-[var(--muted)]">
                    This Cookie Policy explains what cookies are, why we use
                    them, and how they help provide a secure and reliable
                    experience while using Platen PDF.
                </p>

                <div className="mt-8">
                    <div className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] px-4 py-2 text-sm">
                        <Calendar className="h-4 w-4 text-[var(--foreground)]" />
                        Effective July 31, 2026
                    </div>
                </div>
            </div>

            {/* Intro */}

            <div className="mb-10 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-8">
                <p className="leading-8 text-[var(--muted)]">
                    We believe in transparency. Platen PDF currently uses only
                    cookies and similar technologies that are necessary for the
                    Service to operate securely and reliably. We do not use
                    advertising cookies, and we currently do not use analytics
                    cookies.
                </p>
            </div>

            <div className="space-y-8">

                {/* What are cookies */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <Cookie className="h-6 w-6 text-[var(--warning)]" />
                        <h2 className="text-2xl font-display font-medium">
                            What Are Cookies?
                        </h2>
                    </div>

                    <p className="leading-8 text-[var(--muted)]">
                        Cookies are small text files stored on your device by
                        your web browser. They help websites remember
                        information between visits, maintain secure sessions,
                        and provide essential functionality.
                    </p>
                </section>

                {/* Types */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <ShieldCheck className="h-6 w-6 text-[var(--foreground)]" />
                        <h2 className="text-2xl font-display font-medium">
                            Cookies We Use
                        </h2>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        {[
                            {
                                title: "Authentication Cookies",
                                description:
                                    "Keep you signed in securely after logging in.",
                            },
                            {
                                title: "Session Cookies",
                                description:
                                    "Maintain your session while using Platen PDF.",
                            },
                            {
                                title: "Security Cookies",
                                description:
                                    "Help prevent fraud, abuse, and unauthorized access.",
                            },
                            {
                                title: "Preference Cookies",
                                description:
                                    "Remember basic settings such as preferences.",
                            },
                            {
                                title: "Infrastructure Cookies",
                                description:
                                    "Support load balancing and reliable service delivery.",
                            },
                        ].map((cookie) => (
                            <div
                                key={cookie.title}
                                className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-5"
                            >
                                <h3 className=" font-display font-medium">
                                    {cookie.title}
                                </h3>

                                <p className="mt-2 text-[15px] leading-[24px] text-[var(--muted)]">
                                    {cookie.description}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Why */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <Settings2 className="h-6 w-6 text-[var(--success)]" />
                        <h2 className="text-2xl font-display font-medium">
                            Why We Use Cookies
                        </h2>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        {[
                            "Keep you signed in",
                            "Protect user accounts",
                            "Secure active sessions",
                            "Prevent abuse and fraud",
                            "Remember basic preferences",
                            "Maintain core website functionality",
                        ].map((item) => (
                            <div
                                key={item}
                                className="flex items-start gap-3 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-4"
                            >
                                <ChevronRight className="mt-0.5 h-5 w-5 shrink-0 text-[var(--success)]" />

                                <span className="text-[15px] leading-[24px] text-[var(--muted)]">
                                    {item}
                                </span>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Analytics */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <BarChart3 className="h-6 w-6 text-[var(--foreground)]" />
                        <h2 className="text-2xl font-display font-medium">
                            Analytics & Marketing Cookies
                        </h2>
                    </div>

                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-6">
                        <h3 className="text-[var(--foreground)] font-display font-medium">
                            Currently Not Used
                        </h3>

                        <p className="mt-3 leading-8 text-[var(--muted)]">
                            Platen PDF does not currently use analytics,
                            advertising, tracking, or marketing cookies. If
                            this changes in the future, this policy will be
                            updated before those technologies are introduced.
                        </p>
                    </div>
                </section>

                {/* Browser */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <Settings2 className="h-6 w-6 text-[var(--warning)]" />
                        <h2 className="text-2xl font-display font-medium">
                            Managing Cookies
                        </h2>
                    </div>

                    <p className="leading-8 text-[var(--muted)]">
                        Most browsers allow you to control or delete cookies
                        through their settings. Please note that disabling
                        essential cookies may prevent login, reduce security,
                        or cause certain features of Platen PDF to stop
                        functioning correctly.
                    </p>
                </section>

                {/* Changes */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <h2 className="mb-5 text-2xl font-display font-medium">
                        Changes to this Cookie Policy
                    </h2>

                    <p className="leading-8 text-[var(--muted)]">
                        We may update this Cookie Policy from time to time as
                        our Service evolves or legal requirements change. The
                        latest version will always be available on this page.
                    </p>
                </section>

                {/* Contact */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-8">
                    <h2 className="text-2xl font-display font-medium">
                        Questions?
                    </h2>

                    <p className="mt-4 leading-8 text-[var(--muted)]">
                        If you have questions about how Platen PDF uses cookies,
                        feel free to contact us.
                    </p>

                    <Link
                        href="mailto:support@platenpdf.com"
                        className="mt-6 inline-flex rounded-[var(--radius-press)] bg-[var(--primary)] px-5 py-3 font-semibold text-[var(--on-primary)] transition "
                    >
                        support@platenpdf.com
                    </Link>
                </section>

            </div>
        </main>
    );
}
