# Error reference

Each problem that the extension reports has a stable code. The reason, the next step and the code appear in these places:

- **Notification:** the reason, the next step and the code. `Learn More` opens the entry of the code on this page.
- **Language status:** the next step and the code, below the text of the status.
- **`CDD` Output Channel:** the complete error of a failed analysis, a failed update or a failed update check. Run `CDD: Show Output` to open it.

```text
[X3001] Analysis took too long: The run took more than 10 seconds.

  Hint: Split the file, or add it to `exclude` in cdd.config.yaml if it is generated.
  Reference: https://github.com/jonasalessi/cdd-lint-vs-code/blob/main/docs/errors.md#x3001
```

A code that starts with `X` is a problem of the extension, and is on this page. A code that starts with `E` comes from `cdd`. The extension shows the text of `cdd` for it, and `Learn More` opens the [error reference of cdd-lint](https://github.com/jonasalessi/cdd-lint/blob/main/docs/errors.md).

| Codes             | Group         |
| ----------------- | ------------- |
| `X1001` - `X1004` | Configuration |
| `X2001` - `X2005` | Binary        |
| `X3001` - `X3009` | Analysis      |
| `X4001` - `X4005` | Installation  |
| `X5001`           | Update        |

## Configuration

### X1001

**Configuration file is not valid**

- **Cause:** `cdd.config.yaml` is not valid YAML, has a `reporter` key that `cdd` does not accept, is larger than 64 KiB, has more than 20 YAML aliases (`*name`), has an alias as a key at the top level or in `reporter`, or cannot be read. The message has the reason and, for a YAML error, the line.
- **Fix:** select `Open Configuration`, correct the file and save it. The extension then analyzes the visible files again. If the file is too large, shorten it, for example by removing comments or by replacing many patterns with one. If it has too many aliases, or an alias as a key, replace them with their values. These limits are of the extension, not of `cdd`: a file above them can block VS Code while the extension reads it, and an alias as a key can hide `reporter.outputFile`.

### X1002

**reporter.outputFile is not supported in the editor**

- **Cause:** `cdd.config.yaml` sets `reporter.outputFile`, so `cdd` writes the report to a file and the extension cannot read it.
- **Fix:** remove `reporter.outputFile` from the file.

### X1003

**No workspace folder for the configuration**

- **Cause:** you ran `CDD: Create Configuration` with no folder open, or with several workspace folders and no file of one of them in the active editor.
- **Fix:** open a file of the workspace folder that needs the configuration, then run the command again.

### X1004

**Configuration file exists already**

- **Cause:** you ran `CDD: Create Configuration`, and the root of the workspace folder already has a `cdd.config.yaml`. The extension does not replace it.
- **Fix:** select `Open Configuration` and change the file. To start again, delete the file, then run the command.

## Binary

[The cdd binary](cdd-binary.md) tells how the extension finds, installs and updates the binary.

### X2001

**CDD binary not found**

- **Cause:** the extension found no valid `cdd` binary, and no managed binary is installed.
- **Fix:** run `CDD: Install Managed Binary`, or run `CDD: Select Binary`.

### X2002

**CDD binary is not valid**

- **Cause:** the file in `cdd.binaryPath`, or the file that you selected, does not exist, cannot be executed, is not `cdd`, does not answer in time, or writes a report that the extension cannot read. The message has the reason.
- **Fix:** run `CDD: Select Binary`, or clear `cdd.binaryPath` to use automatic discovery.

### X2003

**CDD binary is too old**

- **Cause:** the `cdd` found is earlier than the first version that the extension supports.
- **Fix:** update `cdd`, for example with `brew upgrade cdd`, or run `CDD: Install Managed Binary`. If `cdd.binaryPath` is set, update that binary or change the setting.

### X2004

**CDD binary is too new**

- **Cause:** the extension cannot read the report of this `cdd` release.
- **Fix:** run `CDD: Install Managed Binary`, select another binary, or update the extension.

### X2005

**No prebuilt CDD binary for this platform**

- **Cause:** cdd-lint has no release archive for your operating system and architecture.
- **Fix:** install it with `go install github.com/jonasalessi/cdd-lint/cmd/cdd@latest`, then run `CDD: Select Binary`.

## Analysis

### X3001

**Analysis took too long**

- **Cause:** the run took more than 10 seconds, and the extension stopped it.
- **Fix:** split the file, or add it to `exclude` in `cdd.config.yaml` if it is generated.

### X3002

**Report is too large**

- **Cause:** the report of `cdd` is larger than 64 MiB.
- **Fix:** split the file, or add it to `exclude` in `cdd.config.yaml` if it is generated.

### X3003

**CDD binary did not start**

- **Cause:** the operating system did not start the binary. For example, it was deleted or lost its execute permission after the extension found it.
- **Fix:** check the file at the path in the message, or run `CDD: Select Binary`. The extension searches for the binary again at the next analysis.

### X3004

**cdd gave no readable result**

- **Cause:** `cdd` ended with no report and no error document that the extension can read. For example, it crashed.
- **Fix:** run `CDD: Show Output` and read the output of `cdd`. Report a crash to [cdd-lint](https://github.com/jonasalessi/cdd-lint/issues).

### X3005

**Timeout of the configuration elapsed**

- **Cause:** the `timeout` in `cdd.config.yaml` elapsed before the analysis was complete, so the report is not complete.
- **Fix:** increase `timeout` in `cdd.config.yaml`.

### X3006

**cdd reported a failure**

- **Cause:** `cdd` failed with a message that has no code in its own error reference.
- **Fix:** read the message, and run `CDD: Show Output` for the output of `cdd`.

### X3007

**Unexpected error in the extension**

- **Cause:** a step of the extension failed, not the run of `cdd`.
- **Fix:** run `CDD: Analyze Current File`. If the error stays, [report it](https://github.com/jonasalessi/cdd-lint-vs-code/issues) with the text of the `CDD` Output Channel.

### X3008

**Path has a comma**

- **Cause:** `cdd` splits its path arguments on commas, and a folder between the `cdd.config.yaml` and the file has a comma in its name. A file with a comma in its own name has the status `CDD: file not supported`, with no code.
- **Fix:** remove the comma from the name.

### X3009

**cdd did not measure the file**

- **Cause:** `cdd` gave a warning for the file and no scores, for example for a syntax error. The status shows the warning.
- **Fix:** correct the file, then save it.

## Installation

A failed installation or update changes nothing: the binary that you had stays.

### X4001

**Download failed**

- **Cause:** github.com did not answer, answered with an error, or sent the download to a host that is not allowed. The message has the reason.
- **Fix:** check your connection to github.com and the proxy settings of VS Code, then select `Retry`.

### X4002

**Checksum of the download is wrong**

- **Cause:** the archive is not the one that cdd-lint released. The extension did not extract it.
- **Fix:** select `Retry`. If it happens again, a proxy or another program changes the download.

### X4003

**Archive is not valid**

- **Cause:** the archive does not have exactly one `cdd` binary, or its entry is not a regular file.
- **Fix:** report it to [cdd-lint](https://github.com/jonasalessi/cdd-lint/issues), and install `cdd` in another way.

### X4004

**Downloaded binary does not run**

- **Cause:** the archive was correct, but `cdd version` failed. For example, security software can block the file.
- **Fix:** check that your security software does not block the file, then select `Retry`.

### X4005

**Installation failed**

- **Cause:** the file system gave an error, such as a full disk or a missing permission. The message has the reason.
- **Fix:** check the free space and that you can write to the storage folder of VS Code, then select `Retry`.

## Update

### X5001

**Update check failed**

- **Cause:** the daily check for a newer cdd-lint release failed. The extension only logs this error, because the current binary still works.
- **Fix:** check your connection to github.com. To stop the check, see [The cdd binary](cdd-binary.md).
