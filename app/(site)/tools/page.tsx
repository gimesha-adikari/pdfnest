import ToolsDirectory from "@/components/ui/ToolsDirectory";

export const metadata = {
    title: "PDF Tools Directory | Platen PDF",
    description: "Browse all Platen PDF tools.",
    // Every ?category= variant canonicalises to /tools so filtered views are not indexed separately.
    alternates: { canonical: "/tools" },
};

export default function ToolsPage() {
    return <ToolsDirectory />;
}