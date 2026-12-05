import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// The temporary Press Room review page must be unreachable in production and must not be advertised.
const root = join(__dirname, "..", "..");
const env = process.env as Record<string, string | undefined>;

async function main() {
    const original = env.NODE_ENV;
    const page = await import("../../app/(dev)/design/page");

    env.NODE_ENV = "production";
    assert.throws(() => page.default(), (error: unknown) => String((error as { digest?: string }).digest ?? error).includes("404"), "production renders notFound()");

    env.NODE_ENV = "development";
    assert.doesNotThrow(() => page.default(), "development renders the page");
    env.NODE_ENV = original;

    assert.deepEqual(page.metadata.robots, { index: false, follow: false }, "noindex");
    for (const file of ["app/sitemap.ts", "app/robots.ts", "app/llms.txt/route.ts"]) {
        assert.ok(!/["'`/]design["'`]|\/design\b/.test(readFileSync(join(root, file), "utf8")), `${file} does not mention /design`);
    }
    console.log("design review page: 404 in production, noindex, not listed");
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
