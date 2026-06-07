# ois-check derivation (v0)

How a verification fingerprint is produced from input bytes.

## 1. Two modes

| Mode | Function | Pool | Symbols | Distinct? | Use |
|---|---|---|---|---|---|
| **verification** | `deriveSymbols(bytes, {length, pool})` | chosen | `length` (1–8) | repeats allowed | the general "is this the same?" check |
| **identity** | `deriveIdentity(spki)` | full | 3 | yes (distinct) | the exact open-identity-symbols algorithm; an OIS passkey checks to its own symbol |

## 2. Verification draw

```
digest   = SHA-256(canonical_input_bytes)            # 32 bytes
for i in 0 .. length-1:
    index[i] = uint32_be(digest[i*4 .. i*4+3]) mod poolSize
    symbol[i] = POOL[index[i]]
    word[i]   = ALIAS[index[i]]
```

- 4 bytes of digest per position ⇒ `length` is capped at **8** (32 / 4).
- Repeats are allowed: each position is an independent draw, preserving full
  `log2(poolSize)` bits per symbol. (Distinctness only mattered for pretty
  identity IDs; for verification it would *reduce* entropy and complicate the draw.)

## 3. Identity draw (OIS-compatible)

Byte-for-byte identical to `open-identity-symbols`:

```
a = uint32_be(d[0..3]) mod N ; b = uint32_be(d[4..7]) mod N ; c = uint32_be(d[8..11]) mod N
if a==b or b==c or a==c:   # collision fallback
    a = uint32_be(d[3..6]) mod N ; b = uint32_be(d[6..9]) mod N ; c = uint32_be(d[9..12]) mod N
```

with `N = 5390` (full pool). This is the **only** place ois-check must match OIS
exactly; the `spki` context routes here.

## 4. Pools

Three tiers, each a strict refinement of the previous (every distinct ⊂ clear ⊂ full):

| Pool | Size | Built by | bits/symbol | Notes |
|---|---:|---|---:|---|
| `full` | 5,390 | the open-identity-symbols pool, verbatim | 12.4 | max entropy; some glyphs are font-fragile or obscure |
| `clear` | 1,424 | full ∩ reliably-rendering Unicode blocks | 10.5 | renders everywhere; still has confusable variants |
| `distinct` | 827 | clear ∩ `Emoji_Presentation`, then one representative per Unicode-name family | 9.7 | **default** — color-only, no two confusable |

### Curation pipeline (reproducible)

```
full 5,390
  → keep blocks: Geometric Shapes (25A0–25FF), Misc Symbols (2600–26FF),
    core emoji (1F300–1F5FF), transport (1F680–1F6FF),
    colored squares/circles (1F7E0–1F7EB), faces/animals/food (1F910–1F9FF)
  = clear 1,424
  → keep only \p{Emoji_Presentation}  (drops mono/obscure + stray gendered signs)
  → collapse Unicode-name families to one representative
    (kills the 31-triangle / 24-circle / 24-clock / 17-square / 14-index runs)
  = distinct 827
```

Residual (audit v1, acceptable): the 12 zodiac glyphs survive as distinct names but
are confusable to non-astrologers — a candidate manual drop. A gold-standard pass
would use bitmap-render pairwise distance; name-family + emoji-presentation gets
~95% there with zero dependencies.

## 5. Entropy

`bits = length · log2(poolSize)`

| length | full (5,390) | clear (1,424) | distinct (827) |
|---:|---:|---:|---:|
| 3 | 37.2 | 31.4 | 29.0 |
| 5 | 62.0 | 52.4 | 48.5 |
| **6** | 74.4 | 62.9 | **58.2** |
| 7 | 86.8 | 73.4 | 67.8 |

**Recommended default: `distinct` pool, length 6 (~58 bits).** Use length 7 for
high-assurance / adversarial match contexts; length 3 only for casual "did it
change?" self-checks where no attacker is forging a colliding input.
