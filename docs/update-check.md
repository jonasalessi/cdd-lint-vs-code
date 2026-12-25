# Design note: update check for the managed binary

Issue: #2. Spec: the approved proposal comment on #2 (pull request 2 of 2). This note records how the extension meets that spec.

## Goal

The managed `cdd` binary does not stay on the pinned release forever. The extension finds out once a day if cdd-lint published a newer release. If the release is in the range that the extension supports, the extension offers the update, or installs it when the user selected that. A binary that the user installed (`cdd.binaryPath` or `PATH`) is never replaced; the extension tells the user how to upgrade it.

## Current state (after pull request 1)

- `src/binary/pinnedRelease.ts` pins `v0.4.0` with five assets. `src/binary/releaseAssetName.ts` builds an asset name from a version and a host.
- `src/binary/managedBinaryPath.ts` gives only `bin/<pinnedVersion>/cdd`. `src/binary/BinaryResolver.ts` tries this one path after `cdd` and `cdd-lint` on `PATH`.
- `src/install/installManagedBinary.ts` downloads, checks the SHA-256, extracts, runs `cdd version` on the staged binary, then renames the binary file into `bin/<pinnedVersion>/`. Right after that, `removeOtherVersions` deletes every other folder of `bin/`.
- `src/binary/parseCddVersion.ts` accepts `v0.2.0` or later.
- The README says that the extension does not check for updates.

## Scope

In:

- The setting `cdd.updates` (`"prompt"`, `"auto"`, `"off"`; default `"prompt"`; scope `machine`).
- The module `src/update/`: the latest release tag, the schedule, the decision, the checksums file, the flow.
- Changes to `src/binary/` and `src/install/`: more than one managed version, the folder-level atomic rename, the cleanup at the next start.
- README, CONTRIBUTING and CHANGELOG.

Out (later issues or never):

- The check of the build provenance (attestation), and a scheduled workflow that warns early about a new cdd-lint release.
- A platform-specific VSIX.
- A workaround for the macOS quarantine attribute. No managed binary has had this attribute so far.

## Design decisions

- **Supported range.** An update is offered only for a stable release in the range of `src/binary/supportedRange.ts`. A release out of this range can change the output that the extension reads, so a new extension release must move the range after the contract tests pass. A pre-release is never offered; `/releases/latest` does not return one.
- **The current version.** The flow compares the latest tag with the `cdd version` of the binary that `BinaryResolver` selects. A development build has no stable version, so the flow offers nothing for it.
- **Trust.** The SHA-256 of an update comes from `cdd_<version>_checksums.txt` of the same GitHub release. This proves that the archive is complete and not changed on the way (integrity). It does not prove who published the release (authenticity): a person who can publish a cdd-lint release can also publish its checksums file. The pinned release keeps its SHA-256 values in the extension.
- **More than one managed version.** `bin/` can hold the pinned version and an update. `BinaryResolver` tries the version folders from the newest to the oldest and uses the first valid one. With no version folder, it tries the pinned path, as before.
- **The extension-host tests** run with `ExtensionMode.Test`. In this mode the extension does not start the update check, so these tests never contact `github.com`.
- **The schedule** runs one time, when the extension activates. A window that stays open for days checks again at the next start.

## Requirements and acceptance cases

Each requirement has at least one unit test. The test name starts with `requirement N`.

| #   | Requirement                                                                                                                                                                                                                                                       | Acceptance case                                                                                                                                                                                                                          |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | When `cdd.updates` is not `"off"`, the extension reads the latest release tag from the `Location` header of `/releases/latest` at most once a day, and stores the result in `globalState`.                                                                        | A check at time T stores `{ checkedAt: T, latestTag }`. A second check before T + 24 h sends no request. A check after that sends one. With `"off"`, no request is sent.                                                                 |
| 2   | A tag that is not strict SemVer 2.0 is ignored.                                                                                                                                                                                                                   | The tags `v0.4`, `0.4.1`, `v0.4.01`, `v0.4.1-rc.1` and `latest` give no offer.                                                                                                                                                           |
| 3   | A newer version in the supported range shows `CDD vX.Y.Z is available.` with the actions `Update` and `Skip this version`. A version out of the range shows nothing.                                                                                              | Current `v0.4.0`, latest `v0.4.1`: one message with the two actions. Latest `v0.5.0`: no message.                                                                                                                                        |
| 4   | `Skip this version` stops the prompt until a later version is out.                                                                                                                                                                                                | After a skip of `v0.4.1`, a check with latest `v0.4.1` shows nothing, and a check with latest `v0.4.2` shows the message.                                                                                                                |
| 5   | The update checks the SHA-256 of the archive against the checksums file before it extracts the archive, and runs `cdd version` on the new binary before it switches to it.                                                                                        | A checksums file with another SHA-256 leaves `bin/` unchanged and runs no `cdd version` on a staged binary. A staged binary whose `cdd version` fails is not activated.                                                                  |
| 6   | The new `bin/v<version>/` folder appears only by an atomic rename. Two windows that update at the same time leave one working binary. An invalid binary in an existing version folder is replaced by an atomic rename of the file, and the folder is not removed. | Two installations of one version that run at the same time both report `installed`, and `bin/` holds one `v<version>/cdd` and no staging folder.                                                                                         |
| 7   | A failed download, a failed check or no network keeps the current binary and shows no error.                                                                                                                                                                      | A `404` for the checksums file, a request error for `/releases/latest`, and a wrong SHA-256 each leave `bin/` unchanged and call no message function.                                                                                    |
| 8   | The archive matches the platform and the architecture of the extension host (the remote machine on Remote-SSH, WSL and dev containers).                                                                                                                           | A flow on `linux`/`arm64` requests `cdd_0.4.1_linux_arm64.tar.gz`.                                                                                                                                                                       |
| 9   | Old version folders are deleted at the next start, not right after the switch.                                                                                                                                                                                    | After an update to `v0.4.1`, `bin/v0.4.0/` still exists. The cleanup at activation then deletes it and keeps `bin/v0.4.1/`.                                                                                                              |
| 10  | A binary from `cdd.binaryPath` or `PATH` is never replaced. The message names `brew upgrade cdd`, the install script or `go install`, as the location of the binary shows.                                                                                        | A binary in `/opt/homebrew/bin` gives a message with `brew upgrade cdd` and only the action `Skip this version`, and no download starts. A binary in `~/.local/bin` names the install script, a binary in `~/go/bin` names `go install`. |
