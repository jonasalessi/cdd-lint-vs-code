# CLAUDE.md

When a change alters what a user sees or does (a command, keybinding, setting, status, notification or behavior), update `README.md` in the same change, or `docs/how-it-works.md` / `docs/cdd-binary.md` when the detail lives there.

## Which tests to run

`npm run test:e2e` and `npm run verify` open VS Code windows on the user's computer. Run them locally only when the change can alter how the extension behaves in VS Code:

- the code in `src/`, except `*.test.ts` files
- `e2e/`, `.vscode-test.mjs` or `esbuild.mjs`
- in `package.json`: the `dependencies`, or a field that VS Code reads, such as `contributes`, `activationEvents`, `capabilities` or `engines`

Tell the user before the windows open.

For any other change, such as workflows, docs or development dependencies, run `npm run lint`, `npm run build`, `npm run test` and `npm run package`. CI runs the rest on the pull request.

## Definition of done

A change to code is done only when `cdd check` lists no violation in a unit that you added or changed.

1. After the last code change, run `cdd check` in the root of the repository. To check only some files, give their paths: `cdd check src/a.ts,src/b.ts`.
2. Read each `violation:` line. If its unit is one that you added or changed, split the unit until it is under its limit, then run `cdd check` again.
3. Do not report the task as done while a unit that you added or changed is a violation.

Rules:

- DO NOT change the cdd.config.yaml to make the check pass.
- A violation in a file that you did not change is not part of the task. Name it in your report, and leave it.
