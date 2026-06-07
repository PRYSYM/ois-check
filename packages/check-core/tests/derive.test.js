import { describe, it, expect } from "vitest";
import { deriveSymbols, deriveIdentity, bitsForLength, POOLS } from "../src/index.js";

const te = new TextEncoder();

describe("deriveSymbols", () => {
  it("is deterministic", async () => {
    const a = await deriveSymbols(te.encode("hi"));
    const b = await deriveSymbols(te.encode("hi"));
    expect(a.symbols).toBe(b.symbols);
    expect(a.indices).toEqual(b.indices);
  });

  it("avalanches on a one-byte change (≤1 position survives)", async () => {
    const a = await deriveSymbols(te.encode("hi"));
    const b = await deriveSymbols(te.encode("ho"));
    const same = a.indices.filter((v, i) => v === b.indices[i]).length;
    expect(same).toBeLessThanOrEqual(1);
  });

  it("respects length and reports bits", async () => {
    const r = await deriveSymbols(te.encode("x"), { length: 5, pool: "full" });
    expect(r.indices.length).toBe(5);
    expect(r.bits).toBeCloseTo(bitsForLength(5, POOLS.full.pool.length), 1);
  });

  it("produces in-range indices for every pool at max length", async () => {
    for (const p of ["full", "clear", "distinct"]) {
      const r = await deriveSymbols(te.encode("x"), { pool: p, length: 8 });
      expect(r.indices.every((i) => i >= 0 && i < POOLS[p].pool.length)).toBe(true);
    }
  });

  it("rejects bad length and unknown pool", async () => {
    await expect(deriveSymbols(te.encode("x"), { length: 0 })).rejects.toThrow();
    await expect(deriveSymbols(te.encode("x"), { length: 9 })).rejects.toThrow();
    await expect(deriveSymbols(te.encode("x"), { pool: "nope" })).rejects.toThrow();
  });

  it("rejects non-Uint8Array input", async () => {
    await expect(deriveSymbols("nope")).rejects.toThrow(TypeError);
  });
});

describe("deriveIdentity", () => {
  it("returns 3 distinct symbols from the full pool", async () => {
    const r = await deriveIdentity(new Uint8Array(91).fill(7));
    expect(r.indices.length).toBe(3);
    expect(new Set(r.indices).size).toBe(3);
    expect(r.pool).toBe("full");
  });

  it("is deterministic", async () => {
    const a = await deriveIdentity(new Uint8Array(91).fill(1));
    const b = await deriveIdentity(new Uint8Array(91).fill(1));
    expect(a.symbols).toBe(b.symbols);
  });
});
