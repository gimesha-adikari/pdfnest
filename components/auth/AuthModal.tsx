"use client";
import { DIALOG_BACKDROP, DIALOG_SURFACE } from "@/components/ui/surfaces";
import { buttonClassName } from "@/components/ui/Button";
import { controlClass } from "@/components/ui/Field";

import React, { useEffect, useState } from "react";
import { X, Mail, Lock, Loader2, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { fetchJson } from "@/lib/api";
import GoogleLoginButton from "./GoogleLoginButton";
import PolicyConsentDialog from "./PolicyConsentDialog";
import PasswordField from "@/components/ui/PasswordField";
import { useModalFocus } from "@/hooks/useModalFocus";

type PendingAction = "register" | "google" | null;

export default function AuthModal() {
    const {
        isAuthModalOpen,
        authModalView,
        closeAuthModal,
        handleAuthModalSuccess,
        refreshSession,
        billingPolicy,
    } = useAuth();

    const [isLoginView, setIsLoginView] = useState(authModalView === "login");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [policyAccepted, setPolicyAccepted] = useState(false);
    const [error, setError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [policyDialogOpen, setPolicyDialogOpen] = useState(false);
    const [pendingAction, setPendingAction] = useState<PendingAction>(null);
    const dialogRef = useModalFocus(isAuthModalOpen, closeAuthModal, policyDialogOpen);

    useEffect(() => {
        if (isAuthModalOpen) {
            setIsLoginView(authModalView === "login");
        } else {
            setIsLoginView(authModalView === "login");
            setEmail("");
            setPassword("");
            setPolicyAccepted(false);
            setError("");
            setSuccessMessage("");
            setIsSubmitting(false);
            setPolicyDialogOpen(false);
            setPendingAction(null);
        }
    }, [authModalView, isAuthModalOpen]);

    if (!isAuthModalOpen) return null;

    const toggleView = () => {
        setIsLoginView(!isLoginView);
        setError("");
        setSuccessMessage("");
        setPolicyDialogOpen(false);
        setPendingAction(null);
    };

    const submitRegistration = async () => {
        setError("");
        setSuccessMessage("");
        setIsSubmitting(true);

        try {
            await fetchJson("/auth/register", {
                method: "POST",
                body: JSON.stringify({
                    email,
                    password,
                    policy_accepted: true,
                }),
            });

            setSuccessMessage(
                `We've sent a verification email to ${email}. Please verify your email before signing in.`
            );

            setPassword("");

            setTimeout(() => {
                setIsLoginView(true);
            }, 1500);
        } catch (err: any) {
            const msg = err.message || "";

            if (msg.toLowerCase().includes("verify")) {
                setError(
                    "Please verify your email first. Check your inbox or request another verification email."
                );
            } else if (msg.toLowerCase().includes("policy")) {
                setError("Please agree to the Privacy Policy and Terms of Service before continuing.");
            } else {
                setError(msg || "Failed to sign up.");
            }
        } finally {
            setIsSubmitting(false);
            setPendingAction(null);
        }
    };

    const submitLogin = async () => {
        setError("");
        setSuccessMessage("");
        setIsSubmitting(true);

        try {
            await fetchJson("/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
            });

            await refreshSession();
            handleAuthModalSuccess();
        } catch (err: any) {
            const msg = err.message || "";

            if (msg.toLowerCase().includes("verify")) {
                setError(
                    "Please verify your email first. Check your inbox or request another verification email."
                );
            } else {
                setError(msg || "Failed to log in.");
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!isLoginView && !policyAccepted) {
            setPendingAction("register");
            setPolicyDialogOpen(true);
            return;
        }

        if (isLoginView) {
            await submitLogin();
            return;
        }

        await submitRegistration();
    };

    const handleConsentAccepted = () => {
        setPolicyAccepted(true);
        setPolicyDialogOpen(false);

        if (pendingAction === "register") {
            void submitRegistration();
        }
    };

    const openConsentForGoogle = () => {
        setPendingAction("google");
        setPolicyDialogOpen(true);
    };

    return (
        <>
            <div className={`${DIALOG_BACKDROP} z-[100] flex items-center justify-center p-4`}>
                <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={isLoginView ? "Sign in" : "Create account"} tabIndex={-1} className={`${DIALOG_SURFACE} relative w-full max-w-md p-8`}>
                    <button
                        aria-label="Close account dialog"
                        onClick={closeAuthModal}
                        className="absolute top-4 right-4 p-2 rounded-[var(--radius-press)] hover:bg-[var(--container)] transition-colors text-[var(--muted)] hover:text-[var(--foreground)]"
                    >
                        <X size={20} />
                    </button>

                    <div className="mb-6 text-center">
                        <h2 className="text-2xl font-display font-medium tracking-tight text-[var(--foreground)]">
                            {isLoginView ? "Welcome back" : "Create your free account"}
                        </h2>
                        <p className="text-sm text-[var(--muted)] mt-1">
                            {isLoginView
                                ? "Sign in to continue."
                                : billingPolicy?.mode === "free"
                                    ? "Create an account to save your workflows and manage your documents. Processing is currently free."
                                    : "Create a free account to keep going and get higher usage."}
                        </p>
                    </div>

                    {successMessage && (
                        <div role="status" className="mb-4 p-3 rounded-[var(--radius-press)] bg-[var(--container)] border border-[var(--outline)] text-[var(--foreground)] text-sm font-medium flex items-start gap-2">
                            <CheckCircle2 size={18} className="shrink-0 mt-0.5" />
                            <span>{successMessage}</span>
                        </div>
                    )}

                    {error && (
                        <div role="alert" className="mb-4 p-3 rounded-[var(--radius-press)] bg-[var(--container)] border border-[var(--outline)] text-[var(--foreground)] text-sm text-center font-medium">
                            {error}
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-4 mb-6">
                        <div className="relative">
                            <Mail
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                                size={18}
                            />
                            <input
                                type="email"
                                aria-label="Email address"
                                placeholder="Email address"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className={`${controlClass}`}
                            />
                        </div>

                        <div className="relative">
                            <Lock
                                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
                                size={18}
                            />
                            <PasswordField
                                aria-label="Password"
                                placeholder={isLoginView ? "Password" : "Create a password"}
                                autoComplete={isLoginView ? "current-password" : "new-password"}
                                minLength={8}
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full pl-10 pr-4 py-2.5 bg-[var(--background)] border border-[var(--outline)] rounded-[var(--radius-press)] text-sm focus: transition-colors"
                            />
                        </div>

                        {!isLoginView && (
                            <button
                                type="button"
                                onClick={openConsentForGoogle}
                                className={`${buttonClassName("secondary","sm")} w-full disabled:cursor-not-allowed disabled:border-[var(--outline)] disabled:bg-[var(--container)] disabled:text-[var(--muted)] disabled:shadow-none`}
                            >
                                Continue with Google
                            </button>
                        )}

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full py-2.5 bg-[var(--primary)] text-[var(--on-primary)] rounded-[var(--radius-press)] text-sm font-semibold transition-colors flex justify-center items-center gap-2 disabled:"
                        >
                            {isSubmitting ? (
                                <Loader2 size={16} className="animate-spin" />
                            ) : isLoginView ? (
                                "Sign In"
                            ) : (
                                "Sign Up"
                            )}
                        </button>
                    </form>

                    <div className="relative flex items-center justify-center mb-6">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-[var(--outline)]"></div>
                        </div>
                        <span className="relative bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--muted)] uppercase">
                            Or
                        </span>
                    </div>

                    <div className="w-full mb-6">
                        {isLoginView ? (
                            <GoogleLoginButton
                                policyAccepted={policyAccepted}
                                onSuccessCallback={handleAuthModalSuccess}
                            />
                        ) : policyAccepted ? (
                            <GoogleLoginButton
                                policyAccepted={policyAccepted}
                                onSuccessCallback={handleAuthModalSuccess}
                            />
                        ) : (
                            <div className="rounded-[var(--radius-press)] border border-dashed border-[var(--outline)] px-4 py-3 text-center text-xs text-[var(--muted)]">
                                Accept the policy above to enable Google sign up.
                            </div>
                        )}
                    </div>

                    <div className="text-sm text-[var(--muted)] text-center">
                        {isLoginView ? "Don't have an account? " : "Already have an account? "}
                        <button
                            type="button"
                            onClick={toggleView}
                            className="font-semibold text-[var(--foreground)] hover:underline"
                        >
                            {isLoginView ? "Sign up" : "Log in"}
                        </button>
                    </div>
                </div>
            </div>

            <PolicyConsentDialog
                open={policyDialogOpen}
                onOpenChange={(open) => {
                    setPolicyDialogOpen(open);
                    if (!open && pendingAction === "google") {
                        setPendingAction(null);
                    }
                }}
                onAccept={handleConsentAccepted}
            />
        </>
    );
}
