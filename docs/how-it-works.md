# How CDD Lint works

The `cdd` binary calculates all scores. The extension runs the binary for one file and shows the result. It does not change your source files, your CDD configuration or your CDD report files. Back to the [README](../README.md).

## When the scores update

The extension analyzes the saved content of a file. These events start an analysis:

- You open a supported file, or the file becomes visible in an editor, and the file has no result yet.
- You change the language mode of a visible file.
- You save the file.
- You undo your changes back to the saved content, or VS Code reloads the file from disk.
- You run `CDD: Analyze Current File`.

These events start a new analysis of each visible file:

- A `cdd.config.yaml` file is created, changed or deleted.
- The `cdd.binaryPath` setting changes.
- An installation of the managed binary completes.

At most four files are analyzed at the same time, for example after you save many files. The others show `CDD: analyzing` until their turn.

Typing does not start an analysis. While a file has unsaved changes, the scores stay and move with the lines that you add or remove. Their tooltip then says that the score is from the last saved version. Save the file to update the scores.

The ICP details are different: they hide while a file has unsaved changes, because an edit moves the constructs. Save the file to show them again.

## Where the results appear

### Editor: the score of each code unit

One CodeLens line above each code unit, for example `ICP: 4 / 10 | Show ICP Details`. The tooltip of the score shows the items of the score.

- A code unit at its limit shows `(at limit)` after its score. It passes, so it has no diagnostic.
- A code unit over its limit shows a warning icon and the excess, `⚠ ICP: 12 / 10 (over by 2)`, on each of its CodeLenses, in every language.
- A code unit with an ICP of 0 has no CodeLens.
- A code unit declared in another file, for example a Go type whose methods are in this file, has no declaration here. In a Go file, each of its methods that adds points has a CodeLens, `4 ICP here · collector: 25 / 25 (at limit)`: the points of the method, then the score of the whole unit. The diagnostic of the unit shows only in the file that declares it.
- A Go type can be declared in a file that cdd does not measure, for example an excluded or a generated file. Only its methods that add points have a CodeLens, `1 ICP here · Order: 2 / 7`, and the diagnostic of the unit is on the first method of the type. When that method is in a file whose methods add no points, it has the CodeLens `Order · ICP: 2 / 7`.
- The code of a Go file that belongs to no type, its functions, is one code unit. Each function that adds points has a CodeLens, `2 ICP here · functions outside types: 5 / 25`. In a file of another language, this unit has one CodeLens, `functions outside types · ICP: 5 / 25`.
- A Go type declared in this file keeps its CodeLens, and its methods that add points have one too.
- `Show ICP Details` is on the first CodeLens of a unit. A type that several functions name counts once, on the first of them, so the points of a function are not always what its removal saves.

### Editor: the ICP details

Click `Show ICP Details` next to a score, or run `CDD: Toggle ICP Details`. Each line that adds points then shows a label at its end, for example `+3 ICP · 1 conditional_branch, 2 logical_operator`. Click `Hide ICP Details` to hide the labels. The details are off by default, and you switch them on for one file at a time.

### Editor: the hover

Hover over a construct to see its item and its points, for example `logical_operator: +1 ICP`, and the score of its code unit. A construct of more than one line, for example a loop, shows this hover only on its first line.

### Problems panel

One diagnostic with the source `CDD` and the code `icp-limit` for each code unit that is over its limit. The severity is `Error` when cdd-lint reports the violation as blocking, and `Warning` in all other cases.

### Status bar

A CDD item in the language status. Open it with the `{}` icon. It shows the highest ICP score of the code units declared in the file, or the reason why the file has no result. For a problem, it also shows the next step and a code of the [error reference](errors.md).

### Output panel

The `CDD` Output Channel logs each run of the binary. It logs a failed analysis with its code, the next step and a link to the [error reference](errors.md).
