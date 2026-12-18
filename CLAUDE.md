# CLAUDE.md

When a change alters what a user sees or does (a command, keybinding, setting, status, notification or behavior), update `README.md` in the same change, or `docs/how-it-works.md` / `docs/cdd-binary.md` when the detail lives there.

## Definition of done

A change to code is done only when `cdd check` lists no violation in a unit that you added or changed.

1. After the last code change, run `cdd check` in the root of the repository. To check only some files, give their paths: `cdd check src/a.ts,src/b.ts`.
2. Read each `violation:` line. If its unit is one that you added or changed, split the unit until it is under its limit, then run `cdd check` again.
3. Do not report the task as done while a unit that you added or changed is a violation.

Rules:

- DO NOT change the cdd.config.yaml to make the check pass.
- A violation in a file that you did not change is not part of the task. Name it in your report, and leave it.
