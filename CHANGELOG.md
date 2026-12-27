# Changelog

## 0.8.0 (not released)

### Added

- The extension is also on [Open VSX](https://open-vsx.org/extension/jonasalessi/cdd-lint-vscode), for editors that do not use the Visual Studio Marketplace, such as VSCodium.

### Fixed

- A `cdd.config.yaml` with many nested `<<` merge keys no longer blocks VS Code for many seconds. The extension now reads only the `reporter` section of the file.

### Security

- A crafted `cdd.config.yaml` can no longer hide `reporter.outputFile` from the extension, which let `cdd` write its report over a source file. The extension now refuses a YAML alias as a key at the top level or in `reporter`, with the error `X1001`.

## 0.7.1 (2026-12-27)

### Fixed

- A very large `cdd.config.yaml` no longer blocks VS Code for many seconds. The extension does not read a file larger than 64 KiB, and the error `X1001` names the limit.
- A small `cdd.config.yaml` with many nested YAML aliases, or with keys that are nested collections, no longer blocks VS Code for many seconds. The extension also refuses a document with more than 20 aliases, with the error `X1001`.

### Security

- The `tar` library, which reads the archive of the managed binary, is version 8.2.2. It fixes a low-severity problem on Windows, in a function that the extension does not use.

## 0.7.0 (2026-12-26)

### Added

- Each error has a stable code, a reason and a next step. The new [error reference](docs/errors.md) explains each code, and the action `Learn More` of the error notifications opens it.
- The notification of a configuration that is not valid tells what is wrong in the file, and its action `Open Configuration` opens the file.

### Changed

- The language status shows the cause of a failed analysis, such as `CDD: Analysis took too long`, with the next step. Before, each cause had the status `CDD: analysis failed`.
- For an error that `cdd` explains, the extension shows the code, the title, the hint and the link of `cdd`.
- `CDD: Create Configuration` tells why the `cdd` binary cannot be used, such as a version that is too old. Before, each cause had the same message.
- A file in a folder with a comma in its name has the status `CDD: path with a comma is not supported`. Before, the status was `CDD: file not supported`.
- The extension supports cdd-lint `v0.8.0`. It is tested with the versions from `v0.7.0` and earlier than `v0.9.0`.
- The managed binary is cdd-lint `v0.8.0`.
- The `tar` library, which extracts the archive of the managed binary, is version 8.1.12.

## 0.6.0 (2026-12-26)

### Changed

- **Breaking:** the extension needs cdd-lint `v0.7.0` or later, and is tested with the versions earlier than `v0.8.0`. With an earlier `cdd` it shows no scores, and a message asks you to update and names your version and its path. The status is `CDD: update cdd vX.Y.Z to v0.7.0 or later`.
- The extension finds the cause of a failed run from the error document and the error code that `cdd` writes to stdout, and no longer from the text on stderr.
- The managed binary is cdd-lint `v0.7.1`.

## 0.5.0 (2026-12-25)

### Changed

- A `cdd` release newer than the tested range is used when the extension finds no tested one, or when it is in `cdd.binaryPath`. Before, the extension rejected each release from `v0.7.0` up. If the extension cannot read the report of such a release, it shows no scores, and the status tells that the version is not supported or, for `cdd.binaryPath`, that the configured binary is not valid (#27).

## 0.4.1 (2026-12-25)

### Fixed

- In a Go file, the first method of a type whose declaring file is excluded or generated no longer shows two scores on the same line (#23).
- The scores of the functions outside types, of the methods of a Go type that `cdd` does not measure, and of a file that is one code unit stay when you delete the first function or the first line and do not save (#22).
- In a Go file, a line of a raw string or a block comment that starts with `func`, `type`, `var` or `const` no longer hides or moves the label of the function around it (#21).
- When several windows install the same version of the managed binary at the same time, no window reports a failed install or finds the binary missing (#26).
- A window that is open during an update of the managed binary uses the new version after the old one is deleted. Before, its next analysis failed and `CDD: Create Configuration` used the deleted binary (#28).
- A binary in `cdd.binaryPath` that is in the storage folder of the extension is no longer updated or deleted. The update notification tells you how to upgrade it, and the cleanup at the start keeps its folder (#24).
- The update check runs again after the clock of the computer was ahead during a check and is corrected. Before, it sent no request until 24 hours after the wrong date (#29).
- When several windows start together, only one of them sends the daily request for the latest cdd-lint release and shows the offer (#25).

## 0.4.0 (2026-12-22)

### Added

- Support for cdd-lint `v0.6.0`. The extension needs `v0.5.0` or later and earlier than `v0.7.0`.
- The keyboard shortcuts `Ctrl+Alt+A` (`Cmd+Alt+A` on macOS) for `CDD: Analyze Current File` and `Ctrl+Alt+D` (`Shift+Cmd+Alt+D` on macOS) for `CDD: Toggle ICP Details`. They work in the editor of a `.go`, `.java`, `.kt`, `.ts`, `.tsx`, `.mts` or `.cts` file.
- The extension analyzes `.mts` and `.cts` files.

### Changed

- The README starts with a quick start and a table of the commands and their shortcuts. The details of the analysis and of the `cdd` binary moved to `docs/how-it-works.md` and `docs/cdd-binary.md`.
- The managed binary is cdd-lint `v0.6.0`. An installed `v0.5.0` stays valid.
- At most four files are analyzed at the same time.
- A `cdd.config.yaml` with a key in `reporter` other than `format` and `outputFile` shows the notice that the configuration is not valid, and the extension does not run `cdd` for it. `cdd` rejects such a key.
- The score of the functions outside types has a name, `functions outside types · ICP: 5 / 25`, so that it does not read as the score of the function below it.
- The score of a code unit over its limit has a warning icon and the excess, `⚠ ICP: 12 / 10 (over by 2)`.
- In a Go file, each function that adds points shows them with the score of its group, for example `4 ICP here · collector: 25 / 25 (at limit)`. A type declared in another file now has these labels on its methods.

### Fixed

- A `cdd` with an unsupported version is no longer reported as `binary not found`. The message names its version and path. A managed binary older than the supported range gets the update offer.
- A file whose report is larger than 1 MiB no longer shows `CDD: analysis failed`. The log says why a run was stopped.
- A file in a folder with a comma in its name shows `CDD: file not supported` instead of `CDD: analysis failed`.
- The scores come back after a change of the language mode.
- A `cdd.config.yaml` with more than one YAML document, such as a trailing `---`, is no longer reported as not valid.
- A Homebrew binary on an Intel Mac gets the `brew upgrade cdd` advice.

### Security

- A file whose name starts with `-` is no longer read by `cdd` as a flag. Such a name could make `cdd` write its report over another file.
- `reporter.outputFile` is detected also when the configuration hides it from a YAML 1.2 reader, with a `<<` merge key, a UTF-16 encoding or other line break characters. `cdd` followed it and wrote its report over that file.

## 0.3.0 (2026-12-17)

### Added

- A code unit at its limit shows `(at limit)` after its score. It has no diagnostic, because cdd-lint never fails a run for it.
- A file with members of a code unit declared in another file, such as the methods of a Go type, shows their points in the ICP details and the hover. The status bar counts only the code units declared in the file.

### Changed

- **Breaking:** the extension needs cdd-lint `v0.5.0` or later and earlier than `v0.6.0`, and reads version 2 of its editor contract. An earlier or later `cdd` is not valid, a `cdd` on `PATH` outside this range is skipped (#11), and a `cdd.config.yaml` of version 1 shows `CDD: analysis failed` until you move it to version 2.
- The managed binary is cdd-lint `v0.5.0`, and the update check offers only a release from `v0.5.0` and earlier than `v0.6.0`.
- The tooltip, the ICP details and the hover name the items of cdd-lint `v0.5.0`, such as `conditional_branch` and `logical_operator`, in place of the metrics.

## 0.2.0 (2026-12-10)

### Added

- The setting `cdd.updates` (`prompt`, `auto` or `off`, scope `machine`). One time a day the extension checks for a newer cdd-lint release in the supported range and offers to update the managed binary, with the SHA-256 from the checksums file of the release. For a binary from `cdd.binaryPath` or `PATH`, it tells you how to upgrade it. (#2)

### Changed

- **Breaking:** the managed binary is cdd-lint `v0.4.0`, and the extension accepts a `cdd` binary `v0.2.0` or later. A managed `v0.1.0` binary is no longer used, so the extension asks you to install the managed binary again. (#2)

### Fixed

- The hint for a platform with no prebuilt binary names `go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest`, the entry point of cdd-lint from `v0.3.0`. (#2)
- The managed binary is extracted with `tar` 8, which fixes the high advisory GHSA-p96f-8xj2-g85p of `tar` 8.0.1 and earlier.

## 0.1.0 (2026-10-18)

The first version.

### Added

- CodeLens that shows the ICP score and the ICP limit of each code unit in `.go`, `.java`, `.kt`, `.ts` and `.tsx` files.
- ICP details in the body of a code unit: a label at the end of each line that adds points, and a hover on each counted construct. The `Show ICP Details` action next to each score switches the labels on.
- Diagnostics for each code unit that is over its ICP limit.
- A language status item that shows the highest ICP score of the file, or the reason why the file has no result.
- Analysis of saved content: when a file becomes visible, on save, and when `cdd.config.yaml` or the `cdd.binaryPath` setting changes.
- Discovery of the `cdd` binary: the `cdd.binaryPath` setting, then `cdd` and `cdd-lint` on `PATH`, then the managed binary.
- Installation of cdd-lint `v0.1.0` as a managed binary, with a SHA-256 check. The installation starts only after your approval.
- The settings `cdd.binaryPath`, `cdd.showCodeLens` and `cdd.showDiagnostics`.
- The commands `CDD: Analyze Current File`, `CDD: Toggle ICP Details`, `CDD: Select Binary`, `CDD: Install Managed Binary` and `CDD: Show Output`.
