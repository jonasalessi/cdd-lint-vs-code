# Changelog

## 0.2.0 (not released)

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
