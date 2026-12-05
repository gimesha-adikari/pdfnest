"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { AuthBackLink, AuthCard, AuthNotice, AuthPage } from "@/components/auth/AuthShell";
import { fetchJson } from "@/lib/api";

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const submit = async (event: React.FormEvent) => {
        event.preventDefault();
        setError("");
        setSuccess("");
        setIsSubmitting(true);
        try {
            const response = await fetchJson<{ message?: string }>("/auth/request-password-reset", {
                method: "POST",
                body: JSON.stringify({ email }),
            });
            setSuccess(response.message || "If an account exists for that email, a password reset link will be sent shortly.");
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "We could not process that request. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <AuthPage>
            <div className="mb-4 w-full max-w-md">
                <AuthBackLink href="/login">Back to Login</AuthBackLink>
            </div>
            <AuthCard
               
                title="Forgot your password?"
                description="Enter your account email and we'll send a secure reset link if it matches an account."
            >
                {success && <AuthNotice tone="success">{success}</AuthNotice>}
                {error && <AuthNotice tone="error">{error}</AuthNotice>}

                <form onSubmit={submit} className="space-y-4">
                    <Field id="forgot-email" label="Email address">
                        <Input
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                        />
                    </Field>
                    <Button type="submit" loading={isSubmitting} className="w-full">
                        Send reset link
                    </Button>
                </form>
            </AuthCard>
        </AuthPage>
    );
}
