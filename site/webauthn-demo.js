"use strict";
// Real WebAuthn binding demo. Loaded as a classic script AFTER pool.js/alias.js
// (full OIS pool) and pool-distinct.js/alias-distinct.js (binding-code pool).
// Must run over http(s) — WebAuthn refuses file:// (opaque origin).
(function () {
  var subtle = crypto.subtle;
  var LEN = 6; // binding-code length, distinct pool (~58 bits)
  var PROXY_ORIGIN = "https://examp1ebank.com"; // the lookalike a phishing proxy would serve

  var store = { spki: null, credId: null, lastAssertion: null };
  var $ = function (id) { return document.getElementById(id); };

  // ---- byte helpers ----
  function rnd(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
  function concat(a, b) { var o = new Uint8Array(a.length + b.length); o.set(a, 0); o.set(b, a.length); return o; }
  function b64url(bytes) {
    var s = ""; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function hex(bytes, n) { var o = ""; for (var i = 0; i < (n || bytes.length); i++) o += bytes[i].toString(16).padStart(2, "0"); return o; }
  function u32(b, o) { return ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0; }

  // ---- OIS full identity (3 distinct, exact OIS algorithm) from the SPKI ----
  async function oisIdentity(spki) {
    var d = new Uint8Array(await subtle.digest("SHA-256", spki));
    var p = POOL.length;
    var a = u32(d, 0) % p, b = u32(d, 4) % p, c = u32(d, 8) % p;
    if (a === b || b === c || a === c) { a = u32(d, 3) % p; b = u32(d, 6) % p; c = u32(d, 9) % p; }
    return { sym: POOL[a] + "-" + POOL[b] + "-" + POOL[c], words: ALIAS[a] + "-" + ALIAS[b] + "-" + ALIAS[c] };
  }

  // ---- binding code: distinct pool, length 6, from the signed binding context ----
  async function bindingCode(origin, challengeB64, spki) {
    var canon = new TextEncoder().encode(
      "OIS-CHECK-bind-v0\n" + origin + "\n" + challengeB64 + "\n" + b64url(spki));
    var d = new Uint8Array(await subtle.digest("SHA-256", canon));
    var size = POOL_DISTINCT.length, out = [];
    for (var i = 0; i < LEN; i++) out.push(POOL_DISTINCT[u32(d, i * 4) % size]);
    return out.join(" ");
  }

  // ---- DER ECDSA (r,s) -> raw 64-byte for WebCrypto verify ----
  function derToRaw(der) {
    var i = 0;
    if (der[i++] !== 0x30) throw new Error("bad DER");
    i++; // single-byte SEQ length (always <128 for P-256)
    if (der[i++] !== 0x02) throw new Error("bad DER r");
    var rlen = der[i++], r = der.slice(i, i + rlen); i += rlen;
    if (der[i++] !== 0x02) throw new Error("bad DER s");
    var slen = der[i++], s = der.slice(i, i + slen); i += slen;
    function norm(b) { while (b.length > 32 && b[0] === 0) b = b.slice(1); var o = new Uint8Array(32); o.set(b, 32 - b.length); return o; }
    return concat(norm(r), norm(s));
  }

  async function verifyAssertion(spki, authData, clientDataJSON, sig) {
    var key = await subtle.importKey("spki", spki, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    var clientHash = new Uint8Array(await subtle.digest("SHA-256", clientDataJSON));
    var signed = concat(authData, clientHash);
    return subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, derToRaw(sig), signed);
  }

  // ---- UI ----
  function note(el, cls, msg) { el.className = "note " + (cls || ""); el.innerHTML = msg; }

  async function doCreate() {
    var s = $("create-status");
    try {
      note(s, "", "Touch your authenticator (Windows Hello / Touch ID / security key)…");
      var cred = await navigator.credentials.create({ publicKey: {
        challenge: rnd(32),
        rp: { name: "ois-check demo" }, // rp.id defaults to this page's domain
        user: { id: rnd(16), name: "demo@ois-check", displayName: "OIS Check Demo" },
        pubKeyCredParams: [{ type: "public-key", alg: -7 }], // ES256 / P-256
        authenticatorSelection: { userVerification: "preferred" },
        timeout: 60000,
      }});
      var spkiBuf = cred.response.getPublicKey && cred.response.getPublicKey();
      if (!spkiBuf) throw new Error("Authenticator did not return a P-256 public key.");
      store.spki = new Uint8Array(spkiBuf);
      store.credId = new Uint8Array(cred.rawId);
      var id = await oisIdentity(store.spki);
      note(s, "ok", "✓ Passkey created. Its OIS identity: <b class='big'>" + id.sym +
        "</b> <span class='words'>" + id.words + "</span>");
      $("approve").disabled = false;
    } catch (e) { note(s, "bad", "✗ " + (e && e.message ? e.message : e)); }
  }

  async function doApprove() {
    var s = $("approve-status");
    try {
      note(s, "", "Approve the sign-in on your authenticator…");
      var chal = rnd(32);
      var a = await navigator.credentials.get({ publicKey: {
        challenge: chal,
        allowCredentials: [{ type: "public-key", id: store.credId }],
        userVerification: "preferred",
        timeout: 60000,
      }});
      var clientDataJSON = new Uint8Array(a.response.clientDataJSON);
      var authData = new Uint8Array(a.response.authenticatorData);
      var sig = new Uint8Array(a.response.signature);
      var cd = JSON.parse(new TextDecoder().decode(clientDataJSON));

      var ok = await verifyAssertion(store.spki, authData, clientDataJSON, sig);
      store.lastAssertion = { origin: cd.origin, challengeB64: cd.challenge, clientDataText: new TextDecoder().decode(clientDataJSON), authData: authData, sig: sig, valid: ok };

      note(s, ok ? "ok" : "bad", (ok ? "✓ Assertion signature VERIFIED" : "✗ Signature did NOT verify"));
      await paintBinding(false);
      $("attacker-row").style.display = "flex";
    } catch (e) { note(s, "bad", "✗ " + (e && e.message ? e.message : e)); }
  }

  // render the binding code (and, if attacker, the tampered/divergent version)
  async function paintBinding(attacker) {
    var asn = store.lastAssertion; if (!asn) return;
    var realCode = await bindingCode(asn.origin, asn.challengeB64, store.spki);
    $("bind-origin").textContent = asn.origin;
    $("bind-code").textContent = realCode;

    var box = $("attacker-box");
    if (!attacker) { box.innerHTML = ""; box.className = "attacker-box"; return; }

    // Tamper the signed clientDataJSON origin and re-verify for real -> must fail.
    var tamperedText = asn.clientDataText.split(asn.origin).join(PROXY_ORIGIN);
    var tamperedBytes = new TextEncoder().encode(tamperedText);
    var stillValid = await verifyAssertion(store.spki, asn.authData, tamperedBytes, asn.sig);
    var proxyCode = await bindingCode(PROXY_ORIGIN, asn.challengeB64, store.spki);

    box.className = "attacker-box live";
    box.innerHTML =
      '<div class="arow"><span class="al">bank expects</span>' +
        '<span class="ao">' + asn.origin + '</span>' +
        '<span class="acode good">' + realCode + '</span></div>' +
      '<div class="arow"><span class="al">proxy served</span>' +
        '<span class="ao bad">' + PROXY_ORIGIN + '</span>' +
        '<span class="acode bad">' + proxyCode + '</span></div>' +
      '<div class="averdict">Codes differ &rarr; you would see the mismatch and stop. ' +
        'And the tampered-origin assertion ' +
        (stillValid ? "UNEXPECTEDLY still verified (report this!)" :
          "<b>fails signature verification</b> — the authenticator only ever signed <code>" +
          asn.origin + "</code>, never the proxy. A real phishing proxy cannot produce either.") +
      '</div>';
  }

  function init() {
    // environment guard
    var g = $("guard");
    if (location.protocol === "file:") {
      g.style.display = "block";
      g.innerHTML = "⚠ This page is open via <code>file://</code>. WebAuthn needs a real origin — " +
        "serve it first:<br><code>cd spike &amp;&amp; python -m http.server 8000</code><br>" +
        "then open <code>http://localhost:8000/webauthn-demo.html</code>";
      $("create").disabled = true;
      return;
    }
    if (!window.PublicKeyCredential) {
      g.style.display = "block";
      g.textContent = "This browser has no WebAuthn support.";
      $("create").disabled = true;
      return;
    }
    $("origin-now").textContent = location.origin;
    $("create").addEventListener("click", doCreate);
    $("approve").addEventListener("click", doApprove);
    $("attacker").addEventListener("change", function () { paintBinding(this.checked); });
  }
  document.addEventListener("DOMContentLoaded", init);
})();
