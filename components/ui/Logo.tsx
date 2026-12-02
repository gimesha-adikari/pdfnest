import Image from "next/image";

/**
 * Both variants are always rendered; CSS picks one based on the theme that
 * next-themes sets on <html data-theme="...">. This keeps the server-rendered
 * HTML correct on first paint (no mounted-state swap, no flash).
 */
export default function Logo() {
    return (
        <>
            <Image
                src="/platen-logo.svg"
                alt="Platen"
                fill
                className="object-contain p-1 [[data-theme=dark]_&]:hidden"
            />
            <Image
                src="/platen-logo-dark.svg"
                alt=""
                aria-hidden="true"
                fill
                className="hidden object-contain p-1 [[data-theme=dark]_&]:block"
            />
        </>
    );
}
