# CDD Lint

[![codecov](https://codecov.io/gh/jonasalessi/cdd-lint-vs-code/graph/badge.svg?token=VYHJPW9HA1)](https://codecov.io/gh/jonasalessi/cdd-lint-vs-code)

See how hard your code is to understand, directly in VS Code.

CDD Lint shows a complexity score above each code unit, such as a class or a file, and it warns you when one is over the limit of your team. You get this feedback each time you save a file, before the code review and before CI.

It brings [cdd-lint](https://github.com/jonasalessi/cdd-lint) and Cognitive-Driven Development (CDD) into your editor. Supported languages: **Go, Java, Kotlin and TypeScript** (`.go`, `.java`, `.kt`, `.ts`, `.tsx`, `.mts`, `.cts`).

## What is ICP?

The score is in Intrinsic Complexity Points (ICP). Each construct that makes a code unit harder to keep in your head adds points: branches, conditions, exception handling, coupling and inheritance. Your team selects these items, their points and the limit of a code unit in `cdd.config.yaml`. For example, a configuration can give 1 point to each `if` and 1 point to each `&&`, with a limit of 10 points.

```text
⚠ ICP: 12 / 10 (over by 2) | Show ICP Details    ← over the limit: also a warning in the Problems panel
function settle(order: Order) { ... }
```

## Quick start

1. Install **CDD Lint**: open the Extensions view (`Ctrl+Shift+X`, or `Cmd+Shift+X` on macOS) and search for `CDD Lint`. Editors that use [Open VSX](https://open-vsx.org/extension/jonasalessi/cdd-lint-vscode), such as VSCodium, find it there.
2. Open your project and trust the workspace.
3. If the project has no `cdd.config.yaml`, open the command palette (`Ctrl+Shift+P`, or `Cmd+Shift+P` on macOS) and run `CDD: Create Configuration`. It asks for your languages, items and ICP limit.
4. Open a `.go`, `.java`, `.kt`, `.ts`, `.tsx`, `.mts` or `.cts` file. The scores appear above each code unit.

If the extension finds no `cdd` binary, it shows `CDD binary not found. Install CDD v0.8.0 from github.com? (X2001)`. Select `Install`, and the scores appear when the installation completes.

## Features

- **Inline scores.** Each code unit shows its score and its limit, for example `ICP: 12 / 10`. A code unit at its limit shows `ICP: 7 / 7 (at limit)`, and one over its limit shows a warning icon, `⚠ ICP: 12 / 10 (over by 2)`. In a Go file, each function also shows its own points and the score of its group, a type or the functions outside types, for example `4 ICP here · collector: 25 / 25 (at limit)`.
- **Score breakdown.** Hover over a score to see which items add the points.
- **ICP details, line by line.** Click `Show ICP Details`, or press `Ctrl+Alt+D` (`Shift+Cmd+Alt+D` on macOS), to see at the end of each line the points that it adds, for example `+3 ICP · 1 conditional_branch, 2 logical_operator`. Hover over an `if` or a condition to see its points.
- **Problems panel.** Each code unit over its limit is a warning, or an error when cdd-lint reports it as blocking.
- **Status bar.** Open the language status (the `{}` icon) to see the highest score of the file, or why the file has no score.
- **Automatic analysis.** Open or save a file and the scores update in a few milliseconds.
- **Simple setup.** The extension finds the `cdd` binary on your machine, or offers to install it for you.
- **Your rules.** The limits and the items come from the `cdd.config.yaml` of your project, the same file that CI uses.

## Commands and keyboard shortcuts

Open the command palette (`Ctrl+Shift+P`, or `Cmd+Shift+P` on macOS) and type `CDD` to see all commands.

| Command                       | Windows and Linux | macOS             | What it does                                                                                     |
| ----------------------------- | ----------------- | ----------------- | ------------------------------------------------------------------------------------------------ |
| `CDD: Analyze Current File`   | `Ctrl+Alt+A`      | `Cmd+Alt+A`       | Analyzes the file of the active editor. If the file has unsaved changes, it asks you to save it. |
| `CDD: Toggle ICP Details`     | `Ctrl+Alt+D`      | `Shift+Cmd+Alt+D` | Shows or hides the points of each line in the file of the active editor.                         |
| `CDD: Create Configuration`   |                   |                   | Runs `cdd init` in a terminal, which writes `cdd.config.yaml` in the root of the workspace.      |
| `CDD: Install Managed Binary` |                   |                   | Downloads and installs cdd-lint `v0.8.0` after you approve it.                                   |
| `CDD: Select Binary`          |                   |                   | Lets you select a `cdd` binary and saves it in `cdd.binaryPath` in your user settings.           |
| `CDD: Show Output`            |                   |                   | Shows the `CDD` Output Channel, with a log of each run of the binary.                            |

The two shortcuts work when the cursor is in a `.go`, `.java`, `.kt`, `.ts`, `.tsx`, `.mts` or `.cts` file. To change them, open **Keyboard Shortcuts** (`Ctrl+K Ctrl+S`, or `Cmd+K Cmd+S` on macOS) and search for `cdd.`.

You can also start an action without the palette:

- **From the editor.** Click `Show ICP Details` or `Hide ICP Details` next to a score.
- **From the status bar.** Open the language status (the `{}` icon). When the project has no `cdd.config.yaml`, the CDD item offers `Create Configuration`.

The command IDs, for your own keybindings: `cdd.analyzeCurrentFile`, `cdd.toggleIcpDetails`, `cdd.createConfiguration`, `cdd.installBinary`, `cdd.selectBinary` and `cdd.showOutput`.

## Configuration

### Project configuration

`cdd.config.yaml` holds the ICP limits, the items and the files to analyze. The extension reads it through the `cdd` binary and never changes it. cdd-lint `v0.5.0` and later read version 2 of this file; to move a version 1 file, see [Upgrading a version 1 configuration](https://github.com/jonasalessi/cdd-lint/blob/main/docs/upgrading.md). See the [cdd-lint documentation](https://github.com/jonasalessi/cdd-lint) for its options.

### Extension settings

| Setting               | Default    | Description                                                                                                                                                                             |
| --------------------- | ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cdd.showCodeLens`    | `true`     | Shows or hides the ICP scores and the `Show ICP Details` action in the editor.                                                                                                          |
| `cdd.showDiagnostics` | `true`     | Shows or hides the ICP violations in the Problems panel.                                                                                                                                |
| `cdd.binaryPath`      | `""`       | Absolute path of the `cdd` executable. Empty means automatic discovery. Scope `machine`: a workspace cannot select the executable.                                                      |
| `cdd.updates`         | `"prompt"` | Checks one time a day for a newer cdd-lint release. `prompt` asks before it updates the managed binary, `auto` updates it with no question, and `off` stops the check. Scope `machine`. |

## Which files the extension analyzes

The extension analyzes a file when all of these conditions are true:

- The file is on disk and in a workspace folder.
- The file extension is `.go`, `.java`, `.kt`, `.ts`, `.tsx`, `.mts` or `.cts`.
- The path from the folder of the `cdd.config.yaml` to the file has no comma.
- A `cdd.config.yaml` exists in the directory of the file or in a parent directory, up to the root of the workspace folder. The nearest file wins.
- The `languages`, `include` and `exclude` rules of that `cdd.config.yaml` include the file.

The extension analyzes the saved content of a file. Typing does not start an analysis: save the file to update the scores. See [How CDD Lint works](docs/how-it-works.md) for each event that starts an analysis and each place where a result appears.

## Requirements and limitations

**Requirements**

- VS Code 1.90 or later.
- A trusted workspace. VS Code disables the extension in an untrusted workspace.
- A `cdd` binary, version `v0.7.0` or later. The extension is tested with the versions earlier than `v0.9.0`, and uses a newer one only when it finds no tested version or when you select it. The extension can install the binary. See [The cdd binary](docs/cdd-binary.md) for how the extension finds, installs and updates it.
- A `cdd.config.yaml` of version 2 in your project.

**Limitations**

- **Saved content only.** The scores and the ICP details come from the saved file. The ICP details hide while the file has unsaved changes.
- **Platforms.** A prebuilt binary exists only for macOS (x64, arm64), Linux (x64, arm64) and Windows (x64). On any other platform, install cdd-lint with `go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest`, then run `CDD: Select Binary`.
- **`reporter.outputFile`.** If `cdd.config.yaml` sets `reporter.outputFile`, the extension does not analyze the files of that configuration, because each run would overwrite your report file.
- **Configuration search.** The extension does not find a `cdd.config.yaml` that is above the root of the workspace folder.
- **Configuration limits.** The extension does not analyze the files of a `cdd.config.yaml` that is larger than 64 KiB, has more than 20 YAML aliases, or has an alias as a key (`*name : value`) at the top level or in `reporter`.
- **Score color.** VS Code does not let an extension set the color of a CodeLens. A score over its limit starts with a warning icon and says by how much it is over, and the Problems panel shows the violation.
- **Commas in paths.** The `cdd` binary splits its path arguments on commas. The extension cannot analyze a file with a comma in its name, or in the name of a folder between the `cdd.config.yaml` and the file.
- **Virtual workspaces.** The extension does not support virtual workspaces.

## Troubleshooting

Open the language status with the `{}` icon in the status bar. The CDD item shows the reason when a file has no scores. For a problem it also shows the next step and a code, such as `X2001`. The [error reference](docs/errors.md) explains each code.

| Status                                                                   | Cause                                                                                             | Solution                                                                                                                                                       |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CDD: no cdd.config.yaml`                                                | The file has no `cdd.config.yaml` in its directory or in a parent directory.                      | Select `Create Configuration` in the status item, or run `cdd init` in the root directory of the project.                                                      |
| `CDD: file not in the CDD configuration`                                 | The `languages`, `include` or `exclude` rules leave out the file.                                 | Change the rules in `cdd.config.yaml`.                                                                                                                         |
| `CDD: file not supported`                                                | The file is not one that the extension analyzes.                                                  | See [Which files the extension analyzes](#which-files-the-extension-analyzes).                                                                                 |
| `CDD: binary not found`                                                  | No valid `cdd` binary is on `PATH`, and no managed binary is installed.                           | Run `CDD: Install Managed Binary`, or run `CDD: Select Binary`.                                                                                                |
| `CDD: update cdd vX.Y.Z to v0.7.0 or later`                              | The `cdd` found is earlier than `v0.7.0`.                                                         | Update `cdd`, for example with `brew upgrade cdd`, or run `CDD: Install Managed Binary`. If `cdd.binaryPath` is set, update that binary or change the setting. |
| `CDD: cdd vX.Y.Z is not supported`                                       | The `cdd` found is so new that the extension cannot read its report.                              | Run `CDD: Install Managed Binary`, or run `CDD: Select Binary`.                                                                                                |
| `CDD: configured binary not valid`                                       | `cdd.binaryPath` is not a `cdd` that runs, or the extension cannot read the report of this `cdd`. | Run `CDD: Select Binary`, or clear the setting to use automatic discovery.                                                                                     |
| `CDD: reporter.outputFile is not supported in the editor`                | `cdd.config.yaml` sets `reporter.outputFile`.                                                     | Remove `reporter.outputFile` from the file.                                                                                                                    |
| `CDD: save the file to analyze`                                          | The file has unsaved changes and no result yet.                                                   | Save the file.                                                                                                                                                 |
| `CDD: path with a comma is not supported`                                | A folder between the `cdd.config.yaml` and the file has a comma in its name.                      | Remove the comma from the name.                                                                                                                                |
| `CDD: ` and the title of an error, such as `CDD: Analysis took too long` | The analysis failed.                                                                              | Follow the next step in the status, or find its code in the [error reference](docs/errors.md). `CDD: Show Output` has the complete error.                      |

Other problems:

- **No scores, and the status shows a score.** Make sure that the VS Code setting `editor.codeLens` is `true`, and that `cdd.showCodeLens` is `true`.
- **The binary is installed, but the extension does not find it.** If VS Code cannot read your shell environment, a binary in a user directory is not on the `PATH` of the extension. Run `CDD: Select Binary` and select the binary.
- **No CDD item in the language status.** The item appears only for a `.go`, `.java`, `.kt`, `.ts`, `.tsx`, `.mts` or `.cts` file on disk. Also make sure that the workspace is trusted.
- **A shortcut does nothing.** Another extension or your keyboard layout can use the same keys. Open **Keyboard Shortcuts**, search for `cdd.` and assign other keys.

## Learn more

- [How CDD Lint works](docs/how-it-works.md): when the scores update and where each result appears.
- [The cdd binary](docs/cdd-binary.md): how the extension finds, installs and updates the binary, and why the installation is safe.
- [Error reference](docs/errors.md): the cause and the fix of each error code.
- [cdd-lint](https://github.com/jonasalessi/cdd-lint): the `cdd` binary, its configuration and its items.

## Acknowledgments

Thanks to Alberto Luiz Oliveira Tavares de Souza and Victor Hugo Santiago Costa Pinto, the authors of Cognitive-Driven Development. This extension and cdd-lint implement their method:

> Tavares de Souza, A. L. O., Costa Pinto, V. H. S. 2020. Toward a Definition of Cognitive-Driven Development. 2020 IEEE International Conference on Software Maintenance and Evolution (ICSME), pp. 776-778. https://doi.org/10.1109/ICSME46990.2020.00087

## Contributing

Contributions are welcome. You can report a bug, suggest an improvement, improve the documentation or send a pull request.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development setup, the tests and the code rules.

This repository contains the VS Code extension. The `cdd` binary that calculates the scores is in the [cdd-lint](https://github.com/jonasalessi/cdd-lint) repository.

## License

Apache-2.0. See [LICENSE](LICENSE).
