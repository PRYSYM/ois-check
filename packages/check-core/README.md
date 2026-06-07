# @ois/check

Human-readable visual fingerprints. Turn any hash into curated OIS symbols so a
person can eyeball-verify "is this the same thing it was before?"

Zero dependencies. Runs in browsers and Node 18+ (uses global Web Crypto).

```bash
npm install @ois/check
```

## API

### `check(input, opts?) → Promise<Result>`

One-shot encode-then-derive.

```js
import { check } from "@ois/check";

await check("example.com", { context: "domain" });
await check(fileBytes,     { context: "file", length: 7 });
await check(spkiBytes,     { context: "spki" });          // OIS identity
await check({ origin, challenge, spki }, { context: "bind" });
```

`opts`:

| key | default | values |
|---|---|---|
| `context` | `"bytes"` | `bytes` `text` `domain` `file` `spki` `ssh-key` `bind` |
| `length` | `6` | `1`..`8` |
| `pool` | `"distinct"` | `full` `clear` `distinct` |

`Result`: `{ symbols, alias, indices, length, pool, bits, context }`.

### Lower-level

```js
import { deriveSymbols, deriveIdentity, encodeInput, encodeBinding, POOLS, bitsForLength } from "@ois/check";

deriveSymbols(bytes, { length, pool })  // generic N-symbol draw (repeats allowed)
deriveIdentity(spkiBytes)               // OIS-exact: full pool, 3 distinct
encodeInput(input, context)             // input → canonical Uint8Array
encodeBinding({ origin, challenge, spki })  // OIS-CHECK-bind-v0 bytes
POOLS.distinct.pool                     // the symbol arrays
bitsForLength(6, 827)                   // → 58.2
```

See [`../../specs/`](../../specs) for the derivation and input-encoding specs, and
[`../../test-vectors/`](../../test-vectors) for conformance cases.

## License

MIT
