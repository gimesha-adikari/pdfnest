import assert from "node:assert/strict";
import { normalizeBrief } from "../../lib/analyzer/normalize";

// Older results without a brief add nothing, so the panel renders nothing.
assert.deepEqual(normalizeBrief(undefined, undefined), {});
assert.deepEqual(normalizeBrief("   ", 10), {});
assert.deepEqual(normalizeBrief(42, 10), {});

// A brief passes through with a sane token estimate.
assert.deepEqual(normalizeBrief("# Repo brief", 1200.4), { brief: "# Repo brief", briefApproxTokens: 1200 });
assert.deepEqual(normalizeBrief("# Repo brief", "x"), { brief: "# Repo brief" });
assert.deepEqual(normalizeBrief("# Repo brief", -5), { brief: "# Repo brief" });
