"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field, controlClass } from "@/components/ui/Field";
import { AuthBackLink, AuthCard, AuthLoading, AuthNotice, AuthPage } from "@/components/auth/AuthShell";
import { fetchJson } from "@/lib/api";
import PasswordField from "@/components/ui/PasswordField";

function ResetPasswordContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const token = searchParams.get("token")?.trim() || "";
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [error, setError] = useState(token ? "" : "This password reset link is missing its token.");
    const [success, setSuccess] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");
        setSuccess("");
        if (!token) {
            setError("This password reset link is invalid or has expired.");
            return;
        }
        if (password.length < 8) {
            setError("Password must be at least 8 characters.");
            return;
        }
        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setIsSubmitting(true);
        try {
            const response = await fetchJson<{ message?: string }>("/auth/reset-password", {
                method: "POST",
                body: JSON.stringify({ token, password }),
            });
            setSuccess(response.message || "Password reset successfully. You can now sign in.");
            setPassword("");
            setConfirmPassword("");
            window.setTimeout(() => router.replace("/login?reset=1"), 1800);
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "This password reset link is invalid or has expired.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AuthPage>
            <div className="mb-4 w-full max-w-md">
                <AuthBackLink href="/login">Back to Login</AuthBackLink>
            </div>
            <AuthCard title="Choose a new password" description="Use a password you have not used before.">
                {success && <AuthNotice tone="success">{success}</AuthNotice>}
                {error && <AuthNotice tone="error">{error}</AuthNotice>}

                <form onSubmit={submit} className="space-y-4">
                    <Field id="reset-password" label="New password">
                        <PasswordField
                            name="new-password"
                            autoComplete="new-password"
                            minLength={8}
                            required
                            value={password}
                            onChange={(event) => setPassword(event.target.value)}
                            className={controlClass}
                        />
                    </Field>
                    <Field id="reset-password-confirm" label="Confirm new password">
                        <PasswordField
                            name="confirm-password"
                            autoComplete="new-password"
                            minLength={8}
                            required
                            value={confirmPassword}
                            onChange={(event) => setConfirmPassword(event.target.value)}
                            className={controlClass}
                        />
                    </Field>
                    <Button type="submit" loading={isSubmitting} disabled={Boolean(success)} className="w-full">
                        Reset password
                    </Button>
                </form>
            </AuthCard>
        </AuthPage>
    );
}

export default function ResetPasswordPage() {
    return (
        <Suspense fallback={<AuthLoading />}>
            <ResetPasswordContent />
        </Suspense>
    );
}
