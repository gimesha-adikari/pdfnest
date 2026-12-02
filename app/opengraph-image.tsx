import { ImageResponse } from "next/og";

export const alt = "Platen PDF - Free PDF tools online";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// ImageResponse cannot read CSS variables, so these mirror the dark theme
// tokens in app/globals.css (--background, --foreground, --accent,
// --accent-muted). The default ImageResponse font is Geist, the same family
// the app loads through next/font.
const BACKGROUND = "#0B0C0F";
const FOREGROUND = "#F5F7FA";
const ACCENT = "#7c3aed";
const ACCENT_MUTED = "#d2bbff";

export default function OpengraphImage() {
    return new ImageResponse(
        (
            <div
                style={{
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    padding: "0 96px",
                    background: BACKGROUND,
                    color: FOREGROUND,
                }}
            >
                <div style={{ display: "flex", width: 120, height: 10, background: ACCENT, borderRadius: 5 }} />
                <div style={{ display: "flex", fontSize: 128, lineHeight: 1.05, marginTop: 40, letterSpacing: -3 }}>
                    Platen PDF
                </div>
                <div style={{ display: "flex", fontSize: 44, lineHeight: 1.3, marginTop: 28, color: ACCENT_MUTED }}>
                    Merge, split, convert, edit and secure PDFs
                </div>
            </div>
        ),
        { ...size },
    );
}
