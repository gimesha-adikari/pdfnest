import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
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

// Press Room type: Fraunces (display; only weight 500 is used), IBM Plex Sans (body 400, labels 600),
// IBM Plex Mono (metadata 500). The raw family variables are mapped to --font-display /
// --font-sans / --font-mono in globals.css (@theme). Latin subset only, display swap.
// Only the sans is preloaded (first paint). Display and mono load on demand until the stages that use them
// above the fold (display: stage 3 hero/page titles).
const fraunces = Fraunces({
    variable: "--font-fraunces",
    subsets: ["latin"],
    weight: "variable", // next/font only allows `axes` on the variable file; wght is pinned to 500 in CSS use
    axes: ["opsz"],
    display: "swap",
    preload: false, // nothing paints in the display face yet; flip to true when the hero uses it (stage 3)
});

const plexSans = IBM_Plex_Sans({
    variable: "--font-plex-sans",
    subsets: ["latin"],
    weight: ["400", "600"],
    display: "swap",
});

const plexMono = IBM_Plex_Mono({
    variable: "--font-plex-mono",
    subsets: ["latin"],
    weight: "500",
    display: "swap",
    preload: false,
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
            data-scroll-behavior="smooth"
            suppressHydrationWarning
            className={`${fraunces.variable} ${plexSans.variable} ${plexMono.variable} h-full antialiased`}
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
