// Canonical input encoders. Two ois-check tools must derive identical symbols
// from "the same" cert / key / domain / file, so the input→bytes step is
// specified per context. See specs/check-input.md.

const enc = new TextEncoder();

export const CONTEXTS = ["bytes", "text", "domain", "file", "spki", "ssh-key", "bind"];

function bytesToB64url(bytes) {
  let s = ""; for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64ToBytes(b64) {
  const bin = atob(b64.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/**
 * Encode an input into canonical bytes for the given context.
 * @param {Uint8Array|ArrayBuffer|string} input
 * @param {string} context
 * @returns {Uint8Array}
 */
export function encodeInput(input, context = "bytes") {
  switch (context) {
    case "bytes":
    case "file":
    case "spki":
      if (input instanceof Uint8Array) return input;
      if (input instanceof ArrayBuffer) return new Uint8Array(input);
      throw new TypeError(`${context} context expects Uint8Array or ArrayBuffer`);
    case "text":
      return enc.encode(String(input));
    case "domain": {
      // lowercase + trim; reduce a URL to its host. NOTE: real IDNA/punycode
      // normalization is deferred — ASCII hostnames only for v0.
      let s = String(input).trim().toLowerCase();
      s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");      // drop scheme
      s = s.split("/")[0].split("?")[0].split("#")[0];   // host[:port] only
      return enc.encode(s);
    }
    case "ssh-key": {
      // Accept a full OpenSSH public line ("ssh-ed25519 AAAA... comment") or a
      // bare base64 blob; hash the decoded wire-format key bytes.
      const parts = String(input).trim().split(/\s+/);
      const b64 = parts.length >= 2 ? parts[1] : parts[0];
      return b64ToBytes(b64);
    }
    default:
      throw new RangeError("unknown context: " + context);
  }
}

/**
 * OIS-CHECK-bind-v0 canonical builder — binds a verification code to a
 * connection's signed origin + challenge + public key (used by the WebAuthn
 * match flow). See specs/check-input.md §bind.
 * @param {{origin:string, challenge:Uint8Array|string, spki:Uint8Array|string}} ctx
 * @returns {Uint8Array}
 */
export function encodeBinding({ origin, challenge, spki }) {
  const ch = challenge instanceof Uint8Array ? bytesToB64url(challenge) : String(challenge);
  const pk = spki instanceof Uint8Array ? bytesToB64url(spki) : String(spki);
  return enc.encode("OIS-CHECK-bind-v0\n" + origin + "\n" + ch + "\n" + pk);
}
