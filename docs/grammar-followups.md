# Grammar Follow-ups

## Expression ambiguity

- `AssignmentValue` is still conceptually ambiguous because `ScalarExpr`, `BooleanExpr`, and `StringExpr` can all start with the same bare-reference prefix like `state.foo`.
- We intentionally did **not** redesign the expression grammar yet.
- Reason: small grammar fixes caused regressions, and a real fix likely needs a broader expression-grammar redesign instead of another local patch.

## Current workaround

- We suppressed the noisy Chevrotain ambiguity warnings at the language-service layer by forcing 2D/3D parser metadata to production mode.
- Files:
  - `/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/language/src/two-d/services.ts`
  - `/Users/sahilmobaidin/Desktop/myprojects/7play-runtime/packages/language/src/three-d/services.ts`
- This keeps the authored grammar stable and the test/build output clean enough for now.
- Tradeoff: the underlying ambiguity still exists; we are choosing stability over parser purity.

## Debug grammar cleanup

- `debug { ... }` is order-insensitive and working, but it still uses repeated `?=` boolean assignments.
- That produces Langium generator warnings.
- This is not a correctness issue, but it is grammar-shape debt.
- Future cleanup: parse debug entries as repeated items first, then derive booleans from presence instead of repeating `?=` fields.
