"use client";

import { Button } from "@/components/ui/Button";
import { StatePage } from "@/components/site/StatePage";

export default function SiteError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return (
        <StatePage code="Error" title="Something went wrong" description="An unexpected error occurred. You can try again.">
            <Button onClick={reset}>Try again</Button>
            <Button href="/" variant="secondary">Back to home</Button>
        </StatePage>
    );
}
