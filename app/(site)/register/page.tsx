"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import GoogleLoginButton from "@/components/auth/GoogleLoginButton";
import PolicyConsentDialog from "@/components/auth/PolicyConsentDialog";
import PasswordField from "@/components/ui/PasswordField";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, controlClass } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { WordmarkMark } from "@/components/ui/Wordmark";
import { AUTH_LINK, AuthBackLink, AuthCard, AuthDivider, AuthLoading, AuthNotice } from "@/components/auth/AuthShell";
import { fetchJson } from "@/lib/api";
import { safeRedirectPath } from "@/lib/safeRedirect";

type PendingAction = "register" | null;

function RegisterContent() {
    const {
        isLoggedIn,
        isLoading: isAuthLoading,
        billingPolicy,
    } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();

    const callbackUrl = safeRedirectPath(searchParams.get("callbackUrl"));

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [registrationComplete, setRegistrationComplete] = useState(false);
    const [registeredEmail, setRegisteredEmail] = useState("");
    const [isResending, setIsResending] = useState(false);
    const [resendSuccess, setResendSuccess] = useState("");

    const [policyAccepted, setPolicyAccepted] = useState(false);
    const [policyDialogOpen, setPolicyDialogOpen] = useState(false);
    const [pendingAction, setPendingAction] = useState<PendingAction>(null);

    useEffect(() => {
        if (!isAuthLoading && isLoggedIn) {
            router.push(callbackUrl);
        }
    }, [isLoggedIn, isAuthLoading, router, callbackUrl]);

    const submitManualRegister = async () => {
        setError("");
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

            setRegisteredEmail(email);
            setRegistrationComplete(true);
        } catch (err: any) {
            setError(err.message || "Failed to create account.");
        } finally {
            setIsSubmitting(false);
            setPendingAction(null);
        }
    };

    const handleManualRegister = async (e: React.FormEvent) => {
        e.preventDefault();

        if (!policyAccepted) {
            setPendingAction("register");
            setPolicyDialogOpen(true);
            return;
        }

        await submitManualRegister();
    };

    const handleConsentAccepted = () => {
        setPolicyAccepted(true);
        setPolicyDialogOpen(false);

        if (pendingAction === "register") {
            void submitManualRegister();
        }

        setPendingAction(null);
    };

    const handleResendEmail = async () => {
        setError("");
        setResendSuccess("");
        setIsResending(true);

        try {
            await fetchJson("/auth/resend-verification", {
                method: "POST",
                body: JSON.stringify({
                    email: registeredEmail,
                }),
            });

            setResendSuccess("Verification email sent again.");
        } catch (err: any) {
            setError(err.message || "Failed to resend verification email.");
        } finally {
            setIsResending(false);
        }
    };

    const getMailProvider = (email: string) => {
        const domain = email.split("@")[1]?.toLowerCase();

        switch (domain) {
            case "gmail.com":
                return "https://mail.google.com";
            case "outlook.com":
            case "hotmail.com":
            case "live.com":
                return "https://outlook.live.com/mail";
            case "yahoo.com":
                return "https://mail.yahoo.com";
            default:
                return null;
        }
    };

    if (isAuthLoading || isLoggedIn) {
        return <AuthLoading />;
    }

    return (
        <>
            <div className="flex min-h-screen flex-col bg-[var(--background)] text-[var(--foreground)] md:flex-row">
                <div className="relative hidden flex-col justify-center border-r border-[var(--outline)] bg-[var(--surface)] p-12 md:flex md:w-1/2 lg:p-24">
                    <div className="absolute left-8 top-8">
                        <AuthBackLink href="/">Back to Home</AuthBackLink>
                    </div>

                    <div className="max-w-md">
                        <WordmarkMark size={40} className="mb-6" />
                        <h1 className="mb-6 font-display text-[40px] font-medium leading-[48px] tracking-[-0.5px] text-[var(--foreground)]">
                            {billingPolicy?.mode === "free" ? "Work with your PDFs for free." : "Start managing your PDFs like a pro."}
                        </h1>
                        <ul className="space-y-4 border-t border-[var(--outline)] pt-4">
                            <li className="flex items-center gap-3 text-[15px] leading-[22px] text-[var(--muted)]">
                                <CheckCircle2 className="shrink-0 text-[var(--success)]" size={20} aria-hidden />
                                <span>{billingPolicy?.mode === "free" ? "Supported PDF processing is free for everyone" : "Process up to 5 files daily for free"}</span>
                            </li>
                            <li className="flex items-center gap-3 text-[15px] leading-[22px] text-[var(--muted)]">
                                <CheckCircle2 className="shrink-0 text-[var(--success)]" size={20} aria-hidden />
                                <span>File locking runs in your browser by default</span>
                            </li>
                        </ul>
                    </div>
                </div>

                <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-10 sm:px-6">
                    <div className="mb-4 w-full max-w-md md:hidden">
                        <AuthBackLink href="/">Back</AuthBackLink>
                    </div>

                    <div className="flex w-full max-w-md flex-col items-stretch">
                        {registrationComplete ? (
                            <AuthCard
                                center
                                titleAs="h2"
                                title="Account Created!"
                            >
                                {error && <AuthNotice tone="error">{error}</AuthNotice>}
                                <div className="mb-4 flex justify-center">
                                    <CheckCircle2 size={40} aria-hidden className="text-[var(--success)]" />
                                </div>

                                <p className="text-[14px] leading-[21px] text-[var(--muted)]">We&apos;ve sent a verification email to</p>

                                <p className="mt-2 break-all font-mono text-[15px] font-medium leading-[22px] text-[var(--foreground)]">{registeredEmail}</p>

                                <p className="mt-5 text-[14px] leading-[21px] text-[var(--muted)]">
                                    Click the verification link in the email before signing in.
                                </p>

                                {resendSuccess && <AuthNotice tone="success" className="mt-5 text-left">{resendSuccess}</AuthNotice>}

                                <div className="mt-6 flex flex-col gap-3">
                                    {getMailProvider(registeredEmail) && (
                                        <Button href={getMailProvider(registeredEmail)!} target="_blank" rel="noopener noreferrer" className="w-full">
                                            Open Email Inbox
                                        </Button>
                                    )}

                                    <Button type="button" variant="secondary" onClick={handleResendEmail} loading={isResending} className="w-full">
                                        Resend Verification Email
                                    </Button>

                                    <Button href="/login" variant="secondary" className="w-full">
                                        Back to Login
                                    </Button>
                                </div>
                            </AuthCard>
                        ) : (
                            <AuthCard
                                titleAs="h2"
                                title="Create your account"
                                description={
                                    billingPolicy?.mode === "free"
                                        ? "Create an account to save your workflows and manage your documents. Processing is currently free."
                                        : "Join Platen PDF to unlock your daily quota."
                                }
                            >
                                {error && <AuthNotice tone="error">{error}</AuthNotice>}

                                <form onSubmit={handleManualRegister} className="space-y-4">
                                    <Field id="register-email" label="Email address">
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

                                    <Field id="register-password" label="Password">
                                        <PasswordField
                                            name="password"
                                            placeholder="Create a password"
                                            autoComplete="new-password"
                                            minLength={8}
                                            required
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            className={controlClass}
                                        />
                                    </Field>

                                    <Button type="submit" loading={isSubmitting} className="w-full">
                                        Sign Up
                                    </Button>
                                </form>

                                <AuthDivider>Or</AuthDivider>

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
                                    Already have an account?{" "}
                                    <Link href={`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`} className={AUTH_LINK}>
                                        Log in
                                    </Link>
                                </p>
                            </AuthCard>
                        )}
                    </div>
                </div>
            </div>

            <PolicyConsentDialog
                open={policyDialogOpen}
                onOpenChange={setPolicyDialogOpen}
                onAccept={handleConsentAccepted}
            />
        </>
    );
}

export default function RegisterPage() {
    return (
        <Suspense fallback={<AuthLoading />}>
            <RegisterContent />
        </Suspense>
    );
}
