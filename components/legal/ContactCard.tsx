import Link from "next/link";

type ContactCardProps = {
    title: string;
    email: string;
};

export default function ContactCard({ title, email }: ContactCardProps) {
    return (
        <div className="rounded-[var(--radius-press)] border border-[var(--outline)] bg-[var(--background)] p-4 transition-colors hover:border-[var(--ink)] ">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                {title}
            </p>

            <Link
                href={`mailto:${email}`}
                className="mt-2 block break-all text-sm font-medium text-[var(--foreground)] transition-colors hover:text-[var(--foreground)] hover:underline"
            >
                {email}
            </Link>
        </div>
    );
}