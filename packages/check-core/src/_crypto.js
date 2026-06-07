// Web Crypto SubtleCrypto — works in browsers and Node 18+ (global `crypto`).
// No dependency, no node:crypto import, so the same module runs in both.
export const subtle = globalThis.crypto.subtle;
