"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import GoogleLoginButton from "@/components/auth/GoogleLoginButton";
import PolicyConsentDialog from "@/components/auth/PolicyConsentDialog";
import PasswordField from "@/components/ui/PasswordField";
import { Button } from "@/components/ui/Button";
import { Field, controlClass } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { AUTH_LINK, AUTH_TEXT_BUTTON, AuthBackLink, AuthCard, AuthDivider, AuthLoading, AuthNotice, AuthPage } from "@/components/auth/AuthShell";
import { fetchJson } from "@/lib/api";
import { safeRedirectPath } from "@/lib/safeRedirect";

function LoginContent() {
    const {
        isLoggedIn,
        isLoading: isAuthLoading,
        billingPolicy,
        refreshSession,
    } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();

    const callbackUrl = safeRedirectPath(searchParams.get("callbackUrl"));
    const verified = searchParams.get("verified");
    const reset = searchParams.get("reset");
    const passwordChanged = searchParams.get("passwordChanged");

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [isResending, setIsResending] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [policyAccepted, setPolicyAccepted] = useState(false);
    const [policyDialogOpen, setPolicyDialogOpen] = useState(false);

    useEffect(() => {
        if (verified === "1") {
            setSuccess("Email verified successfully. You can now sign in.");
        }

        if (verified === "0") {
            setError("Verification link is invalid or has expired.");
        }

        if (reset === "1") {
            setSuccess("Password reset successfully. You can now sign in.");
        }
        if (passwordChanged === "1") {
            setSuccess("Password updated. All sessions were signed out. Sign in with your new password.");
        }
    }, [reset, verified, passwordChanged]);

    useEffect(() => {
        if (!isAuthLoading && isLoggedIn) {
            router.push(callbackUrl);
        }
    }, [isLoggedIn, isAuthLoading, router, callbackUrl]);

    const handleManualLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        setIsSubmitting(true);

        try {
            await fetchJson("/auth/login", {
                method: "POST",
                body: JSON.stringify({ email, password }),
            });

            await refreshSession();
        } catch (err: any) {
            const msg = err.message || "";

            if (msg.toLowerCase().includes("verify")) {
                setError("Please verify your email before signing in.");
            } else {
                setError(msg || "Failed to log in.");
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleResend = async () => {
        if (!email) {
            setError("Enter your email first.");
            return;
        }

        setIsResending(true);

        try {
            await fetchJson("/auth/resend-verification", {
                method: "POST",
                body: JSON.stringify({ email }),
            });

            setSuccess("Verification email has been sent again.");
            setError("");
        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsResending(false);
        }
    };

    const handleConsentAccepted = () => {
        setPolicyAccepted(true);
        setPolicyDialogOpen(false);
    };

    if (isAuthLoading || isLoggedIn) {
        return <AuthLoading />;
    }

    return (
        <>
            <AuthPage>
                <div className="mb-4 w-full max-w-md">
                    <AuthBackLink href="/">Back to Home</AuthBackLink>
                </div>

                <AuthCard
                   
                    title="Welcome back"
                    description={
                        billingPolicy?.mode === "free"
                            ? "Sign in to access your saved account, dashboard, and protected workflows."
                            : "Sign in to lift your daily PDF limits."
                    }
                >
                    {success && <AuthNotice tone="success">{success}</AuthNotice>}
                    {error && <AuthNotice tone="error">{error}</AuthNotice>}

                    <form onSubmit={handleManualLogin} className="space-y-4">
                        <Field id="login-email" label="Email address">
                            <Input
                                type="email"
                                name="email"
                                autoComplete="email"
                                placeholder="Email address"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                            />
                        </Field>

                        <Field id="login-password" label="Password">
                            <PasswordField
                                name="password"
                                placeholder="Password"
                                autoComplete="current-password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className={controlClass}
                            />
                        </Field>

                        <Button type="submit" loading={isSubmitting} className="w-full">
                            Sign In
                        </Button>

                        <div className="flex flex-col items-center gap-2 pt-1 text-center">
                            <button type="button" onClick={handleResend} disabled={isResending} className={AUTH_TEXT_BUTTON}>
                                {isResending ? "Sending..." : "Resend verification email"}
                            </button>
                            <Link
                                href="/forgot-password"
                                className="text-[14px] font-semibold text-[var(--muted)] underline decoration-1 underline-offset-2 hover:text-[var(--foreground)]"
                            >
                                Forgot your password?
                            </Link>
                        </div>
                    </form>

                    <AuthDivider>Or continue with</AuthDivider>

                    <div className="w-full">
                        {!policyAccepted ? (
                            <Button type="button" variant="secondary" className="w-full" onClick={() => setPolicyDialogOpen(true)}>
                                Continue with Google
                            </Button>
                        ) : (
                            <GoogleLoginButton policyAccepted={policyAccepted} />
                        )}
                    </div>

                    <p className="mt-6 text-center text-[14px] leading-[21px] text-[var(--muted)]">
                        Don&apos;t have an account?{" "}
                        <Link href={`/register?callbackUrl=${encodeURIComponent(callbackUrl)}`} className={AUTH_LINK}>
                            Sign up
                        </Link>
                    </p>
                </AuthCard>
            </AuthPage>

            <PolicyConsentDialog
                open={policyDialogOpen}
                onOpenChange={setPolicyDialogOpen}
                onAccept={handleConsentAccepted}
            />
        </>
    );
}

export default function LoginPage() {
    return (
        <Suspense fallback={<AuthLoading />}>
            <LoginContent />
        </Suspense>
    );
}
