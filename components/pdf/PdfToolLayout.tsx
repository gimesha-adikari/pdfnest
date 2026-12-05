interface PdfToolLayoutProps {
    children: React.ReactNode;
}

/** Tool page container (spec §3): max-w-7xl like the masthead and colophon (derived: keeps one left edge), 32px vertical rhythm. */
export default function PdfToolLayout({
                                          children,
                                      }: PdfToolLayoutProps) {
    return (
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
            {children}
        </div>
    );
}
