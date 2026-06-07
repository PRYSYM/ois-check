import { describe, it, expect } from "vitest";
import { encodeInput, encodeBinding } from "../src/index.js";

const dec = (b) => new TextDecoder().decode(b);

describe("encodeInput", () => {
  it("domain: a URL and its bare host normalize equally", () => {
    expect(dec(encodeInput("HTTPS://Example.com/x?y#z", "domain"))).toBe("example.com");
    expect(dec(encodeInput("  example.com ", "domain"))).toBe("example.com");
  });

  it("domain: typosquats differ", () => {
    expect(dec(encodeInput("paypal.com", "domain")))
      .not.toBe(dec(encodeInput("paypa1.com", "domain")));
  });

  it("text: UTF-8 bytes", () => {
    expect(Array.from(encodeInput("A", "text"))).toEqual([65]);
  });

  it("ssh-key: decodes the base64 blob from a full OpenSSH line", () => {
    const b = encodeInput("ssh-ed25519 AAAAC3NzaC1lZDI1NTE5 user@host", "ssh-key");
    expect(b).toBeInstanceOf(Uint8Array);
    expect(b.length).toBeGreaterThan(0);
  });

  it("bytes: passes a Uint8Array through untouched", () => {
    const u = new Uint8Array([1, 2, 3]);
    expect(encodeInput(u, "bytes")).toBe(u);
  });

  it("rejects an unknown context", () => {
    expect(() => encodeInput("x", "nope")).toThrow();
  });
});

describe("encodeBinding", () => {
  it("builds the OIS-CHECK-bind-v0 canonical string", () => {
    const b = dec(encodeBinding({ origin: "https://x", challenge: "abc", spki: "def" }));
    expect(b).toBe("OIS-CHECK-bind-v0\nhttps://x\nabc\ndef");
  });
});
