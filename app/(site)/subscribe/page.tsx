"use client";

import { FILE_RETENTION_COPY } from "@/lib/fileRetentionCopy";

import React, {useEffect, useState} from "react";
import {useRouter} from "next/navigation";
import {useAuth} from "@/context/AuthContext";
import {fetchJson, type ClientError} from "@/lib/api";
import {openPaddleTransactionOverlay} from "@/lib/paddle";
import {AlertTriangle, ArrowUpRight, Check, CheckCircle2, ChevronDown, Cpu, HelpCircle, Layers, Sparkles, Zap} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {fallbackSubscribeContent, SubscribeContent} from "@/lib/contentSubscribe";
import PlanButtons from "@/components/subscription/PlanButtons";
import {notify, notifyBackendError} from "@/lib/notify";
import { useTools } from "@/context/ToolContext";
import { TOTAL_TOOL_COUNT } from "@/lib/toolsData";
import {canStartPurchase} from "@/lib/billingPolicyUi";

const NOTE =
    "flex items-start gap-2.5 rounded-[var(--radius-press)] border border-l-2 border-[var(--outline)] border-l-[var(--warning)] bg-[var(--surface)] p-3 text-[14px] leading-[21px] text-[var(--foreground)]";

type BillingInterval = "monthly" | "yearly";

interface CheckoutResponse {
    checkout_url: string;
}

