# The `cdd` binary

The `cdd` binary of [cdd-lint](https://github.com/jonasalessi/cdd-lint) calculates all ICP scores. This page tells how CDD Lint finds the binary, installs it and updates it. Back to the [README](../README.md).

## How the extension finds the binary

If `cdd.binaryPath` is not empty, the extension uses only that path.

If `cdd.binaryPath` is empty, the extension tries these locations in this order and uses the first valid binary:

1. `cdd` on `PATH`.
2. `cdd-lint` on `PATH`. A `go install` of cdd-lint before `v0.3.0` produces this name. From `v0.3.0`, `go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest` produces `cdd`.
3. The managed binary that the extension installed. If more than one version is installed, the extension uses the newest valid one.

A binary is valid when `<path> version` completes in 5 seconds and reports a version from `v0.7.0` and earlier than `v0.8.0`. This is the range that the extension is tested with. A development build (`dev`) is also valid. A binary with a version outside this range is skipped, and the extension tries the next location.

### A release newer than the tested range

If no location has a valid binary, the extension uses the first binary with a version from `v0.8.0` up, with no question. It also uses such a binary when its path is in `cdd.binaryPath` or when you select it with `CDD: Select Binary`. The `CDD` Output Channel logs a warning with the path and the version.

A newer release can change its report. When the extension cannot read the report, it shows no scores:

- For a binary that the extension found, the status is `CDD: cdd v0.8.0 is not supported`, and an error names the version and the path, with the actions `Install`, `Select Binary` and `Learn More`. If you install the managed binary, the extension uses it.
- For a binary from `cdd.binaryPath`, the status is `CDD: configured binary not valid`.

A failure that has another cause does not count as a report that the extension cannot read. For example, when `cdd.config.yaml` was deleted during the run or `cdd` has no permission to read the file, the status shows the title, the next step and the code that `cdd` gives, such as `E2001` of its [error reference](https://github.com/jonasalessi/cdd-lint/blob/main/docs/errors.md). The `CDD` Output Channel logs the complete error.

The extension cannot detect a newer release that keeps the form of the report but changes the meaning of a value. This is why a binary in the tested range wins when there is one.

### A release earlier than `v0.7.0`

The extension never uses such a release, because it does not write the error document that tells why a run failed. If the extension finds no other binary, or if the binary is in `cdd.binaryPath`, it shows no scores and asks you to update:

> CDD Lint no longer supports versions earlier than v0.7.0, and you have v0.6.0 at /usr/local/bin/cdd. Please update cdd to see your ICP scores. (X2003)

- For a binary that the extension found, the actions are `Install`, `Select Binary` and `Learn More`. If you install the managed binary, the extension uses it.
- For a binary from `cdd.binaryPath`, the actions are `Select Binary`, `Open Settings` and `Learn More`.

The status is `CDD: update cdd v0.6.0 to v0.7.0 or later`. The extension shows the message one time for each binary in a window session. After you update a binary outside the extension, for example with `brew upgrade cdd`, run `CDD: Analyze Current File` to see the scores.

## Installation with your consent

The extension never downloads or installs a binary without your approval. The first installation starts only after one of these actions:

- You select `Install` in the notification `CDD binary not found. Install CDD v0.7.1 from github.com? (X2001)`. The extension shows this notification a maximum of one time in each window session. If you select `Don't Ask Again`, the extension does not show it again.
- You run `CDD: Install Managed Binary` and select `Install` in the dialog.

The installation is safe by design:

- The first installation installs only cdd-lint `v0.7.1`, from `github.com`, over HTTPS.
- For the first installation, the extension compares the SHA-256 of the download with a value that is part of the extension. If the values are not equal, the installation stops.
- The extension stores the binary in its own storage directory. It does not change `PATH` and does not need administrator rights.
- The extension installs an update only after you select `Update`, or when you set `cdd.updates` to `auto`. Set `cdd.updates` to `off` to stop the daily request to `github.com`.
- For an update, the SHA-256 comes from the file `cdd_<version>_checksums.txt` of the same cdd-lint GitHub release. This check proves that the download is complete and was not changed on the way (integrity). It does not prove who published the release (authenticity): a person who can publish a cdd-lint release can also publish its checksums file.

With Remote SSH, WSL or a dev container, the extension runs on the remote host. It finds, installs or updates the binary on that host.

If the installation fails, the notification shows the reason, the next step and a code of the [error reference](errors.md), with the actions `Retry`, `Select Binary` and `Learn More`.

## Updates of the managed binary

When `cdd.updates` is not `off`, the extension checks for a newer cdd-lint release one time a day, when it starts. It sends one HTTPS request to `https://github.com/jonasalessi/cdd-lint/releases/latest` and reads the release tag from the redirect. It stores the result, so the other windows do not send the request again on the same day. When several windows start together, one of them sends the request and shows the offer. A stored date in the future, from a computer clock that was ahead, does not count: the extension checks again at the next start.

The extension offers a release only when all these conditions are true:

- The tag is a stable SemVer 2.0 version, for example `v0.7.1`.
- The release is later than the version of the binary in use. A development build gets no offer.
- The release is in the range that this version of the extension is tested with: `v0.7.0` or later, and earlier than `v0.8.0`.
- You did not select `Skip this version` for this release or for a later one.

A binary with a version older than the range also gets this offer, so a new extension version can replace an old managed binary.

The next step depends on the binary in use:

- **The managed binary.** With `prompt`, the notification `CDD vX.Y.Z is available.` shows the actions `Update` and `Skip this version`. With `auto`, the extension installs the update with no question. The update downloads the archive for the platform of the extension host, checks its SHA-256, and runs `cdd version` on the new binary before it uses it. The new version goes into its own folder, and the extension deletes the older folders at the next start, except the folder that holds the binary in `cdd.binaryPath`. A window that is already open then uses the newest valid version.
- **A binary from `cdd.binaryPath` or `PATH`.** The extension never replaces it, also when `cdd.binaryPath` is a path in the storage folder of the extension. The notification tells you how to upgrade it, from the location of the binary: `brew upgrade cdd`, the cdd-lint install script, or `go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest`. For any other location, it gives the link to the [cdd-lint releases](https://github.com/jonasalessi/cdd-lint/releases).

If the check, the download or the installation fails, the current binary stays and the extension shows no error. The `CDD` Output Channel logs the reason.

## Platforms

A prebuilt binary exists only for macOS (x64, arm64), Linux (x64, arm64) and Windows (x64). On any other platform, install cdd-lint with `go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest`, then run `CDD: Select Binary`.
