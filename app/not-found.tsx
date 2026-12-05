import type { Metadata } from "next";
import Link from "next/link";
import { buttonClassName } from "@/components/ui/Button";
import { StatePage } from "@/components/site/StatePage";
import SiteLayout from "./(site)/layout";

export const metadata: Metadata = {
    title: "Page not found",
    robots: { index: false, follow: false },
};

// The root not-found replaces the whole (site) subtree, so it brings the site chrome (masthead, footer) back with it.
export default function NotFound() {
    return (
        <SiteLayout>
            <StatePage code="404" title="Page not found" description="We could not find the page you were looking for.">
                <Link href="/" className={buttonClassName("primary")}>Back to home</Link>
                <Link href="/tools" className={buttonClassName("secondary")}>Browse tools</Link>
            </StatePage>
        </SiteLayout>
    );
}
