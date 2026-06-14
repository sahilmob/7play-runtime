# Low-Level Animation Plan

- Add low-level animation sources that produce temporal values instead of side effects:
  - `spring(...)`
  - `decay(...)` or `inertia(...)` if the chosen library makes one clearly preferable
- Add regression coverage for:
  - `spring(...)` / `decay(...)` lowering/runtime behavior
