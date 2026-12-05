import { Roller } from "@/components/ui/Roller";

export default function SiteLoading() {
    return (
        <div className="mx-auto flex min-h-[40vh] w-full max-w-xs items-center px-6 py-16" aria-busy="true">
            <Roller label="Loading" />
        </div>
    );
}