export default function SubscribePage() {
    const router = useRouter();
    const {
        isGuest,
        isLoggedIn,
        subscription,
        billingPolicy,
        requireAuth,
        refreshSession,
    } = useAuth();
    const { totalCount } = useTools();
    const resolvedToolCount = totalCount || TOTAL_TOOL_COUNT;
    const [isProcessing, setIsProcessing] = useState(false);
    const [activeFaq, setActiveFaq] = useState<number | null>(null);
    const [content, setContent] = useState<SubscribeContent>(fallbackSubscribeContent);

    const currentTier = isLoggedIn
        ? (subscription?.tier ?? "free")
        : "guest";
    const purchasesEnabled = canStartPurchase(billingPolicy);
    const isFreeOperatingMode = billingPolicy?.mode === "free";
    const isBillingPolicyUnknown = !billingPolicy;

    useEffect(() => {
        if (isFreeOperatingMode) router.replace("/tools");
    }, [isFreeOperatingMode, router]);

    useEffect(() => {
        fetchJson("/site-content/subscribe")
            .then((data: any) => {
                if (data && typeof data === "object" && !("error" in data)) {
                    setContent((prev) => ({...prev, ...data}));
                }
            })
            .catch((err) => console.error("Error loading subscription settings:", err));
    }, []);

    const handlePlanUpgrade = async (tierName: "plus" | "pro", interval: BillingInterval) => {
        if (!purchasesEnabled) return;

        requireAuth(async () => {
            setIsProcessing(true);

            try {
                const res = await fetchJson<CheckoutResponse>("/billing/checkout", {
                    method: "POST",
                    body: JSON.stringify({
                        tier: tierName,
                        interval,
                    }),
                });

                if (!res.checkout_url) {
                    throw new Error("Missing checkout URL from server.");
                }

                // Open the Paddle checkout overlay instead of navigating away.
                // Avoids the hosted-page redirect-to-root risk when no return URL
                // is configured on the Paddle transaction.
                await openPaddleTransactionOverlay(res.checkout_url, billingPolicy);
            } catch (error) {
                console.error("Checkout error:", error);

                const backendError = (error as ClientError)?.billing;
                if (backendError?.code === "PURCHASES_DISABLED") {
                    await refreshSession();
                    notifyBackendError(backendError);
                    return;
                }

                if (error instanceof Error) {
                    notify(error.message,"error");
                } else {
                    notify("Unable to start checkout. Please try again.","error");
                }
            } finally {
                setIsProcessing(false);
            }
        });
    };

    const getBullets = (str: string) => (str ? str.split(",") : []);

    const planBullets = (str: string, plan: string) => {
        const bullets = getBullets(str);
        if (!isFreeOperatingMode) return bullets;

        const featuresNotTiedToProcessingQuota = bullets.filter(
            (bullet) => !/processing unit|daily|per 3-hour|per month|allowance|capacity|credit|trial|duplication limit/i.test(bullet),
        );

        return [
            ...featuresNotTiedToProcessingQuota,
            `${plan} membership details remain separate from effective processing access.`,
            "Processing-unit billing limits are not enforced while processing is free.",
            "Technical and safety limits continue to apply.",
        ];
    };

    const normalizeToolCountCopy = (value: string) =>
        value.replace(/\b\d+\+\s+PDF tools\b/gi, `${resolvedToolCount}+ PDF tools`);

    const freeBulletPoints = normalizeToolCountCopy(content.freeBulletPoints);

    const dynamicFaqs = (() => {
        try {
            const parsed = JSON.parse(content.faqsJson);
            return Array.isArray(parsed)
                ? parsed.map((faq) => ({
                    ...faq,
                    a: typeof faq?.a === "string" ? normalizeToolCountCopy(faq.a) : faq?.a,
                }))
                : [];
        } catch {
            const parsed = JSON.parse(fallbackSubscribeContent.faqsJson);
            return Array.isArray(parsed)
                ? parsed.map((faq) => ({
                    ...faq,
                    a: typeof faq?.a === "string" ? normalizeToolCountCopy(faq.a) : faq?.a,
                }))
                : [];
        }
    })();

    const displayedFaqs = isFreeOperatingMode
        ? [
            {q: "Is cloud processing free right now?", a: "Yes. Cloud processing is currently free for everyone while this operating mode is active. Technical and safety limits still apply."},
            {q: "Do I need a Plus or Pro subscription to process documents?", a: "No subscription is needed for supported processing while free mode is active. Subscription records and billing management remain separate from processing access."},
            {q: "What happens to my existing subscription or credits?", a: "Existing subscriptions, purchased credits, and billing history remain associated with the account. Existing paid subscribers can still manage or cancel their subscription."},
        ]
        : dynamicFaqs;


    const plusMonthlyPrice = content.plusMonthlyPrice || "4.99";
    const plusYearlyPrice = content.plusYearlyPrice || "49.99";
    const proMonthlyPrice = content.proMonthlyPrice || "9.99";
    const proYearlyPrice = content.proYearlyPrice || "99.99";

    // Do not flash paid content while the session policy is loading.
    if (billingPolicy?.mode !== "normal") {
        return (
            <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[var(--background)] px-6 text-center text-[var(--foreground)]">
                {isFreeOperatingMode && <Badge variant="stamp">Free</Badge>}
                <h1 className="font-display text-[32px] font-medium leading-10 tracking-[-0.25px]">Pricing</h1>
                <p role="status" className="max-w-md text-[14px] leading-[21px] text-[var(--muted)]">
                    {isFreeOperatingMode
                        ? "Opening the free PDF tools…"
                        : "Pricing is unavailable until your account policy is confirmed."}
                </p>
            </main>
        );
    }

    const checkItem = "mt-0.5 shrink-0 text-[var(--success)]";

    return (
        <main className="min-h-screen bg-[var(--background)] pb-24 text-[var(--foreground)]">
            <section className="mx-auto max-w-7xl px-6 py-4">
                <header className="mx-auto mt-16 flex max-w-3xl flex-col items-center text-center">
                    <Badge variant="neutral" icon={<Sparkles size={12} aria-hidden />} className="mb-6">
                        {content.heroBadge}
                    </Badge>

                    <h1 className="font-display text-[40px] font-medium leading-[46px] tracking-[-0.5px] sm:text-[56px] sm:leading-[62px]">
                        {content.heroTitle} <br />
                        <span>{content.heroTitleGradient}</span>
                    </h1>

                    <p className="mt-6 max-w-xl text-[15px] leading-[22px] text-[var(--muted)]">
                        {isBillingPolicyUnknown
                            ? "Plan information is available, but purchase availability could not be confirmed. New checkout stays disabled until billing policy is known."
                            : content.heroSubtitle}
                    </p>

                    {isBillingPolicyUnknown && (
                        <p role="status" className={`${NOTE} mt-5 text-left`}>
                            <AlertTriangle size={16} aria-hidden className="mt-[3px] shrink-0 text-[var(--warning)]" />
                            Purchase availability is currently unknown. Refresh your account before starting checkout.
                        </p>
                    )}

                    <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                        <Button href="#plans" size="sm">View Plans</Button>
                        <Button href="#features" variant="secondary" size="sm">Compare Features</Button>
                    </div>
                </header>

                <div id="features" className="mx-auto mt-24 max-w-5xl">
                    <div className="mb-12 text-center">
                        <h2 className="font-display text-[28px] font-medium leading-9 tracking-[-0.25px]">
                            {isFreeOperatingMode ? "Document tools for every workflow" : content.premiumSectionTitle}
                        </h2>
                    </div>

                    <div className="grid gap-6 md:grid-cols-3">
                        {[
                            { Icon: Layers, title: content.studioTitle, free: "Processing is currently free for everyone. Existing subscriptions remain active and manageable.", text: content.studioDescription, freeBullets: ["Account and subscription records stay separate from processing access.", "Technical and safety limits still apply."], bullets: content.studioBulletPoints },
                            { Icon: Cpu, title: content.canvasTitle, free: "Document complexity and technical resource safeguards continue to apply.", text: content.canvasDescription, freeBullets: ["Page and file validation remains in place.", "Resource and safety controls remain active."], bullets: content.canvasBulletPoints },
                            { Icon: Zap, title: content.speedTitle, free: "Supported cloud processing is available under the current free operating policy.", text: content.speedDescription, freeBullets: ["Processing-unit billing limits are not enforced during free mode.", "Technical limits are not removed."], bullets: content.speedBulletPoints },
                        ].map(({ Icon, title, free, text, freeBullets, bullets }) => (
                            <Card key={title}>
                                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--container)] text-[var(--foreground)]">
                                    <Icon size={20} aria-hidden />
                                </div>
                                <h3 className="font-display text-[20px] font-medium leading-7">{title}</h3>
                                <p className="mt-2 text-[13px] leading-[19px] text-[var(--muted)]">{isFreeOperatingMode ? free : text}</p>
                                <ul className="mt-4 space-y-2 border-t border-[var(--outline)] pt-4 text-[13px] leading-[19px] text-[var(--foreground)]">
                                    {(isFreeOperatingMode ? freeBullets : getBullets(bullets)).map((pt, i) => (
                                        <li key={i} className="flex items-start gap-2">
                                            <Check size={14} aria-hidden className={checkItem} />
                                            {pt}
                                        </li>
                                    ))}
                                </ul>
                            </Card>
                        ))}
                    </div>
                </div>

                <div id="plans" className="mx-auto mt-24 grid max-w-6xl items-stretch gap-6 md:grid-cols-3">
                    <Card className="flex flex-col justify-between p-8">
                        <div>
                            <h3 className="font-display text-[24px] font-medium capitalize leading-8">{content.freeTitle}</h3>
                            <div className="my-4 flex items-baseline gap-1">
                                <span className="font-mono text-[40px] font-medium leading-[48px] tabular-nums">${content.freePrice}</span>
                            </div>
                            <p className="mb-6 text-[13px] leading-[19px] text-[var(--muted)]">{content.freeSubtitle}</p>
                            <hr className="my-4 border-[var(--outline)]" />
                            <ul className="mb-8 space-y-3">
                                {planBullets(freeBulletPoints, "Free").map((pt, i) => (
                                    <li
                                        key={i}
                                        className={`flex items-start gap-2 text-[13px] leading-[19px] ${i === getBullets(freeBulletPoints).length - 1 ? "mt-4 font-semibold text-[var(--foreground)]" : "text-[var(--muted)]"}`}
                                    >
                                        {i < getBullets(freeBulletPoints).length - 1 && <CheckCircle2 size={14} aria-hidden className={checkItem} />}
                                        {pt}
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <Button disabled className="w-full">
                            {currentTier === "free" && !isGuest ? "Current Plan" : "Free Plan Included"}
                        </Button>
                    </Card>

                    <Card className={`flex flex-col justify-between p-8 ${currentTier === "plus" ? "border-[var(--ink)]" : ""}`}>
                        <div>
                            <h3 className="font-display text-[24px] font-medium capitalize leading-8">{content.plusTitle}</h3>
                            <div className="my-4 flex items-baseline gap-1">
                                <span className="font-mono text-[40px] font-medium leading-[48px] tabular-nums">${plusMonthlyPrice}</span>
                                <span className="font-mono text-[12px] text-[var(--muted)]">/month</span>
                            </div>
                            <p className="mb-6 text-[13px] leading-[19px] text-[var(--muted)]">{content.plusSubtitle}</p>
                            <hr className="my-4 border-[var(--outline)]" />
                            <ul className="mb-8 space-y-3">
                                {planBullets(content.plusBulletPoints, "Plus").map((pt, i) => (
                                    <li key={i} className="flex items-start gap-2 text-[13px] leading-[19px] text-[var(--muted)]">
                                        <CheckCircle2 size={14} aria-hidden className={checkItem} /> {pt}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <PlanButtons
                            tier="plus"
                            monthlyPrice={plusMonthlyPrice}
                            yearlyPrice={plusYearlyPrice}
                            currentTier={currentTier}
                            billingPolicy={billingPolicy}
                            isProcessing={isProcessing}
                            trialText={content.trialText}
                            onUpgrade={handlePlanUpgrade}
                        />
                    </Card>

                    <Card className="relative flex flex-col justify-between border-2 border-[var(--ink)] p-8">
                        <div className="absolute -top-3 left-6">
                            <Badge variant="accent">{purchasesEnabled ? "RECOMMENDED" : "PLAN DETAILS"}</Badge>
                        </div>

                        <div>
                            <div className="flex items-start justify-between gap-3">
                                <h3 className="font-display text-[24px] font-medium capitalize leading-8">{content.proTitle}</h3>
                                <Badge variant="neutral">{purchasesEnabled ? "MOST POWERFUL" : "PLAN DETAILS"}</Badge>
                            </div>
                            <div className="my-4 flex items-baseline gap-1">
                                <span className="font-mono text-[40px] font-medium leading-[48px] tabular-nums">${proMonthlyPrice}</span>
                                <span className="font-mono text-[12px] text-[var(--muted)]">/month</span>
                            </div>
                            <p className="mb-6 text-[13px] leading-[19px] text-[var(--muted)]">{content.proSubtitle}</p>
                            <hr className="my-4 border-[var(--outline)]" />
                            <ul className="mb-8 space-y-3">
                                {planBullets(content.proBulletPoints, "Pro").map((pt, i) => (
                                    <li key={i} className="flex items-start gap-2 text-[13px] leading-[19px] text-[var(--muted)]">
                                        <CheckCircle2 size={14} aria-hidden className={checkItem} /> {pt}
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <PlanButtons
                            tier="pro"
                            monthlyPrice={proMonthlyPrice}
                            yearlyPrice={proYearlyPrice}
                            currentTier={currentTier}
                            billingPolicy={billingPolicy}
                            isProcessing={isProcessing}
                            trialText={content.trialText}
                            onUpgrade={handlePlanUpgrade}
                        />
                    </Card>
                </div>

                {purchasesEnabled && (
                    <div className="mx-auto mt-8 max-w-xl text-center text-[13px] leading-[19px] text-[var(--muted)]">
                        <p>
                            Subscriptions auto-renew automatically at the end of each billing cycle (monthly or yearly) until canceled.
                            You may cancel anytime from your account dashboard or by contacting support before your renewal date.
                        </p>
                    </div>
                )}

                <div className="mx-auto mt-28 max-w-4xl border-t border-[var(--outline)] pt-20 text-center">
                    <h3 className="mb-2 font-display text-[24px] font-medium leading-8">{content.securityTitle}</h3>
                    <p className="mx-auto max-w-lg text-[13px] leading-[19px] text-[var(--muted)]">{content.securitySubtitle}</p>
                    <div className="mt-10 grid gap-4 text-center sm:grid-cols-4">
                        {getBullets(content.securityTags).map((tag, i) => (
                            <div
                                key={i}
                                className="flex items-center justify-center gap-2 rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)] p-4 font-mono text-[12px] font-medium uppercase leading-[16px] tracking-[0.5px] text-[var(--foreground)]"
                            >
                                <Check size={14} aria-hidden className="shrink-0 text-[var(--success)]" />
                                {tag.toLowerCase() === "no permanent storage" ? "Workflow-specific retention" : tag.toLowerCase() === "automatic cleanup" ? "Separate physical cleanup" : tag}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mx-auto mt-28 max-w-3xl border-t border-[var(--outline)] pt-20">
                    <h3 className="mb-10 flex items-center justify-center gap-2 text-center font-display text-[28px] font-medium leading-9 tracking-[-0.25px]">
                        <HelpCircle size={20} aria-hidden className="text-[var(--foreground)]" /> General FAQ
                    </h3>

                    <div className="divide-y divide-[var(--outline)] rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--surface)]">
                        {displayedFaqs.map((faq: any, index: number) => {
                            const isOpen = activeFaq === index;
                            return (
                                <div key={index}>
                                    <button
                                        onClick={() => setActiveFaq(isOpen ? null : index)}
                                        className="flex w-full items-center justify-between gap-4 p-5 text-left text-[15px] font-semibold leading-[22px] text-[var(--foreground)] transition-colors hover:bg-[var(--container)]"
                                    >
                                        <span>{faq.q}</span>
                                        <ChevronDown
                                            size={16}
                                            aria-hidden
                                            className={`shrink-0 text-[var(--muted)] transition-transform ${isOpen ? "rotate-180" : ""}`}
                                        />
                                    </button>
                                    <div
                                        className={`overflow-hidden transition-all duration-200 ${
                                            isOpen ? "max-h-40 border-t border-[var(--outline)] bg-[var(--background)] p-5" : "max-h-0"
                                        }`}
                                    >
                                        <p className="text-[14px] leading-[21px] text-[var(--muted)]">{faq.q === "Are my files stored?" ? FILE_RETENTION_COPY.summary : faq.a}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <Card className="mx-auto mt-28 max-w-4xl p-8 text-center">
                    {isGuest && (
                        <>
                            <h3 className="font-display text-[24px] font-medium leading-8">{content.ctaGuestTitle}</h3>
                            <Button href="/register" className="mt-6" iconRight={<ArrowUpRight size={14} aria-hidden />}>
                                Create Free Account
                            </Button>
                        </>
                    )}

                    {!isGuest && currentTier === "free" && purchasesEnabled && (
                        <>
                            <h3 className="font-display text-[24px] font-medium leading-8">{content.ctaFreeTitle}</h3>
                            <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">{content.ctaFreeSubtitle}</p>
                            <Button href="#plans" className="mt-6">Upgrade to Plus or Pro</Button>
                        </>
                    )}

                    {!isGuest && currentTier === "free" && !purchasesEnabled && (
                        <>
                            <h3 className="font-display text-[24px] font-medium leading-8">Purchase availability is being checked.</h3>
                            <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">Refresh your account before starting a new purchase.</p>
                            {isLoggedIn && <Button href="/dashboard/settings#billing" variant="secondary" className="mt-6">Account billing settings</Button>}
                        </>
                    )}

                    {!isGuest && currentTier === "plus" && purchasesEnabled && (
                        <>
                            <h3 className="font-display text-[24px] font-medium leading-8">{content.ctaPlusTitle}</h3>
                            <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">{content.ctaPlusSubtitle}</p>
                            <Button onClick={() => handlePlanUpgrade("pro", "monthly")} className="mt-6">Upgrade to Pro Capacity</Button>
                        </>
                    )}

                    {!isGuest && currentTier === "plus" && !purchasesEnabled && (
                        <>
                            <h3 className="font-display text-[24px] font-medium leading-8">Purchase availability is being checked.</h3>
                            <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">Refresh your account before starting a new purchase.</p>
                            <Button href="/dashboard/settings#billing" variant="secondary" className="mt-6">Manage billing</Button>
                        </>
                    )}

                    {!isGuest && currentTier === "pro" && (
                        <>
                            <h3 className="font-display text-[24px] font-medium leading-8">{content.ctaProTitle}</h3>
                            <p className="mt-1 text-[13px] leading-[19px] text-[var(--muted)]">{content.ctaProSubtitle}</p>
                            <Button href="/dashboard" className="mt-6" iconRight={<ArrowUpRight size={14} aria-hidden />}>
                                Open Dashboard
                            </Button>
                        </>
                    )}
                </Card>
            </section>
        </main>
    );
}
