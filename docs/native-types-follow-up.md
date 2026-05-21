# Native Types Follow-Up

The native structural validation migration is complete.

Completed:

- declarative structural validation moved out of `src/validation`
- `src/runtime-types.ts` is the declarative schema source of truth
- synthetic TS validation exists for declarative surfaces
- structural coverage is restored through TS diagnostics
- outer `events` / `systems` structure is validated through native TS
- semantic DSL validation remains in `src/validation`
- synthetic view generation and diagnostic remapping are extracted into reusable primitives in `src/native-view.ts`
- real `.sp` editor integration exists through `packages/language-service` and `packages/language-extension`

## Remaining Polish

### 1. Completion / Hover Quality

- keep prioritizing DSL helpers over generic TS/JS suggestions
- improve hover and completion behavior for partially typed helper names
- keep trimming unsupported ambient surface where it leaks into `.sp`

### 2. Synthetic View Reuse Boundary

- keep `src/native-view.ts` stable as the shared source/synthetic mapping layer
- avoid reintroducing duplicated declarative serialization logic outside `src/runtime-types.ts` and `src/native-view.ts`
- make future editor/plugin consumers reuse the same primitives instead of forking behavior

### 3. Diagnostic Span Precision

- improve remapped ranges where nested structural errors still land on spans that are broader than necessary
- preserve current stable diagnostic behavior while tightening spans incrementally

### 4. Integration Coverage

- add more direct tests around language-service and extension-host behavior
- cover diagnostics, completions, and hover through the real `.sp` integration path
