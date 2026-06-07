import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { check } from "../src/index.js";

const doc = JSON.parse(readFileSync(new URL("../../../test-vectors/vectors.json", import.meta.url)));
const hex = (h) => {
  const a = new Uint8Array(h.length / 2);
  for (let i = 0; i < a.length; i++) a[i] = parseInt(h.substr(i * 2, 2), 16);
  return a;
};

describe("conformance vectors", () => {
  for (const v of doc.vectors) {
    it(v.name, async () => {
      let input;
      if (v.context === "bind") {
        input = { origin: v.bind.origin, challenge: hex(v.bind.challengeHex), spki: hex(v.bind.spkiHex) };
      } else if (v.inputHex !== undefined) {
        input = hex(v.inputHex);
      } else {
        input = v.inputText;
      }
      const r = await check(input, { context: v.context, pool: v.pool, length: v.length });
      expect(r.symbols).toBe(v.expect.symbols);
      expect(r.alias).toBe(v.expect.alias);
      expect(r.indices).toEqual(v.expect.indices);
    });
  }
});
