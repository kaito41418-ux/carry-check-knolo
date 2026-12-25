# Carry Check

How fair is a rotation? Suppose four judges see four candidates in these orders.

```text
A B C D
B C D A
C D A B
D A B C
```

Every candidate appears once in each position. But B follows A three times and A never follows B. **Eight of the twelve possible directions are missing.** A judge who anchors on the previous answer could systematically favor or penalize particular candidates.

[Open the demo](https://kaito41418-ux.github.io/carry-check-knolo/) or download [index.html](index.html) and open it offline. Choose **Preview with new rows** to check the proposed additions against the original data. Try the dropout example to see how one missing session changes the counts. Computation stays on the device. The page embeds the four rules and their citation digests. Keep the [pack](pack/) directory beside it to open the linked verification files offline.

## Why twelve more sessions?

In a balanced four-condition schedule with 4k sessions, each position and each ordered pair must occur k times per eligible cell. There are three adjacent transitions per session and no transitions between sessions. The observed A → B count forces k ≥ 3. That gives a lower bound of eight additional sessions.

At k = 3 no new row can use AB, BC, CD or DA. Only eight permutations survive that restriction. [The independent test](test.mjs) checks every multiset of eight such rows, including repeated rows. All 6,435 fail. At k = 4 the solver produces twelve additional rows that pass both checks. Existing sessions stay fixed.

## Reproduce the evidence

Use Node 22 or newer. Tested with Node 24. The first two commands run without dependencies.

```sh
node --test test.mjs
node render.mjs --check
npm ci --ignore-scripts --no-audit --no-fund
node --test report.test.mjs
node lab.mjs --explain example.json
```

The last command emits JSON with counts, proposed additions and applicable citations. Replace [example.json](example.json) with the locked JSON file exported by the demo. Each row must contain every code exactly once. Use 2–12 distinct ASCII codes up to 24 characters each, containing letters, digits, hyphens or underscores. The CSV export contains only proposed rows. It prefixes a leading hyphen with an apostrophe for spreadsheets. Preserve the original codes in JSON.

[lab.mjs](lab.mjs) checks the source digests, mounts the pinned image over local MCP in a temporary reader directory and retrieves each card by a fixed query. It exports fresh redacted bundles, verifies both fresh and saved bundles against the image, checks the result roots and reproduces the saved citations. Only the rule queries reach Knolo. The schedule stays in the host. A receipt establishes which rule was retrieved. The separate tests check the arithmetic.

| Rule | Source | Receipt | Verify and cite |
|---|---|---|---|
| Position | [Card](cards/period/SKILL.md) | [Bundle](pack/period.receipt.json) | [Output](pack/period.output.json) |
| Directed adjacency | [Card](cards/neighbor/SKILL.md) | [Bundle](pack/neighbor.receipt.json) | [Output](pack/neighbor.output.json) |
| Fresh design | [Card](cards/plan/SKILL.md) | [Bundle](pack/plan.receipt.json) | [Output](pack/plan.output.json) |
| Locked rows | [Card](cards/repair/SKILL.md) | [Bundle](pack/repair.receipt.json) | [Output](pack/repair.output.json) |

[Image](pack/carry.v5) · [Pin and source digests](pack/pin.json) · [Reader policy](pack/policy.json)

```text
sha256     ea7726557dfedba84eaa69591d91e33219bb560374c8e137241e8b322df6c7ee
stateRoot  sha256-e3682dab16ae8a46bb4b8d0ef3148728d9c1e4a60453a4729f6f99247b54e5b2
```

For a new edition use a separate working copy without a pack directory. Run `node lab.mjs --build` and then `node render.mjs`. The builder refuses to overwrite a published pack. Record the new pin before distribution. See the Knolo guides on [mounting](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md) and [receipts](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md).

## Scope

- Audit up to 1,200 complete sessions. Empty input generates a Williams design with n rows for even n and 2n for odd n. Randomize assignment of rows to sessions independently.
- Repair up to five conditions and 60 locked rows. The solver branches on the least flexible outstanding cell, memoizes failed states and checks candidate totals in increasing order. A search limit of 12,000 nodes and a finite target range can return `unresolved`. Only `minimum` certifies a smallest positive addition. Larger inputs get counts and a bound.
- Position balance and first-order adjacency balance cannot rule out longer carryover, fatigue or selection effects. This is a design check. Plan recruitment and stopping rules independently of outcomes.

## Sources and license

The methods draw on the [King’s College London trial design guide](https://www.kcl.ac.uk/sfg/assets/designing-and-delivering-randomised-trials-for-social-policy-digital.pdf#page=35) and [Brooks on carryover counterbalancing](https://kar.kent.ac.uk/33134/1/Brooks%20-%20Carryover%20Counterbalancing%20-%20Psychological%20Methods%20-%20FINAL.pdf#page=7).

The local receipt adapter is adapted from [Sky Match](https://github.com/kaito41418-ux/sky-match-knolo/tree/fcfbee5989d46fd463acf007a06c49f273a7a95f) under Apache-2.0. The four rule cards, synthetic examples, solver, tests and interface were developed for Carry Check with OpenAI Codex. [Apache-2.0](LICENSE) covers this project, including the pack.
