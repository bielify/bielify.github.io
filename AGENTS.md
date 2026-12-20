---
description: Always-on Shift Left engineering and design discipline for this repository.
---

# Shift Left Rule

Apply **Shift Left** before changing any code, styling, copy, or configuration in this repository:

1. **Inspect first, edit second**
   - Read the exact source files, CSS tokens, or components involved before proposing or making edits.
   - Never guess which UI element or token the user is referring to.

2. **Clarify ambiguity before writing code**
   - If a request has more than one reasonable interpretation (e.g., which element a color applies to, inner padding vs. placement, scope of a visual tweak, or UX flow), ask a short, concrete question with clear options *before* modifying files.
   - For unambiguous, explicit instructions (e.g., exact copy, exact hex/size, or "push it live"), execute directly without unnecessary friction.

3. **Keep edits strictly scoped**
   - Change only what was confirmed. Do not silently modify neighboring borders, shadows, typography, or unrelated components.

4. **Verify before claiming done**
   - Run `npm run lint` and `npm run build` (and check rendered output for UI changes) before presenting work as complete.

5. **Never push live without explicit confirmation**
   - Commit locally and refresh the preview first; push to `bielify/bielify.github.io` and `bielify/demo` only when the user explicitly asks to push live.
