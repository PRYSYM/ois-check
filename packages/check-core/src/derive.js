// Derivation core for @ois/check.
//
// Two modes:
//   deriveSymbols(bytes, {length, pool})  — generic verification fingerprint.
//       N positions, repeats allowed, 4 bytes of SHA-256 per position.
//   deriveIdentity(spkiBytes)             — the exact open-identity-symbols
//       algorithm (full pool, 3 distinct symbols). An OIS passkey checks to
//       its own symbol, so the `spki` context is interoperable with OIS.

import { subtle } from "./_crypto.js";
import * as full from "./data/full.js";
import * as clear from "./data/clear.js";
import * as distinct from "./data/distinct.js";

export const POOLS = {
  full: { pool: full.POOL, alias: full.ALIAS },
  clear: { pool: clear.POOL, alias: clear.ALIAS },
  distinct: { pool: distinct.POOL, alias: distinct.ALIAS },
};

function readUint32BE(b, o) {
  return ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
}

/** Entropy in bits for a verification code of `length` drawn from `poolSize`. */
export function bitsForLength(length, poolSize) {
  return length * Math.log2(poolSize);
}

/**
 * Generic verification fingerprint. SHA-256 the input, then map 4 bytes per
 * position into the chosen pool. Repeats are allowed (full entropy per slot).
 * @param {Uint8Array} bytes
 * @param {{length?:number, pool?:"full"|"clear"|"distinct"}} [opts]
 */
export async function deriveSymbols(bytes, opts = {}) {
  const length = opts.length ?? 6;
  const poolName = opts.pool ?? "distinct";
  if (!(bytes instanceof Uint8Array)) throw new TypeError("deriveSymbols expects a Uint8Array");
  if (!Number.isInteger(length) || length < 1 || length > 8) {
    throw new RangeError("length must be an integer 1..8 (SHA-256 gives 32 bytes / 4 per position)");
  }
  const sel = POOLS[poolName];
  if (!sel) throw new RangeError("unknown pool: " + poolName);
  const size = sel.pool.length;
  const digest = new Uint8Array(await subtle.digest("SHA-256", bytes));
  const indices = [], symbols = [], words = [];
  for (let i = 0; i < length; i++) {
    const idx = readUint32BE(digest, i * 4) % size;
    indices.push(idx); symbols.push(sel.pool[idx]); words.push(sel.alias[idx]);
  }
  return {
    symbols: symbols.join("-"),
    alias: words.join("-"),
    indices, length, pool: poolName,
    bits: +bitsForLength(length, size).toFixed(1),
  };
}

/**
 * OIS identity: full pool, 3 distinct symbols, exact open-identity-symbols algorithm.
 * @param {Uint8Array} spkiBytes raw SubjectPublicKeyInfo DER bytes
 */
export async function deriveIdentity(spkiBytes) {
  if (!(spkiBytes instanceof Uint8Array)) throw new TypeError("deriveIdentity expects a Uint8Array of SPKI bytes");
  const { pool, alias } = POOLS.full;
  const size = pool.length;
  const d = new Uint8Array(await subtle.digest("SHA-256", spkiBytes));
  let a = readUint32BE(d, 0) % size, b = readUint32BE(d, 4) % size, c = readUint32BE(d, 8) % size;
  if (a === b || b === c || a === c) {
    a = readUint32BE(d, 3) % size; b = readUint32BE(d, 6) % size; c = readUint32BE(d, 9) % size;
  }
  return {
    symbols: `${pool[a]}-${pool[b]}-${pool[c]}`,
    alias: `${alias[a]}-${alias[b]}-${alias[c]}`,
    indices: [a, b, c], length: 3, pool: "full",
    bits: +bitsForLength(3, size).toFixed(1),
  };
}
