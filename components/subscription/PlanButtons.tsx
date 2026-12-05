import React from "react";
import {AlertCircle} from "lucide-react";
import type {BillingPolicy} from "@/context/authSessionState";
import {canStartPurchase} from "@/lib/billingPolicyUi";

type BillingInterval = "monthly" | "yearly";

interface PlanButtonsProps {
    tier: "plus" | "pro";
    monthlyPrice: string;
    yearlyPrice: string;
    currentTier: string;
    isProcessing: boolean;
    billingPolicy: BillingPolicy | null;
    onUpgrade: (tier: "plus" | "pro", interval: BillingInterval) => void;
    trialText: string;
}

// Interval choice: native button, 1px strong outline, ink border on hover, disabled = container fill + muted text.
const INTERVAL_BUTTON =
    "rounded-[var(--radius-press)] border border-[var(--outline-strong)] bg-[var(--surface)] px-4 py-3 text-left text-[13px] leading-[19px] " +
    "text-[var(--foreground)] transition-colors duration-[var(--duration-stamp)] hover:border-[var(--ink)] hover:bg-[var(--container)] " +
    "disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)] disabled:text-[var(--muted)] disabled:hover:border-[var(--outline)]";

export default function PlanButtons({
                         tier,
                         monthlyPrice,
                         yearlyPrice,
                         currentTier,
                         isProcessing,
                         billingPolicy,
                         onUpgrade,
                         trialText,
                     }: PlanButtonsProps) {
    const purchasesEnabled = canStartPurchase(billingPolicy);

    const handleUpgrade = (interval: BillingInterval) => {
        if (!purchasesEnabled) return;
        onUpgrade(tier, interval);
    };

    return (
        <div className="space-y-2">
            {!purchasesEnabled && (
                <p role="status" className="flex items-start justify-center gap-2 text-center text-[13px] leading-[19px] text-[var(--muted)]">
                    <AlertCircle size={14} aria-hidden className="mt-0.5 shrink-0" />
                    {billingPolicy?.mode === "free"
                        ? "New purchases are temporarily unavailable while processing is free."
                        : "Purchase availability is being checked. Refresh before starting checkout."}
                </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
                <button
                    onClick={() => handleUpgrade("monthly")}
                    disabled={!purchasesEnabled || isProcessing || currentTier === tier}
                    className={INTERVAL_BUTTON}
                >
                    <div className="font-semibold">Monthly</div>
                    <div className="font-mono tabular-nums">${monthlyPrice} / month</div>
                    {purchasesEnabled && <div className="text-[12px] text-[var(--muted)]">{trialText}</div>}
                </button>

                <button
                    onClick={() => handleUpgrade("yearly")}
                    disabled={!purchasesEnabled || isProcessing || currentTier === tier}
                    className={INTERVAL_BUTTON}
                >
                    <div className="font-semibold">Yearly</div>
                    <div className="font-mono tabular-nums">${yearlyPrice} / year</div>
                    {purchasesEnabled && <div className="text-[12px] text-[var(--muted)]">{trialText}</div>}
                </button>
            </div>
            {purchasesEnabled && (
                <p className="text-center text-[12px] leading-[17px] text-[var(--muted)]">
                    7-day free trial. Then ${monthlyPrice}/month unless canceled before the trial ends.
                </p>
            )}
        </div>
    );
}
