# Conformance vectors

`vectors.json` pins the derivation so any implementation can prove it matches.
Each case carries its input, the options, and the expected output.

```jsonc
{
  "name": "domain-normalize",
  "context": "domain",
  "pool": "distinct",
  "length": 6,
  "inputText": "HTTPS://Example.COM/path?q=1",
  "expect": { "symbols": "…", "alias": "…", "indices": [...], "bits": 58.2 }
}
```

Input fields (exactly one per case, except `bind`):

- `inputText` — a string input (`text`, `domain`, `ssh-key`).
- `inputHex` — hex-encoded bytes (`bytes`, `spki`).
- `bind` — `{ origin, challengeHex, spkiHex }` for the `bind` context.

To verify, recompute every case with `@ois/check` and assert `expect` matches.
The suite in `packages/check-core/tests/vectors.test.js` does exactly this; run
`npm test`.

These vectors were generated **from** the reference implementation, so they lock
its current behavior — changing the algorithm must regenerate them deliberately.
