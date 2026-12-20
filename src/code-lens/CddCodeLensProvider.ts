import * as vscode from "vscode";
import type { AnalysisStore } from "@app/analysis/AnalysisStore";
import { supportedDocumentSelectors } from "@app/analysis/isSupportedDocument";
import type { DetailsVisibility } from "@app/icp-details/DetailsVisibility";
import { toggleDetailsCommandId } from "@app/icp-details/toggleDetailsCommand";
import { buildLenses } from "./buildLenses";
import type { UnitLens } from "./unitLenses";

export type LensSources = {
  store: AnalysisStore;
  visibility: DetailsVisibility;
};

const showCodeLensSetting = "cdd.showCodeLens";

export class CddCodeLensProvider implements vscode.CodeLensProvider, vscode.Disposable {
  private readonly changeEmitter = new vscode.EventEmitter<void>();
  readonly onDidChangeCodeLenses = this.changeEmitter.event;
  private readonly subscriptions: vscode.Disposable;

  constructor(private readonly sources: LensSources) {
    this.subscriptions = vscode.Disposable.from(
      this.changeEmitter,
      vscode.languages.registerCodeLensProvider(supportedDocumentSelectors, this),
      sources.store.onDidChange(() => this.changeEmitter.fire()),
      sources.visibility.onDidChange(() => this.changeEmitter.fire()),
      vscode.workspace.onDidChangeConfiguration((event) => this.handleConfigurationChange(event)),
    );
  }

  dispose(): void {
    this.subscriptions.dispose();
  }

  provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
    const uri = document.uri.toString();
    const lenses = buildLenses({
      record: this.sources.store.get(uri),
      languageId: document.languageId,
      lineCount: document.lineCount,
      lineTextAt: (line) => document.lineAt(line).text,
      showCodeLens: readShowCodeLensSetting(),
      areDetailsShown: this.sources.visibility.isShown(uri),
    });
    return lenses.flatMap((lens) => [toScoreLens(lens), ...toToggleLenses(lens, uri)]);
  }

  private handleConfigurationChange(event: vscode.ConfigurationChangeEvent): void {
    if (event.affectsConfiguration(showCodeLensSetting)) {
      this.changeEmitter.fire();
    }
  }
}

function readShowCodeLensSetting(): boolean {
  return vscode.workspace.getConfiguration().get<boolean>(showCodeLensSetting, true);
}

function rangeOf(lens: UnitLens): vscode.Range {
  return new vscode.Range(lens.line, 0, lens.line, 0);
}

// VS Code shows a lens that has an empty command ID as text that the user cannot click.
function toScoreLens(lens: UnitLens): vscode.CodeLens {
  return new vscode.CodeLens(rangeOf(lens), {
    title: lens.scoreTitle,
    command: "",
    tooltip: lens.tooltipLines.join("\n"),
  });
}

function toToggleLenses(lens: UnitLens, uri: string): vscode.CodeLens[] {
  const { toggleTitle } = lens;
  if (toggleTitle === undefined) {
    return [];
  }
  const command = { title: toggleTitle, command: toggleDetailsCommandId, arguments: [uri] };
  return [new vscode.CodeLens(rangeOf(lens), command)];
}
