---
description: Always-on engineering, Shift Left, and task rules for Bielify.
---

# Task & Shift Left Rules

Follow these rules on **every** task in this repository:

1. **Find the cause first, then fix it**
   - Inspect the exact code first, find the root cause, and explain it briefly before/with the fix.
   - Clarify any ambiguous requirement before editing files.

2. **Change only what the task covers**
   - Do not redesign anything. Keep edits strictly scoped to what was requested.

3. **Protect existing user data & database schema**
   - Never delete or overwrite existing user data.
   - If the database structure needs to change, show the plan first and wait for user approval.

4. **Bilingual copy (ES & EN)**
   - Add every new text in both Spanish (`es`) and English (`en`).

5. **Demo & real accounts**
   - Changes must work both in the demo (`VITE_BIELIFY_DEMO=1` / local mode) and in real Supabase-authenticated accounts.

6. **Verify, stay local until approved, and report clearly**
   - Run `npm run lint` and `npm run build` before reporting done.
   - Do not push live without explicit confirmation.
   - At the end of every task, list **the files changed** and **the steps to test the result**.
