import type { Metadata } from "next";
import Home from "./Home";
import { OG_IMAGE, TWITTER_IMAGE_URL } from "@/lib/seo";
import { SITE_META_DESCRIPTION } from "@/lib/processingCopy";

export const metadata: Metadata = {
    alternates: {
        canonical: "/",
    },
    openGraph: {
        siteName: "Platen PDF",
        type: "website",
        locale: "en_US",
        url: "/",
        title: "Platen PDF - Free PDF Tools Online",
        description: SITE_META_DESCRIPTION,
        images: [OG_IMAGE],
    },
    twitter: {
        card: "summary_large_image",
        title: "Platen PDF - Free PDF Tools Online",
        description: SITE_META_DESCRIPTION,
        images: [TWITTER_IMAGE_URL],
    },
};

export default function Page() {
    return <Home />;
}