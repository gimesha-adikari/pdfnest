import type { Metadata } from "next";
import { buildNoIndexMetadata } from "@/lib/seoMetadata";

export const metadata: Metadata = buildNoIndexMetadata();

export default function StudioV2Layout({ children }: { children: React.ReactNode }) {
    // data-grain="off" switches the page-background grain off (see globals.css); `contents` keeps layout unchanged.
    return <div data-grain="off" className="contents">{children}</div>;
}
