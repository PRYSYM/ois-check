<div align="center">

# 🛡️ ois-check — Safety Symbols

**Verify by eye, not by hex.** Turn any hash into the same handful of curated
symbols, so a person can check what a machine signs.

```
sha256(…)  →  📱-💈-🐬-📪-💂-🏊
```

[**▶ Live site & demos**](https://prysym.github.io/ois-check) ·
[Playground](https://prysym.github.io/ois-check/playground.html) ·
[Real WebAuthn demo](https://prysym.github.io/ois-check/webauthn-demo.html)

[![test](https://github.com/PRYSYM/ois-check/actions/workflows/test.yml/badge.svg)](https://github.com/PRYSYM/ois-check/actions/workflows/test.yml)
[![pages](https://github.com/PRYSYM/ois-check/actions/workflows/pages.yml/badge.svg)](https://github.com/PRYSYM/ois-check/actions/workflows/pages.yml)
![version](https://img.shields.io/badge/version-0.1.0-7cf5c4)
![license](https://img.shields.io/badge/license-MIT-blue)
![deps](https://img.shields.io/badge/dependencies-0-brightgreen)

</div>

---

OIS identity answers *who are you*. **ois-check answers *is this the same thing it
was before?*** — for a TLS cert, an SSH key, a file, a domain, or a login you're
approving. It reuses the [Open Identity Symbols](https://github.com/PRYSYM/open-identity-symbols)
pool and derivation, pointed at non-identity inputs.

It's in the lineage of SSH `randomart`, Signal safety numbers, and identicons —
but curated, ecosystem-consistent, and tunable. **No network, no accounts, no
server.** A single user gets full value offline.

## Why

Humans can't compare `a3f9c2…`. They *can* compare `📱-💈-🐬` in half a second.
Anywhere two fingerprints must be checked by a person, ois-check makes it doable:

- **Phishing-resistant login** — your laptop and phone each derive a code from the
  connection they terminate; approve only if they match. A proxy can't make both
  agree. ([live](https://prysym.github.io/ois-check/webauthn-demo.html))
- **"Is this really my bank?"** — a site's symbol changes if the domain does;
  `paypa1.com` ≠ `paypal.com`.
- **Verify a download / SSH key / release** — `ois-check ./release.tar.gz`.
- **Verify a call peer** — read five symbols aloud instead of sixty digits.

→ See them all working on the **[live site](https://prysym.github.io/ois-check)**.

## Quickstart

```bash
npm install            # links the workspace, installs vitest
npm test               # unit tests + conformance vectors + demo pool-sync
```

```js
import { check } from "@ois/check";

await check("https://example.com", { context: "domain" });
//→ { symbols: "🍼-🍩-🤥-🏺-💷-📿", alias: "baby-doughnut-…", bits: 58.2, pool: "distinct", length: 6 }

await check(spkiBytes, { context: "spki" });   // an OIS identity (3 distinct, full pool)
```

```bash
# CLI — runs straight from the clone, no global install
node packages/cli/bin/ois-check.js -c domain example.com
node packages/cli/bin/ois-check.js ./some-file.bin
```

## What's here

| Path | What |
|---|---|
| `packages/check-core/` | `@ois/check` — zero-dep library (browser + Node) |
| `packages/cli/` | `ois-check` — fingerprint a file / key / domain from the shell |
| `site/` | the landing page + 3 live demos (also published to GitHub Pages) |
| `specs/` | [`derivation.md`](specs/derivation.md), [`check-input.md`](specs/check-input.md) |
| `test-vectors/` | cross-implementation conformance vectors |

Preview the site locally: `cd site && python -m http.server 8000`.

## The three pools

Each is a strict refinement of the last (`distinct ⊂ clear ⊂ full`):

| Pool | Size | Character | bits @ len 6 |
|---|---:|---|---:|
| `full` | 5,390 | every OIS glyph; max entropy, some font-fragile | 74.4 |
| `clear` | 1,424 | only reliably-rendering Unicode blocks | 62.9 |
| **`distinct`** | **827** | **color-only + no confusable variants — default** | **58.2** |

See [`specs/derivation.md`](specs/derivation.md) for the curation pipeline and the
full entropy table. **Recommended default: `distinct`, length 6 (~58 bits).**

## Status

`v0.1.0` — library, CLI, specs, conformance vectors, and a published site with
runnable demos. CI runs the test suite and proves the demo pools can't drift from
the library. The browser extension (per-site symbol, pin-on-first-use) is next.

Part of the [PRYSYM](https://github.com/PRYSYM) / OIS ecosystem.

## License

[MIT](LICENSE).
