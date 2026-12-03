import assert from "node:assert/strict";
import {
    getToolFeatureCards, isProcessingDisclosure, PROCESSING_CARD_COPY, RETENTION_BROWSER_ONLY_COPY,
} from "../../lib/processingCopy";

assert.equal(isProcessingDisclosure("browser-only"), true);
assert.equal(isProcessingDisclosure("browser-onl"), false);
assert.equal(isProcessingDisclosure(undefined), false);

const cards = getToolFeatureCards("browser-only", { href: "/extract-pages", retentionSummary: "SUMMARY" });
const byKey = Object.fromEntries(cards.map((card) => [card.key, card]));
assert.equal(byKey.processing.title, "Where Your File Is Processed");
assert.equal(byKey.processing.description, "Processed in your browser, on your device. Your file is not uploaded.");
assert.equal(byKey.processing.description, PROCESSING_CARD_COPY["browser-only"]);
assert.equal(byKey.retention.description, RETENTION_BROWSER_ONLY_COPY);
assert.ok(!/server|cloud/i.test(byKey.processing.description), "processing copy mentions no cloud path");
assert.equal(byKey.account.title, "No Account Required");

// Anything that is not a known value (e.g. from a backend payload) falls back to the conservative wording.
for (const bogus of ["BROWSER-ONLY", "browser_only", "", 7, null, {}]) {
    const fallback = getToolFeatureCards(bogus as never, { href: "/x", retentionSummary: "SUMMARY" });
    const processing = fallback.find((card) => card.key === "processing")!;
    assert.equal(processing.description, PROCESSING_CARD_COPY["partial-server"], `fallback for ${String(bogus)}`);
}
console.log("browserOnlyDisclosure tests passed");
