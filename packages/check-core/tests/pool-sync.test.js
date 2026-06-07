import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";

// The browser demos in site/ ship the pool data as classic scripts
// (`const POOL_X = [...]`) so they can run with no build step. Those arrays
// MUST stay byte-identical to the ESM data modules the @ois/check library
// ships — otherwise a demo could derive different symbols than the library.
// This test makes that guarantee enforceable in CI.

import { POOL as FULL_POOL, ALIAS as FULL_ALIAS } from "../src/data/full.js";
import { POOL as CLEAR_POOL, ALIAS as CLEAR_ALIAS } from "../src/data/clear.js";
import { POOL as DISTINCT_POOL, ALIAS as DISTINCT_ALIAS } from "../src/data/distinct.js";

const siteFile = (name) => new URL(`../../../site/${name}`, import.meta.url);

// Evaluate a classic script (`const NAME = [...]`) and return that binding.
function loadConst(name, varName) {
  const src = readFileSync(siteFile(name), "utf8");
  // eslint-disable-next-line no-new-func
  return new Function(`${src}\nreturn ${varName};`)();
}

const cases = [
  ["full",     "pool.js",          "POOL",          FULL_POOL,     "alias.js",          "ALIAS",          FULL_ALIAS],
  ["clear",    "pool-clear.js",    "POOL_CLEAR",    CLEAR_POOL,    "alias-clear.js",    "ALIAS_CLEAR",    CLEAR_ALIAS],
  ["distinct", "pool-distinct.js", "POOL_DISTINCT", DISTINCT_POOL, "alias-distinct.js", "ALIAS_DISTINCT", DISTINCT_ALIAS],
];

describe("site demo pools match the library data modules", () => {
  for (const [tier, poolFile, poolVar, libPool, aliasFile, aliasVar, libAlias] of cases) {
    it(`${tier}: pool is identical`, () => {
      expect(loadConst(poolFile, poolVar)).toEqual(libPool);
    });
    it(`${tier}: alias is identical`, () => {
      expect(loadConst(aliasFile, aliasVar)).toEqual(libAlias);
    });
  }
});
