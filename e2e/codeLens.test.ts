import * as assert from "node:assert/strict";
import * as vscode from "vscode";
import {
  fakeUnit,
  installFakeCdd,
  readRuns,
  reportOf,
  resetCallLog,
  runOf,
  setFakeResponse,
  uninstallFakeCdd,
  waitForRuns,
} from "./helpers/fakeCdd";
import {
  scoreLensesOf,
  setShowCodeLens,
  shownScoresOf,
  toggleLensesOf,
  waitForShownScores,
  type ShownScore,
} from "./helpers/codeLens";
import { cddDiagnosticsOf } from "./helpers/diagnostics";
import { settle } from "./helpers/waitFor";
import {
  activateExtension,
  closeActiveEditor,
  closeAllEditors,
  deleteLines,
  insertText,
  openWorkspaceFile,
  rememberFile,
  workspacePath,
} from "./helpers/workspace";

const sampleRun = runOf("sample.ts");

const orderUnit = fakeUnit("Order", 1);
const isPaidUnit = fakeUnit("isPaid", 7, {
  kind: "func",
  total: 16,
  status: "violation",
  items: [
    { id: "conditional_branch", count: 3, points: 1, subtotal: 3 },
    { id: "contextual_coupling", count: 13, points: 1, subtotal: 13 },
    { id: "loop", count: 0, points: 1, subtotal: 0 },
  ],
});

const sampleScores: ShownScore[] = [
  { line: 0, title: "ICP: 4 / 10" },
  { line: 6, title: "$(warning) ICP: 16 / 10 (over by 6)" },
];

const pointsInMethods = {
  item: "loop",
  path: "methods.go",
  col: 2,
  end_col: 3,
  count: 1,
  points: 1,
};
const pointsOnLine = (line: number) => ({ ...pointsInMethods, line, end_line: line });

// The two functions of with-config/methods.go are one unit, and its method belongs to another.
const methodsReport = reportOf("methods.go", [
  fakeUnit("methods.go (outside types)", 3, {
    kind: "outside_types",
    occurrences: [pointsOnLine(4), pointsOnLine(11)],
  }),
  fakeUnit("Order", 3, {
    kind: "struct",
    files: ["order.go", "methods.go"],
    occurrences: [pointsOnLine(19)],
  }),
]);

// Opens with-config/sample.ts and waits for the scores of the response that `setup` sets.
async function openSampleWithScores(): Promise<vscode.TextEditor> {
  const editor = await openWorkspaceFile("with-config", "sample.ts");
  await waitForRuns(1);
  await waitForShownScores(editor.document, sampleScores);
  return editor;
}

