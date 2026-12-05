import Link from "next/link";
import {
    Receipt,
    BadgeDollarSign,
    RotateCcw,
    CreditCard,
    Clock3,
    ShieldAlert,
    Calendar,
    CheckCircle2,
} from "lucide-react";
import {EmailButton} from "@/components/ui/EmailButton";
import {EMAILS} from "@/lib/constants";

export const metadata = {
    title: "Refund Policy | Platen PDF",
    description: "Refund Policy for Platen PDF.",
};

export default function RefundPolicyPage() {
    return (
        <main className="mx-auto max-w-5xl px-6 py-16">
            {/* Hero */}

            <div className="mb-14">
                <div className="inline-flex items-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] px-4 py-1.5 text-sm font-semibold text-[var(--foreground)]">
                    <Receipt className="h-4 w-4" />
                    Refund Policy
                </div>

                <h1 className="mt-6 text-5xl font-display font-medium tracking-tight text-[var(--foreground)]">
                    Subscription refunds and billing.
                </h1>

                <p className="mt-5 max-w-3xl text-lg leading-8 text-[var(--muted)]">
                    This Refund Policy explains when refunds may be available,
                    how subscription cancellations work, and how to request
                    assistance with billing issues.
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
                    We aim to provide fair and transparent billing. If you
                    experience a payment issue, we&#39;ll work with you to resolve
                    it as quickly as possible.
                </p>
            </div>

            <div className="space-y-8">

                {/* General Rule */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <BadgeDollarSign className="h-6 w-6 text-[var(--success)]" />
                        <h2 className="text-2xl font-display font-medium">
                            General Refund Policy
                        </h2>
                    </div>

                    <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-6">
                        <p className="leading-8 text-[var(--muted)]">
                            Unless required by applicable law, subscription
                            payments are generally non-refundable once a billing
                            period has started.
                        </p>
                    </div>
                </section>

                {/* Eligible */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <CheckCircle2 className="h-6 w-6 text-[var(--foreground)]" />
                        <h2 className="text-2xl font-display font-medium">
                            When Refunds May Be Approved
                        </h2>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                        {[
                            "Duplicate charges",
                            "Accidental overbilling",
                            "Billing or payment processing errors",
                            "Verified technical issues that prevent service use",
                            "Refunds required by applicable law",
                        ].map((item) => (
                            <div
                                key={item}
                                className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-5"
                            >
                                <div className="flex items-start gap-3">
                                    <CheckCircle2 className="mt-0.5 h-5 w-5 text-[var(--success)]" />
                                    <span className="text-[15px] leading-[24px] text-[var(--muted)]">
                                        {item}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Cancellation */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <RotateCcw className="h-6 w-6 text-[var(--warning)]" />
                        <h2 className="text-2xl font-display font-medium">
                            Subscription Cancellations
                        </h2>
                    </div>

                    <p className="leading-8 text-[var(--muted)]">
                        You may cancel your subscription at any time. Your
                        subscription will remain active until the end of the
                        current billing period, and future renewals will stop.
                        Cancelling a subscription does not automatically qualify
                        you for a refund.
                    </p>
                </section>

                {/* Request */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <CreditCard className="h-6 w-6 text-[var(--info)]" />
                        <h2 className="text-2xl font-display font-medium">
                            Requesting a Refund
                        </h2>
                    </div>

                    <p className="mb-6 leading-8 text-[var(--muted)]">
                        To help us process your request quickly, please include:
                    </p>

                    <div className="grid gap-4 sm:grid-cols-2">
                        {[
                            "Account email address",
                            "Payment date",
                            "Payment reference or transaction ID",
                            "Brief explanation of the issue",
                        ].map((item) => (
                            <div
                                key={item}
                                className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] px-5 py-4 text-sm font-medium"
                            >
                                {item}
                            </div>
                        ))}
                    </div>

                    <EmailButton
                        email={EMAILS.support}
                        className="mt-8 inline-flex rounded-[var(--radius-press)] bg-[var(--primary)] px-5 py-3 font-semibold text-[var(--on-primary)] transition "
                    >
                        Contact Support
                    </EmailButton>
                </section>

                {/* Processing */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <Clock3 className="h-6 w-6 text-[var(--foreground)]" />
                        <h2 className="text-2xl font-display font-medium">
                            Refund Processing & Merchant of Record
                        </h2>
                    </div>

                    <p className="leading-8 text-[var(--muted)]">
                        All payments and order transactions are handled securely by Paddle.com as our Merchant of Record.
                        If a refund is approved, it will be processed through Paddle to your original payment method.
                        For order, billing, or transaction inquiries, you may also contact Paddle Buyer Support directly at{" "}
                        <a
                            href="https://paddle.net"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[var(--foreground)] hover:underline"
                        >
                            https://paddle.net
                        </a>.
                    </p>
                </section>

                {/* Chargebacks */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <ShieldAlert className="h-6 w-6 text-[var(--error)]" />
                        <h2 className="text-2xl font-display font-medium">
                            Chargebacks
                        </h2>
                    </div>

                    <p className="leading-8 text-[var(--muted)]">
                        Before filing a chargeback with your payment provider,
                        please contact us. Most billing issues can be resolved
                        much faster through our support team.
                    </p>
                </section>

                {/* Changes */}

                <section className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-8">
                    <h2 className="mb-5 text-2xl font-display font-medium">
                        Changes to This Policy
                    </h2>

                    <p className="leading-8 text-[var(--muted)]">
                        We may update this Refund Policy from time to time to
                        reflect changes in our services, billing practices, or
                        legal requirements. The latest version will always be
                        available on this page.
                    </p>
                </section>

            </div>
        </main>
    );
}