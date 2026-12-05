"use client";

import {useEffect, Suspense, useState} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { Roller } from "@/components/ui/Roller";
import { AuthCard, AuthLoading, AuthPage } from "@/components/auth/AuthShell";
import { fetchJson } from "@/lib/api";

function VerifyEmailContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [status, setStatus] = useState<"loading" | "success" | "error">("loading");

    useEffect(() => {
        const token = searchParams.get("token");

        if (!token) {
            router.replace("/login?verified=0");
            return;
        }
        const verify = async () => {
            try {
                await fetchJson(`/auth/verify-email?token=${encodeURIComponent(token)}`);

                setStatus("success");

                setTimeout(() => {
                    router.replace("/login?verified=1");
                }, 2000);

            } catch {
                setStatus("error");

                setTimeout(() => {
                    router.replace("/login?verified=0");
                }, 2500);
            }
        };

        verify();
    }, [router, searchParams]);

    return (
        <AuthPage>
            <AuthCard
                center
                title={status === "loading" ? "Verifying your email..." : status === "success" ? "Email Verified!" : "Verification Failed"}
            >
                {status === "loading" && (
                    <>
                        <p className="mb-5 text-[14px] leading-[21px] text-[var(--muted)]">Please wait while we verify your email address.</p>
                        <Roller label="Verifying" />
                    </>
                )}

                {status === "success" && (
                    <div className="flex flex-col items-center gap-4">
                        <CheckCircle2 size={40} aria-hidden className="text-[var(--success)]" />
                        <p className="text-[14px] leading-[21px] text-[var(--muted)]">
                            Your account has been activated.
                            <br />
                            Redirecting to login...
                        </p>
                    </div>
                )}

                {status === "error" && (
                    <div className="flex flex-col items-center gap-4">
                        <XCircle size={40} aria-hidden className="text-[var(--primary)]" />
                        <p className="text-[14px] leading-[21px] text-[var(--muted)]">
                            This verification link is invalid or has expired.
                            <br />
                            Redirecting to login...
                        </p>
                    </div>
                )}
            </AuthCard>
        </AuthPage>
    );
}

export default function VerifyEmailPage() {
    return (
        <Suspense fallback={<AuthLoading />}>
            <VerifyEmailContent />
        </Suspense>
    );
}
