import type { Metadata } from "next";
import { notFound } from "next/navigation";
import DesignReview from "./DesignReview";

/**
 * Dev-only style guide for the Press Room primitives and chrome (kept on purpose in stage 7). It 404s in production builds,
 * is not linked anywhere, is not in the sitemap (the sitemap is built from explicit lists), is not listed in robots, and is
 * marked noindex.
 */
export const metadata: Metadata = {
    title: "Press Room design review (development only)",
    robots: { index: false, follow: false },
};

export default function DesignReviewPage() {
    if (process.env.NODE_ENV === "production") notFound();
    return <DesignReview />;
}
