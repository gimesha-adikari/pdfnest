import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/context/AuthContext";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { isGoogleOAuthConfigured } from "@/lib/googleOAuth";
import { WorkflowProvider } from "@/context/WorkflowContext";
import { BackendHealthProvider } from "@/context/BackendHealthContext";
import { getSiteUrl } from "@/lib/siteUrl";
import { SITE_META_DESCRIPTION } from "@/lib/processingCopy";
import SkipToContent from "@/components/ui/SkipToContent";

const SITE_URL = getSiteUrl();
const SITE_OG_TITLE = "Platen PDF - Free PDF Tools Online";

const geistSans = Geist({
    variable: "--font-geist-sans",
    subsets: ["latin"],
});

const geistMono = Geist({
    variable: "--font-geist-mono",
    subsets: ["latin"],
});

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: SITE_OG_TITLE,
        template: "%s | Platen PDF",
    },
    description: SITE_META_DESCRIPTION,
    verification: {
        google: "cqwXOOqo2LotVxmcp8Hgtahz0-pcYaZ4J15J_Yl7PvU",
    },
    applicationName: "Platen PDF",
    creator: "Platen",
    publisher: "Platen",
    category: "productivity",
    formatDetection: {
        email: false,
        address: false,
        telephone: false,
    },
    referrer: "origin-when-cross-origin",
    openGraph: {
        siteName: "Platen PDF",
        type: "website",
        locale: "en_US",
        title: SITE_OG_TITLE,
        description: SITE_META_DESCRIPTION,
    },
    twitter: {
        card: "summary_large_image",
        title: SITE_OG_TITLE,
        description: SITE_META_DESCRIPTION,
    },
};

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode;
}>) {
    const googleClientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    const googleAuthEnabled = isGoogleOAuthConfigured(googleClientId);

    const appProviders = (
        <BackendHealthProvider>
            <AuthProvider>
                <WorkflowProvider>{children}</WorkflowProvider>
            </AuthProvider>
        </BackendHealthProvider>
    );

    return (
        <html
            lang="en"
            data-theme="dark"
            data-scroll-behavior="smooth"
            suppressHydrationWarning
            className={`${geistSans.variable} ${geistMono.variable} h-full antialiased selection:bg-indigo-500/30`}
        >
        <body className="min-h-full overflow-x-hidden bg-[var(--background)] text-[var(--foreground)] font-sans transition-colors duration-200">
        <SkipToContent />
        <ThemeProvider>
            {googleAuthEnabled && googleClientId ? (
                <GoogleOAuthProvider clientId={googleClientId}>{appProviders}</GoogleOAuthProvider>
            ) : appProviders}
        </ThemeProvider>
        </body>
        </html>
    );
}
