# CDD Lint

See how hard your code is to understand, directly in VS Code.

CDD Lint brings [cdd-lint](https://github.com/jonasalessi/cdd-lint) and Cognitive-Driven Development (CDD) into your editor. It shows the complexity score of each class and function next to its declaration, and it reports each one that is over the limit of your team. You get this feedback each time you save a file, before the code review and before CI.

The score is in Intrinsic Complexity Points (ICP). Branches, conditions, exception handling, coupling and inheritance add points to a code unit. A high score means that the code unit is hard to keep in your head.

## Features

- **Inline complexity scores.** See the ICP score of each code unit above its first line, for example `ICP: 12 / 10`. A code unit at its limit is marked, for example `ICP: 7 / 7 (at limit)`. You do not leave the editor.
- **Score breakdown.** Hover over a score to see which items add the points.
- **ICP details in the function body.** Click `Show ICP Details` next to a score to see, at the end of each line, the points that the line adds. Hover over a construct, for example an `if` or a condition, to see its item and its points.
- **Violations in the Problems panel.** Find each code unit that is over its limit, as a warning or as an error.
- **Automatic analysis.** Open or save a file and the scores update. An analysis of one file takes a few milliseconds.
- **Simple setup.** The extension finds the `cdd` binary on your machine. If it finds none, it offers to install the binary for you.
- **Your rules.** The limits and the items come from the `cdd.config.yaml` of your project, the same file that CI uses.

Supported languages: Go, Java, Kotlin and TypeScript (`.go`, `.java`, `.kt`, `.ts`, `.tsx`).

## Getting started

1. Install the extension (Search by CDD Lint in Vs Code Marketplace).
2. Open your project in VS Code and trust the workspace.
3. If the project has no `cdd.config.yaml`, run `CDD: Create Configuration` from the command palette. The command opens a terminal and runs `cdd init`, which asks for your languages, items and ICP limit. You can also run `cdd init` yourself in the root directory of the project.
4. Open a supported file. The ICP scores appear at the end of the first line of each code unit.
5. Hover over a score to see its items.
6. Open the Problems panel to see the code units that are over their limit.

If the extension finds no `cdd` binary, it shows the notification `CDD binary not found. Install CDD v0.5.0 from github.com?`. Select `Install`, and the scores appear when the installation completes.

## How it works

The `cdd` binary calculates all scores. The extension runs the binary for one file and shows the result. It does not change your source files, your CDD configuration or your CDD report files.

### When the scores update

The extension analyzes the saved content of a file. These events start an analysis:

- You open a supported file, or the file becomes visible in an editor, and the file has no result yet.
- You save the file.
- You undo your changes back to the saved content, or VS Code reloads the file from disk.
- You run `CDD: Analyze Current File`.

These events start a new analysis of each visible file:

- A `cdd.config.yaml` file is created, changed or deleted.
- The `cdd.binaryPath` setting changes.
- An installation of the managed binary completes.

Typing does not start an analysis. While a file has unsaved changes, the scores stay and move with the lines that you add or remove. Their tooltip then says that the score is from the last saved version. Save the file to update the scores.

The ICP details are different: they hide while a file has unsaved changes, because an edit moves the constructs. Save the file to show them again.

### Where the results appear

| Place              | What you see                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Editor             | One CodeLens line above each code unit, for example `ICP: 12 / 10 \| Show ICP Details`. The tooltip of the score shows the items of the score. A code unit at its limit shows `(at limit)` after its score; it passes, so it has no diagnostic. A code unit with an ICP of 0 has no CodeLens. A code unit declared in another file, for example a Go type whose methods are in this file, has its CodeLens in its own file; its points in this file show in the ICP details and the hover. |
| Editor, on request | The ICP details. Click `Show ICP Details` next to a score, or run `CDD: Toggle ICP Details`. Each line that adds points then shows a label at its end, for example `+3 ICP · 1 conditional_branch, 2 logical_operator`. Click `Hide ICP Details` to hide the labels. The details are off by default, and you switch them on for one file at a time.                                                                                                                                        |
| Editor, on hover   | The item and the points of the construct under the pointer, for example `logical_operator: +1 ICP`, and the score of its code unit. A construct of more than one line, for example a loop, shows this hover only on its first line.                                                                                                                                                                                                                                                        |
| Problems panel     | One diagnostic with the source `CDD` and the code `icp-limit` for each code unit that is over its limit. The severity is `Error` when cdd-lint reports the violation as blocking, and `Warning` in all other cases.                                                                                                                                                                                                                                                                        |
| Status bar         | A CDD item in the language status. Open it with the `{}` icon. It shows the highest ICP score of the file, or the reason why the file has no result.                                                                                                                                                                                                                                                                                                                                       |
| Output panel       | The `CDD` Output Channel logs each run of the binary.                                                                                                                                                                                                                                                                                                                                                                                                                                      |

### Which files the extension analyzes

The extension analyzes a file when all of these conditions are true:

- The file is on disk and in a workspace folder.
- The file extension is `.go`, `.java`, `.kt`, `.ts` or `.tsx`.
- The file name has no comma.
- A `cdd.config.yaml` exists in the directory of the file or in a parent directory, up to the root of the workspace folder. The nearest file wins.
- The `languages`, `include` and `exclude` rules of that `cdd.config.yaml` include the file.

## Configuration

### Project configuration

`cdd.config.yaml` holds the ICP limits, the items and the files to analyze. cdd-lint `v0.5.0` and later read version 2 of this file; to move a version 1 file, see [Upgrading a version 1 configuration](https://github.com/jonasalessi/cdd-lint/blob/main/docs/upgrading.md). The extension reads this file through the `cdd` binary. It does not change the file, and it creates the file only when you run `CDD: Create Configuration`. See the [cdd-lint documentation](https://github.com/jonasalessi/cdd-lint) for its options.

### Extension settings

| Setting               | Default    | Description                                                                                                                                                                                                                                                                                                        |
| --------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cdd.binaryPath`      | `""`       | Absolute path of the `cdd` executable. An empty value means automatic discovery. This setting has the `machine` scope, so a workspace cannot select the executable.                                                                                                                                                |
| `cdd.showCodeLens`    | `true`     | Shows or hides the ICP scores and the `Show ICP Details` action in the editor.                                                                                                                                                                                                                                     |
| `cdd.showDiagnostics` | `true`     | Shows or hides the ICP violations in the Problems panel.                                                                                                                                                                                                                                                           |
| `cdd.updates`         | `"prompt"` | Checks one time a day for a newer cdd-lint release. `prompt` asks before it updates the managed binary, `auto` updates it with no question, and `off` stops the check. This setting has the `machine` scope, so a workspace cannot change it. See [Updates of the managed binary](#updates-of-the-managed-binary). |

### Commands

| Title                         | Command ID                | Description                                                                                                                                                                                                |
| ----------------------------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CDD: Analyze Current File`   | `cdd.analyzeCurrentFile`  | Analyzes the file of the active editor. If the file has unsaved changes, the command asks you to save it.                                                                                                  |
| `CDD: Toggle ICP Details`     | `cdd.toggleIcpDetails`    | Shows or hides the ICP details of the file of the active editor.                                                                                                                                           |
| `CDD: Select Binary`          | `cdd.selectBinary`        | Lets you select a `cdd` binary. A valid binary is saved in `cdd.binaryPath` in your user settings.                                                                                                         |
| `CDD: Install Managed Binary` | `cdd.installBinary`       | Downloads and installs cdd-lint `v0.5.0` after you approve it.                                                                                                                                             |
| `CDD: Show Output`            | `cdd.showOutput`          | Shows the `CDD` Output Channel.                                                                                                                                                                            |
| `CDD: Create Configuration`   | `cdd.createConfiguration` | Runs `cdd init` in a terminal, in the root of the workspace folder. You answer the questions of `cdd init`, and it writes `cdd.config.yaml`. The command does nothing if the folder already has this file. |

## The `cdd` binary

### How the extension finds the binary

If `cdd.binaryPath` is not empty, the extension uses only that path.

If `cdd.binaryPath` is empty, the extension tries these locations in this order and uses the first valid binary:

1. `cdd` on `PATH`.
2. `cdd-lint` on `PATH`. A `go install` of cdd-lint before `v0.3.0` produces this name. From `v0.3.0`, `go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest` produces `cdd`.
3. The managed binary that the extension installed. If more than one version is installed, the extension uses the newest valid one.

A binary is valid when `<path> version` completes in 5 seconds and reports a version from `v0.5.0` and earlier than `v0.6.0`. A development build (`dev`) is also valid. Earlier releases write a report that the extension cannot read, and a later release can change it. A binary on `PATH` with a version outside this range is skipped, and the extension tries the next location.

### Installation with your consent

The extension never downloads or installs a binary without your approval. The first installation starts only after one of these actions:

- You select `Install` in the notification `CDD binary not found. Install CDD v0.5.0 from github.com?`. The extension shows this notification a maximum of one time in each window session. If you select `Don't Ask Again`, the extension does not show it again.
- You run `CDD: Install Managed Binary` and select `Install` in the dialog.

The installation is safe by design:

- The first installation installs only cdd-lint `v0.5.0`, from `github.com`, over HTTPS.
- For the first installation, the extension compares the SHA-256 of the download with a value that is part of the extension. If the values are not equal, the installation stops.
- The extension stores the binary in its own storage directory. It does not change `PATH` and does not need administrator rights.
- The extension installs an update only after you select `Update`, or when you set `cdd.updates` to `auto`. Set `cdd.updates` to `off` to stop the daily request to `github.com`.
- For an update, the SHA-256 comes from the file `cdd_<version>_checksums.txt` of the same cdd-lint GitHub release. This check proves that the download is complete and was not changed on the way (integrity). It does not prove who published the release (authenticity): a person who can publish a cdd-lint release can also publish its checksums file.

With Remote SSH, WSL or a dev container, the extension runs on the remote host. It finds, installs or updates the binary on that host.

### Updates of the managed binary

When `cdd.updates` is not `off`, the extension checks for a newer cdd-lint release one time a day, when it starts. It sends one HTTPS request to `https://github.com/jonasalessi/cdd-lint/releases/latest` and reads the release tag from the redirect. It stores the result, so the other windows do not send the request again on the same day.

The extension offers a release only when all these conditions are true:

- The tag is a stable SemVer 2.0 version, for example `v0.5.1`.
- The release is later than the version of the binary in use. A development build gets no offer.
- The release is in the range that this version of the extension supports: `v0.5.0` or later, and earlier than `v0.6.0`.
- You did not select `Skip this version` for this release or for a later one.

The next step depends on the binary in use:

- **The managed binary.** With `prompt`, the notification `CDD vX.Y.Z is available.` shows the actions `Update` and `Skip this version`. With `auto`, the extension installs the update with no question. The update downloads the archive for the platform of the extension host, checks its SHA-256, and runs `cdd version` on the new binary before it uses it. The new version goes into its own folder, and the extension deletes the older folders at the next start.
- **A binary from `cdd.binaryPath` or `PATH`.** The extension never replaces it. The notification tells you how to upgrade it, from the location of the binary: `brew upgrade cdd`, the cdd-lint install script, or `go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest`.

If the check, the download or the installation fails, the current binary stays and the extension shows no error. The `CDD` Output Channel logs the reason.

## Requirements and limitations

**Requirements**

- VS Code 1.90 or later.
- A trusted workspace. VS Code disables the extension in an untrusted workspace.
- A `cdd` binary, version `v0.5.0` or later and earlier than `v0.6.0`. The extension can install it.
- A `cdd.config.yaml` of version 2 in your project.

**Limitations**

- **Saved content only.** The extension does not analyze unsaved changes.
- **ICP details of saved content only.** The line labels and the construct hover hide while the file has unsaved changes.
- **Platforms.** A prebuilt binary exists only for macOS (x64, arm64), Linux (x64, arm64) and Windows (x64). On any other platform, install cdd-lint with `go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest`, then run `CDD: Select Binary`.
- **`reporter.outputFile`.** If `cdd.config.yaml` sets `reporter.outputFile`, the extension does not analyze the files of that configuration, because each run would overwrite your report file.
- **Configuration search.** The extension does not find a `cdd.config.yaml` that is above the root of the workspace folder.
- **Score color.** VS Code does not let an extension set the color of a CodeLens. A score that is over its limit looks the same as any other score. The Problems panel shows the violation.
- **File names with a comma.** The `cdd` binary splits its path arguments on commas, so the extension cannot analyze such a file.
- **Virtual workspaces.** The extension does not support virtual workspaces.

## Troubleshooting

Open the language status with the `{}` icon in the status bar. The CDD item shows the reason when a file has no scores.

| Status                                                    | Cause                                                                                                    | Solution                                                                                                  |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `CDD: no cdd.config.yaml`                                 | The file has no `cdd.config.yaml` in its directory or in a parent directory.                             | Select `Create Configuration` in the status item, or run `cdd init` in the root directory of the project. |
| `CDD: file not in the CDD configuration`                  | The `languages`, `include` or `exclude` rules leave out the file.                                        | Change the rules in `cdd.config.yaml`.                                                                    |
| `CDD: file not supported`                                 | The file is not one that the extension analyzes.                                                         | See [Which files the extension analyzes](#which-files-the-extension-analyzes).                            |
| `CDD: binary not found`                                   | No valid `cdd` binary is on `PATH`, and no managed binary is installed.                                  | Run `CDD: Install Managed Binary`, or run `CDD: Select Binary`.                                           |
| `CDD: configured binary not valid`                        | The path in `cdd.binaryPath` is not a valid `cdd` binary, or its version is outside the supported range. | Run `CDD: Select Binary`, or clear the setting to use automatic discovery.                                |
| `CDD: reporter.outputFile is not supported in the editor` | `cdd.config.yaml` sets `reporter.outputFile`.                                                            | Remove `reporter.outputFile` from the file.                                                               |
| `CDD: save the file to analyze`                           | The file has unsaved changes and no result yet.                                                          | Save the file.                                                                                            |
| `CDD: analysis failed`                                    | The run of the binary failed, or `cdd.config.yaml` is not valid.                                         | Run `CDD: Show Output` and read the log.                                                                  |

Other problems:

- **No scores, and the status shows a score.** Make sure that the VS Code setting `editor.codeLens` is `true`, and that `cdd.showCodeLens` is `true`.
- **The binary is installed, but the extension does not find it.** If VS Code cannot read your shell environment, a binary in a user directory is not on the `PATH` of the extension. Run `CDD: Select Binary` and select the binary.
- **No CDD item in the language status.** The item appears only for a `.go`, `.java`, `.kt`, `.ts` or `.tsx` file on disk. Also make sure that the workspace is trusted.

## Acknowledgments

Thanks to Alberto Luiz Oliveira Tavares de Souza and Victor Hugo Santiago Costa Pinto, the authors of Cognitive-Driven Development. This extension and cdd-lint implement their method:

> Tavares de Souza, A. L. O., Costa Pinto, V. H. S. 2020. Toward a Definition of Cognitive-Driven Development. 2020 IEEE International Conference on Software Maintenance and Evolution (ICSME), pp. 776-778. https://doi.org/10.1109/ICSME46990.2020.00087

## Contributing

Contributions are welcome. You can report a bug, suggest an improvement, improve the documentation or send a pull request.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the development setup, the tests and the code rules.

This repository contains the VS Code extension. The `cdd` binary that calculates the scores is in the [cdd-lint](https://github.com/jonasalessi/cdd-lint) repository.

## License

Apache-2.0. See [LICENSE](LICENSE).
