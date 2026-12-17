import * as vscode from "vscode";
import { documentStateOf } from "@app/analysis/openDocuments";
import type { AnalysisStore } from "@app/analysis/AnalysisStore";
import { supportedDocumentSelectors } from "@app/analysis/isSupportedDocument";
import type { RequestQueue } from "@app/analysis/requestQueue";
import { showStatus } from "./statusItemView";
import { statusText } from "./statusText";
import type { StatusText } from "./statusValues";

export type StatusSources = {
  store: AnalysisStore;
  queue: RequestQueue;
};

export class CddStatusItem implements vscode.Disposable {
  private readonly item = vscode.languages.createLanguageStatusItem(
    "cdd.status",
    supportedDocumentSelectors,
  );
  private readonly subscriptions: vscode.Disposable;

  constructor(private readonly sources: StatusSources) {
    this.item.name = "CDD";
    this.subscriptions = vscode.Disposable.from(
      this.item,
      sources.store.onDidChange(() => this.update()),
      sources.queue.onDidChangeActivity(() => this.update()),
      vscode.window.onDidChangeActiveTextEditor(() => this.update()),
      // This event also fires when the dirty state of a document changes.
      vscode.workspace.onDidChangeTextDocument(() => this.update()),
    );
    this.update();
  }

  dispose(): void {
    this.subscriptions.dispose();
  }

  private update(): void {
    const editor = vscode.window.activeTextEditor;
    if (editor !== undefined) {
      showStatus(this.item, this.statusOf(editor.document.uri.toString()));
    }
  }

  private statusOf(uri: string): StatusText {
    const documentState = documentStateOf(uri);
    return statusText({
      isSupported: documentState.isSupported,
      isPipelineActive: this.sources.queue.isActive(uri),
      isDirty: !documentState.isClean,
      record: this.sources.store.get(uri),
    });
  }
}