suite("CodeLens", () => {
  suiteSetup(async () => {
    await activateExtension();
    await closeAllEditors();
    await installFakeCdd();
  });

  suiteTeardown(async () => {
    await closeAllEditors();
    await uninstallFakeCdd();
  });

  setup(async () => {
    await closeAllEditors();
    setFakeResponse({ stdout: reportOf("sample.ts", [orderUnit, isPaidUnit]) });
    resetCallLog();
  });

  teardown(closeAllEditors);

  test("the titles and lines are equal to the response of the fake binary", async () => {
    const editor = await openSampleWithScores();

    assert.deepEqual(await shownScoresOf(editor.document), sampleScores);
  });

  // vscode.executeCodeLensProvider does not return the tooltip of a lens that has no command ID.
  // The unit tests of buildLenses cover the tooltip lines.
  test("a score lens is text that the user cannot click", async () => {
    const editor = await openSampleWithScores();

    const isPaidScore = (await scoreLensesOf(editor.document))[1];

    assert.equal(isPaidScore?.command?.command, "");
  });

  test("each score has a toggle lens on its line, with the URI of the document", async () => {
    const editor = await openSampleWithScores();

    const toggles = await toggleLensesOf(editor.document);

    assert.deepEqual(
      toggles.map((lens) => [lens.range.start.line, lens.command?.title]),
      [
        [0, "Show ICP Details"],
        [6, "Show ICP Details"],
      ],
    );
    assert.deepEqual(toggles[0]?.command?.arguments, [editor.document.uri.toString()]);
  });

  test("after a line is added above a unit, the score is one line lower", async () => {
    const editor = await openSampleWithScores();

    await insertText(editor, 0, "// added above\n");

    await waitForShownScores(editor.document, [
      { line: 1, title: "ICP: 4 / 10" },
      { line: 7, title: "$(warning) ICP: 16 / 10 (over by 6)" },
    ]);
  });

  test("after a save with a new response, the titles change", async () => {
    const restoreSample = rememberFile(workspacePath("with-config", "sample.ts"));
    try {
      const editor = await openSampleWithScores();
      const savedUnit = fakeUnit("Order", 2, { total: 12, status: "violation" });
      setFakeResponse({ stdout: reportOf("sample.ts", [savedUnit]) });
      await insertText(editor, 0, "// saved\n");

      await editor.document.save();

      await waitForRuns(2);
      await waitForShownScores(editor.document, [
        { line: 1, title: "$(warning) ICP: 12 / 10 (over by 2)" },
      ]);
      await closeActiveEditor();
    } finally {
      restoreSample();
    }
  });

  test("a unit at its limit has a marked score and no diagnostic", async () => {
    const atLimitUnit = fakeUnit("Order", 1, { total: 10, status: "at_limit" });
    setFakeResponse({ stdout: reportOf("sample.ts", [atLimitUnit]) });
    const editor = await openWorkspaceFile("with-config", "sample.ts");
    await waitForRuns(1);

    await waitForShownScores(editor.document, [{ line: 0, title: "ICP: 10 / 10 (at limit)" }]);
    assert.deepEqual(cddDiagnosticsOf(editor.document.uri), []);
  });

  test("each function of a group has its own label, which moves with the text", async () => {
    setFakeResponse({ stdout: methodsReport });
    const labelsFrom = (first: number): ShownScore[] => [
      { line: first, title: "1 ICP here · functions outside types: 4 / 10" },
      { line: first + 7, title: "1 ICP here · functions outside types: 4 / 10" },
      { line: first + 14, title: "1 ICP here · Order: 4 / 10" },
    ];

    const editor = await openWorkspaceFile("with-config", "methods.go");
    await waitForRuns(1);
    await waitForShownScores(editor.document, labelsFrom(2));
    const toggles = await toggleLensesOf(editor.document);
    await insertText(editor, 0, "// added above\n");

    await waitForShownScores(editor.document, labelsFrom(3));
    assert.deepEqual(
      toggles.map((lens) => lens.range.start.line),
      [2, 16],
    );
  });

  test("after the first function of a group is deleted, the label of the second stays", async () => {
    setFakeResponse({ stdout: methodsReport });
    const groupLabel = "1 ICP here · functions outside types: 4 / 10";
    const orderLabel = "1 ICP here · Order: 4 / 10";
    const editor = await openWorkspaceFile("with-config", "methods.go");
    await waitForRuns(1);
    await waitForShownScores(editor.document, [
      { line: 2, title: groupLabel },
      { line: 9, title: groupLabel },
      { line: 16, title: orderLabel },
    ]);

    await deleteLines(editor, 2, 9);

    await waitForShownScores(editor.document, [
      { line: 2, title: groupLabel },
      { line: 9, title: orderLabel },
    ]);
  });

  test("with cdd.showCodeLens false, the provider returns no lenses", async () => {
    const editor = await openSampleWithScores();
    try {
      await setShowCodeLens(false);

      await waitForShownScores(editor.document, []);
      assert.deepEqual(await toggleLensesOf(editor.document), []);
    } finally {
      await setShowCodeLens(undefined);
    }
    await waitForShownScores(editor.document, sampleScores);
    await settle();
    assert.deepEqual(readRuns(), [sampleRun]);
  });

  test("the call log shows no new run after a lens request", async () => {
    const editor = await openSampleWithScores();
    await settle();
    assert.deepEqual(readRuns(), [sampleRun]);

    await shownScoresOf(editor.document);
    await shownScoresOf(editor.document);

    await settle();
    assert.deepEqual(readRuns(), [sampleRun]);
  });
});
