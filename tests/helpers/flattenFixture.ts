import { PDFArray, PDFDocument, PDFName, PDFRef, StandardFonts } from "pdf-lib";

/**
 * One-page PDF with: body text, a text field ("Hello field"), a checked
 * checkbox, a Highlight and a Square annotation that carry appearance
 * streams, a Popup for the highlight, a Link, and a Text note with NO
 * appearance (cannot be baked in).
 */
export async function buildFlattenFixture(): Promise<Uint8Array> {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const page = doc.addPage([400, 500]);
    page.drawText("Fixture text stays", { x: 40, y: 450, size: 20, font });

    const form = doc.getForm();
    const field = form.createTextField("name");
    field.setText("Hello field");
    field.addToPage(page, { x: 40, y: 380, width: 200, height: 24 });
    const box = form.createCheckBox("agree");
    box.addToPage(page, { x: 40, y: 340, width: 18, height: 18 });
    box.check();

    const context = doc.context;
    const appearance = (content: string, width: number, height: number): PDFRef =>
        context.register(
            context.stream(content, {
                Type: "XObject",
                Subtype: "Form",
                BBox: [0, 0, width, height],
            }),
        );
    const annots: PDFRef[] = [];
    const add = (entries: Record<string, unknown>): PDFRef => {
        const ref = context.register(context.obj({ Type: "Annot", F: 4, ...entries } as never));
        annots.push(ref);
        return ref;
    };

    const highlight = add({
        Subtype: "Highlight",
        Rect: [40, 440, 200, 470],
        QuadPoints: [40, 470, 200, 470, 40, 440, 200, 440],
        AP: { N: appearance("1 1 0 rg 0 0 160 30 re f", 160, 30) },
    });
    add({ Subtype: "Popup", Rect: [210, 440, 300, 500], Parent: highlight, Open: false });
    add({
        Subtype: "Square",
        Rect: [40, 250, 140, 310],
        AP: { N: appearance("1 0 0 RG 3 w 2 2 96 56 re S", 100, 60) },
    });
    add({ Subtype: "Link", Rect: [40, 200, 140, 220], Border: [0, 0, 0] });
    add({ Subtype: "Text", Rect: [300, 300, 320, 320], Contents: "A note without appearance" });

    const existing = page.node.Annots() ?? (context.obj([]) as PDFArray);
    annots.forEach((ref) => existing.push(ref));
    page.node.set(PDFName.of("Annots"), existing);
    return doc.save();
}
