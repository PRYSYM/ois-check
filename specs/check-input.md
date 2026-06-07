# ois-check canonical input encoding (v0)

Two implementations must derive **identical** symbols from "the same" cert / key /
domain / file. That requires agreeing, byte-for-byte, on how each kind of input
becomes the bytes that get hashed. This is the fragile part — like signature
canonicalization — so it is specified per `context`.

A `context` tag is always part of the call, so the same bytes under different
contexts never collide by accident.

## Contexts

| Context | Canonical bytes |
|---|---|
| `bytes` | the `Uint8Array` as given (no transform) |
| `file` | the file's raw bytes (no transform) |
| `spki` | raw SubjectPublicKeyInfo DER bytes — routes to the **identity** draw (matches OIS) |
| `text` | `UTF-8(string)` |
| `domain` | host-only, lowercased, trimmed (see below) |
| `ssh-key` | the decoded OpenSSH wire-format key blob (see below) |
| `bind` | the `OIS-CHECK-bind-v0` string (see below) |

### `domain`

```
1. trim surrounding whitespace
2. lowercase
3. strip a leading scheme   (^[a-z][a-z0-9+.-]*://)
4. take the host[:port] only (cut at the first / ? #)
5. UTF-8 encode
```

So `HTTPS://Example.com/login` and `example.com` produce the **same** symbols,
while `paypal.com` and `paypa1.com` produce **different** ones (anti-typosquat).

> **v0 limitation:** ASCII hostnames only. Real IDNA / punycode normalization
> (e.g. Cyrillic homoglyph domains) is **deferred** — do not rely on `domain`
> for IDN-homograph defense yet.

### `ssh-key`

Accepts a full OpenSSH public line (`ssh-ed25519 AAAA… comment`) or a bare
base64 blob. Splits on whitespace, takes the base64 field (2nd token if present,
else the 1st), base64url/base64-decodes it, and hashes the resulting wire-format
key bytes. Hashing the blob (not the armored text) makes the result independent
of the trailing comment.

### `bind` — `OIS-CHECK-bind-v0`

Binds a verification code to a connection's signed identity. Canonical string:

```
OIS-CHECK-bind-v0\n
<origin>\n
<challenge-base64url>\n
<spki-base64url>
```

(`\n` = U+000A. `challenge` / `spki` may be passed as `Uint8Array`, in which case
they are base64url-encoded, or as already-encoded strings.)

This is the value used by the WebAuthn match flow: a passkey assertion signs the
**origin** inside `clientDataJSON`, so a phishing proxy on a lookalike origin
yields a different code *and* an assertion that fails signature verification — it
can forge neither side. See `site/webauthn-demo.html`.

## Versioning

The binding prefix carries the version (`OIS-CHECK-bind-v0`). Once a context's
encoding is frozen at v1, it must stay verifiable forever; new rules ship under a
new version tag, never by editing an old one.
