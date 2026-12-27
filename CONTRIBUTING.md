# Contributing to CDD Lint

Contributions are welcome. You can help in these ways:

- Report a bug.
- Suggest an improvement.
- Improve the documentation.
- Send a pull request.

This repository contains the VS Code extension only. The `cdd` binary that calculates the scores is in the [cdd-lint](https://github.com/jonasalessi/cdd-lint) repository. Report a wrong score or a problem with `cdd.config.yaml` there.

Follow the [code of conduct](CODE_OF_CONDUCT.md). Report a vulnerability in private, as [SECURITY.md](SECURITY.md) describes.

## Architecture

### The big picture

The extension is a thin layer between VS Code and the `cdd` binary. It does not calculate scores, and it has no language server and no background service. For each file, it runs the binary one time, keeps the result in memory, and shows that result in three places.

```mermaid
flowchart LR
    events["VS Code events<br/>open, save, undo,<br/>config change"]
    scheduler["AnalysisScheduler<br/>+ RequestQueue"]
    pipeline["analyzeDocument<br/>(pipeline)"]
    config["ConfigResolver"]
    binary["BinaryResolver"]
    cdd(["cdd binary"])
    store[("AnalysisStore<br/>one record for each file")]
    lenses["CodeLens"]
    diagnostics["Diagnostics"]
    status["Status item"]

    events --> scheduler --> pipeline
    pipeline --> config
    pipeline --> binary
    pipeline -->|"cdd check --all --explain --format json -- file"| cdd
    pipeline -->|record| store
    store -->|change event| lenses
    store -->|change event| diagnostics
    store -->|change event| status
```

Data moves in one direction. The left side writes to the store, and the right side only reads from it. A CodeLens request or a diagnostic update never starts a process.

### The path of one analysis

1. **Trigger.** `AnalysisScheduler` listens to VS Code events and asks `RequestQueue` for an analysis of a document.
2. **Scheduling.** `RequestQueue` ignores a document that is not supported or has unsaved changes. It waits 50 ms, so a save that fires two events gives one run. It keeps a maximum of one active pipeline for each document and aborts the older one.
3. **Pipeline.** `analyzeDocument` runs three steps. The first step that fails sets the record and ends the pipeline.
   1. `ConfigResolver` finds the nearest `cdd.config.yaml`.
   2. `BinaryResolver` finds a valid `cdd` binary.
   3. `runCddCheck` runs the binary, and `classifyRun` turns the exit code, stdout and stderr into one outcome.
4. **Record.** The queue writes the result to `AnalysisStore` only if the document is still open and its version did not change during the run.
5. **Presentation.** The store emits a change event. The CodeLens provider, the diagnostics publisher and the status item read the record and update.

When you type in a file, no analysis starts. `shiftUnits` moves the stored line of each code unit, so the scores follow the code until the next save.

### Pure files and adapter files

Each source file is one of two kinds:

- **Adapter files** import `vscode`. They register commands, listen to events and convert plain data to VS Code objects. They hold no decision logic. `eslint.config.mjs` lists these files, and ESLint rejects a `vscode` import in any other file.
- **Pure files** hold all decisions. They receive what they need as plain values or as functions: the process function (`execFile`), the network function (`https.get`), the setting values, the timers and an `AbortSignal`. Unit tests replace these functions, so the tests need no VS Code and no real binary.

For example, `buildLenses.ts` returns `{ line, scoreTitle, tooltipLines, toggleTitle }`, and `CddCodeLensProvider.ts` converts that to `CodeLens` objects.

`src/extension.ts` is the composition root. It creates the modules and connects them, and it is the best file to read first.

### Folders

| Folder             | Responsibility                                                                                                                           | Start with                                                |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `src/analysis/`    | Triggers, scheduling, the pipeline, the run of the binary, the classification of a run and the store.                                    | `analyzeDocument.ts`, `requestQueue.ts`, `classifyRun.ts` |
| `src/config/`      | Finds `cdd.config.yaml` for a document and watches these files for changes.                                                              | `ConfigResolver.ts`                                       |
| `src/binary/`      | Finds and validates the `cdd` binary, and holds the constants of the pinned release.                                                     | `BinaryResolver.ts`                                       |
| `src/install/`     | Downloads, verifies, extracts and activates the managed binary, after the user approves.                                                 | `installManagedBinary.ts`, `installFlow.ts`               |
| `src/update/`      | Checks one time a day for a newer cdd-lint release, offers it, and installs it as a new managed version. Design: `docs/update-check.md`. | `updateFlow.ts`, `decideUpdate.ts`                        |
| `src/code-lens/`   | Builds the score lens and the toggle lens of each code unit from a record.                                                               | `buildLenses.ts`                                          |
| `src/icp-details/` | Builds the line labels and the construct hover from the occurrences of a record, and holds which files show the labels.                  | `buildLineDetails.ts`, `buildHoverLines.ts`               |
| `src/diagnostics/` | Builds the diagnostics from a record.                                                                                                    | `buildDiagnostics.ts`                                     |
| `src/status/`      | The language status item and the notifications, each shown a limited number of times.                                                    | `statusText.ts`, `analysisNotifications.ts`               |
| `src/problems/`    | The catalog of the errors that the user sees: code, title, message, hint and link.                                                       | `problem.ts`, `runProblems.ts`                            |
| `src/logging/`     | The `CDD` Output Channel.                                                                                                                | `logger.ts`                                               |
| `contract/`        | Contract tests. They run the real binary on small fixture projects and check the facts that `classifyRun` depends on.                    | `checkRows.contract.test.ts`                              |
| `e2e/`             | Extension-host tests. They run in a real VS Code with a fake binary, so each test controls the response of the binary.                   | `analysis.test.ts`, `fake-cdd/cdd`                        |

### Three levels of tests

| Level          | Location           | What it proves                                                 |
| -------------- | ------------------ | -------------------------------------------------------------- |
| Unit           | `src/**/*.test.ts` | The decisions of the pure files are correct.                   |
| Contract       | `contract/`        | The real `cdd` binary still behaves as the extension expects.  |
| Extension host | `e2e/`             | The adapter files connect the pure files to VS Code correctly. |

If a new cdd-lint release changes its output, the contract tests fail first. Start there when you update the pinned release.

## Prerequisites

- Node.js 26 or later, and npm.
- A `cdd` binary on `PATH`, version `v0.7.0` or later and earlier than `v0.9.0`. The contract tests run this binary.
- The `code` command on `PATH`. To add it, run `Shell Command: Install 'code' command in PATH` from the VS Code command palette.

Install the dependencies:

```sh
npm ci
```

## Run the extension from the source code

This method starts a second VS Code window that loads the extension from the repository. It does not install the extension.

```sh
npm run build
code --extensionDevelopmentPath="$PWD" /path/to/a/project
```

- The new window has `[Extension Development Host]` in its title.
- The project must have a `cdd.config.yaml` and a supported file. If it has no `cdd.config.yaml`, run `cdd init` in the project.
- After you change the code, run `npm run build` again. Then run `Developer: Reload Window` in the Extension Development Host window.

## Install the packaged extension

This method tests the same VSIX file that a release publishes.

```sh
npm run build
npm run package
code --install-extension cdd-lint-vscode-0.7.1.vsix --force
```

Then run `Developer: Reload Window`. To remove the extension:

```sh
code --uninstall-extension jonasalessi.cdd-lint-vscode
```

## Check that the extension works

1. Open a supported file. An ICP score appears above the first line of each code unit, with no save.
2. Hover over a score. The tooltip shows the items of the score.
3. Open the language status with the `{}` icon in the status bar. The CDD item shows the highest ICP score of the file.
4. Make a code unit exceed its limit and save the file. The Problems panel shows a `CDD` diagnostic.
5. Run `CDD: Show Output`. The Output Channel shows each run of the binary.

If no score appears, the CDD item of the language status shows the reason. Also make sure that the workspace is trusted and that `editor.codeLens` is `true`.

## Run the tests

| Command                 | Action                                                                             |
| ----------------------- | ---------------------------------------------------------------------------------- |
| `npm run lint`          | Runs ESLint and the Prettier check.                                                |
| `npm run build`         | Checks the types and creates the bundle `dist/extension.js`.                       |
| `npm run test`          | Runs the unit tests.                                                               |
| `npm run test:contract` | Runs the contract tests with the real binary. It fails if `CDD_BIN` is not set.    |
| `npm run test:e2e`      | Runs the extension-host tests in a downloaded copy of VS Code, with a fake binary. |
| `npm run package`       | Creates the VSIX file and checks its content.                                      |
| `npm run verify`        | Runs all the commands above, in this order. Run it before you open a pull request. |
| `npm run test:coverage` | Runs the unit tests and writes their coverage to `coverage/lcov.info`.             |

The contract tests need the path of the real binary:

```sh
CDD_BIN="$(command -v cdd)" npm run verify
```

One contract test downloads and installs the pinned cdd-lint release in a temporary directory. It runs only when `CDD_NETWORK_TESTS` is `1`:

```sh
CDD_NETWORK_TESTS=1 CDD_BIN="$(command -v cdd)" npm run test:contract
```

The extension-host tests open VS Code windows. Do not use the keyboard or the mouse in these windows while the tests run.

## Code rules

- Write the tests of a module together with the module. Unit tests are next to the code, in `src/**/*.test.ts`.
- Keep a function small, with one responsibility and a maximum of 4 parameters.
- Keep one responsibility in each file. The folders in `src/` are feature-based.
- Import a file of another feature folder with `@app/<feature>/<file>`, which `tsconfig.json` maps to `src/`. Import a file of the same folder with `./<file>`. ESLint rejects `../` imports.
- Define each error that the user sees in `src/problems/`, and add its code to `docs/errors.md`. A unit test compares the two. Do not change the meaning of a released code, and do not use it again for another error.
- Import `vscode` only in the adapter files that `eslint.config.mjs` lists. Put all decision logic in the other files, so that unit tests cover it.
- The extension never calculates ICP. The `cdd` binary is the only source of the scores.
- Keep the hand-kept lists equal. `pinnedAssets` in `src/binary/pinnedRelease.ts` must equal `assets` in `scripts/fetch-cdd.mjs`. A file added to the VSIX goes in both `.vscodeignore` and `allowedFiles` of `scripts/check-vsix.mjs`.
- When you move the pinned cdd-lint release (`pinnedVersion`), run the contract tests with the new binary first. Then update `pinnedVersion` and the `version` of `scripts/fetch-cdd.mjs`, both asset tables with the names and the SHA-256 values of `cdd_<version>_checksums.txt` of that release, and the version in `README.md` and `docs/cdd-binary.md`. `releaseAssetName` in `src/binary/releaseAssetName.ts` must give the same names. After the contract tests pass with a later release, move `supportedRange` in `src/binary/supportedRange.ts`. The version check of the binary and the update check both read it.
- A change to how the extension reads `cdd check --all --explain --format json -- <file>` or `cdd version` needs a contract test in `contract/` that runs the real binary.
- A new setting, command or keybinding in `package.json` gets a description in `README.md` (Configuration, or Commands and keyboard shortcuts) and a line in `CHANGELOG.md`. A keybinding works only in a supported file: its `when` clause uses the extensions of `supportedExtensions`.
- The settings `cdd.*`, the command IDs and the capabilities in `package.json` keep their names and scopes. If one changes, mark the change **Breaking** in `CHANGELOG.md`.
- `@types/vscode` stays equal to `engines.vscode` (now `1.90.0`). `vsce` refuses a VSIX whose `@types/vscode` is newer than the engine. Move both together, and only on purpose.
- Tests pass fakes as functions (`src/binary/execFileFake.ts`, `src/install/httpsGetFake.ts`). Do not add a mocking library. A test uses the network only when `CDD_NETWORK_TESTS` is `1`.
- Each change adds one line under the `## X.Y.Z (not released)` heading of `CHANGELOG.md`, in the category that names its impact.

## Pull requests

1. Create a branch from `main`.
2. Make your change, with tests.
3. Run `CDD_BIN="$(command -v cdd)" npm run verify`. It must exit with code `0`. For a change that does not touch the extension, the parts in [CLAUDE.md](CLAUDE.md#which-tests-to-run) are sufficient.
4. Open a pull request that explains what the change does and why.
5. Wait for the maintainer to start CI, which also checks the workflows with [actionlint](https://github.com/rhysd/actionlint). The runs of a pull request from a fork need an approval.

A pull request is merged when CI is green on the three platforms, the maintainer approved the last commit, and each review conversation is resolved. A new commit removes an earlier approval.
