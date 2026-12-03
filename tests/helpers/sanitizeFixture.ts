import { PDFArray, PDFDocument, PDFName, PDFRef, StandardFonts } from "pdf-lib";

export const SANITIZE_MARKERS = {
    title: "SECRET-TITLE",
    author: "SECRET-AUTHOR",
    xmp: "SECRET-XMP",
    comment: "SECRET-COMMENT",
    openAction: "SECRET-OPENACTION-JS",
    pageAction: "SECRET-PAGE-AA-JS",
    nameTreeScript: "SECRET-NAMETREE-JS",
    attachment: "SECRET-ATTACHMENT-BYTES",
    bookmark: "SECRET-BOOKMARK",
} as const;

/**
 * Two-page PDF with: Info fields, XMP metadata, a comment annotation (Text),
 * a Link (kept), a FileAttachment annotation, an OpenAction and page /AA
 * JavaScript, a document JavaScript name tree, an embedded file in the name
 * tree, and a two-item outline. Body text: "Visible body text stays".
 */
export async function buildSanitizeFixture(): Promise<Uint8Array> {
    const doc = await PDFDocument.create({ updateMetadata: false });
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage([400, 500]);
    const page2 = doc.addPage([400, 500]);
    page.drawText("Visible body text stays", { x: 40, y: 440, size: 20, font });
    page2.drawText("Second page text", { x: 40, y: 440, size: 20, font });
    doc.setTitle(SANITIZE_MARKERS.title);
    doc.setAuthor(SANITIZE_MARKERS.author);

    const ctx = doc.context;
    const catalog = doc.catalog;
    const jsAction = (code: string) => ctx.obj({ Type: "Action", S: "JavaScript", JS: ctx.register(ctx.stream(code)) });

    const xmp = ctx.register(
        ctx.stream(`<x:xmpmeta xmlns:x="adobe:ns:meta/"><dc:creator>${SANITIZE_MARKERS.xmp}</dc:creator></x:xmpmeta>`, {
            Type: "Metadata",
            Subtype: "XML",
        }),
    );
    catalog.set(PDFName.of("Metadata"), xmp);

    catalog.set(PDFName.of("OpenAction"), ctx.register(jsAction(`app.alert('${SANITIZE_MARKERS.openAction}')`)));
    page.node.set(PDFName.of("AA"), ctx.obj({ O: ctx.register(jsAction(`app.alert('${SANITIZE_MARKERS.pageAction}')`)) }));

    const embedded = ctx.register(ctx.stream(SANITIZE_MARKERS.attachment, { Type: "EmbeddedFile" }));
    const fileSpec = ctx.register(ctx.obj({ Type: "Filespec", F: "note.txt", UF: "note.txt", EF: { F: embedded } }));
    const jsRef = ctx.register(jsAction(`app.alert('${SANITIZE_MARKERS.nameTreeScript}')`));
    catalog.set(
        PDFName.of("Names"),
        ctx.obj({
            EmbeddedFiles: { Names: ["note.txt", fileSpec] },
            JavaScript: { Names: ["init", jsRef] },
        }),
    );

    const annots: PDFRef[] = [];
    const add = (entries: Record<string, unknown>) => {
        const ref = ctx.register(ctx.obj({ Type: "Annot", F: 4, ...entries } as never));
        annots.push(ref);
    };
    add({ Subtype: "Text", Rect: [300, 300, 320, 320], Contents: SANITIZE_MARKERS.comment, T: "Reviewer" });
    add({ Subtype: "Link", Rect: [40, 200, 140, 220], Border: [0, 0, 0] });
    add({ Subtype: "FileAttachment", Rect: [300, 200, 320, 220], FS: fileSpec, Name: "PushPin" });
    const list = ctx.obj([]) as PDFArray;
    annots.forEach((ref) => list.push(ref));
    page.node.set(PDFName.of("Annots"), list);

    const outlines = ctx.nextRef();
    const first = ctx.nextRef();
    const second = ctx.nextRef();
    const dest = (target: PDFRef) => [target, PDFName.of("Fit")];
    ctx.assign(outlines, ctx.obj({ Type: "Outlines", First: first, Last: second, Count: 2 }));
    ctx.assign(first, ctx.obj({ Title: `${SANITIZE_MARKERS.bookmark} one`, Parent: outlines, Next: second, Dest: dest(page.ref) }));
    ctx.assign(second, ctx.obj({ Title: `${SANITIZE_MARKERS.bookmark} two`, Parent: outlines, Prev: first, Dest: dest(page2.ref) }));
    catalog.set(PDFName.of("Outlines"), outlines);

    return doc.save({ useObjectStreams: false });
}
