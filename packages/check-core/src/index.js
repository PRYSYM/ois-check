// @ois/check — human-readable visual fingerprints.
// Turn any hash into curated OIS symbols so a person can eyeball-verify
// "is this the same thing it was before?"

import { deriveSymbols, deriveIdentity, POOLS, bitsForLength } from "./derive.js";
import { encodeInput, encodeBinding, CONTEXTS } from "./inputs.js";

export { deriveSymbols, deriveIdentity, encodeInput, encodeBinding, POOLS, bitsForLength, CONTEXTS };

/**
 * One-shot: encode `input` for `context`, then derive a symbol fingerprint.
 *
 *   await check("https://example.com", { context: "domain" })
 *   await check(fileBytes, { context: "file", length: 7 })
 *   await check(spkiBytes, { context: "spki" })            // OIS identity (3 distinct, full pool)
 *   await check({ origin, challenge, spki }, { context: "bind" })
 *
 * @param {Uint8Array|ArrayBuffer|string|object} input
 * @param {{context?:string, length?:number, pool?:"full"|"clear"|"distinct"}} [opts]
 */
export async function check(input, opts = {}) {
  const context = opts.context ?? "bytes";
  if (context === "spki" || context === "identity") {
    const bytes = encodeInput(input, "spki");
    return { ...(await deriveIdentity(bytes)), context: "spki" };
  }
  if (context === "bind") {
    const bytes = encodeBinding(input);
    return { ...(await deriveSymbols(bytes, opts)), context };
  }
  const bytes = encodeInput(input, context);
  return { ...(await deriveSymbols(bytes, opts)), context };
}
