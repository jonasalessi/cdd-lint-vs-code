import * as vscode from "vscode";
import type { ContentChange } from "./contentChange";
import { uriOf, visibleDocumentUris } from "./openDocuments";
import { reanalysisSubscriptions } from "./reanalysisTriggers";
import type { SchedulerDependencies } from "./schedulerDependencies";
import { storeCleanupSubscriptions } from "./storeCleanup";
import { documentsToAnalyzeOnVisibilityChange } from "./triggerRules";

export class AnalysisScheduler implements vscode.Disposable {
  private visibleUris: ReadonlySet<string> = new Set();
  private readonly subscriptions: vscode.Disposable;

  constructor(private readonly dependencies: SchedulerDependencies) {
    this.subscriptions = vscode.Disposable.from(
      ...this.documentSubscriptions(),
      ...storeCleanupSubscriptions(dependencies.store),
      ...reanalysisSubscriptions(dependencies),
    );
    this.requestDocumentsThatEnteredView();
  }

  dispose(): void {
    this.subscriptions.dispose();
  }

  private documentSubscriptions(): vscode.Disposable[] {
    const { queue, store } = this.dependencies;
    return [
      vscode.workspace.onDidSaveTextDocument((document) => queue.request(uriOf(document))),
      vscode.workspace.onDidOpenTextDocument((document) =>
        this.requestWhenVisible(uriOf(document)),
      ),
      vscode.window.onDidChangeVisibleTextEditors(() => this.requestDocumentsThatEnteredView()),
      vscode.workspace.onDidChangeTextDocument((event) => this.handleChange(event)),
      vscode.workspace.onDidCloseTextDocument((document) => {
        queue.cancel(uriOf(document));
        store.delete(uriOf(document));
      }),
    ];
  }

  // A change of the language mode closes and opens a document whose editor stays in view.
  private requestWhenVisible(uri: string): void {
    if (visibleDocumentUris().includes(uri)) {
      this.dependencies.queue.request(uri);
    }
  }

  private requestDocumentsThatEnteredView(): void {
    const { store, queue } = this.dependencies;
    const visibleUris = visibleDocumentUris();
    const urisToAnalyze = documentsToAnalyzeOnVisibilityChange({
      previousUris: this.visibleUris,
      visibleUris,
      hasRecord: (uri) => store.has(uri),
    });
    this.visibleUris = new Set(visibleUris);
    for (const uri of urisToAnalyze) {
      queue.request(uri);
    }
  }

  private handleChange(event: vscode.TextDocumentChangeEvent): void {
    const uri = uriOf(event.document);
    const changes: ContentChange[] = event.contentChanges.map(({ range, text }) => ({
      start: { line: range.start.line, character: range.start.character },
      end: { line: range.end.line, character: range.end.character },
      text,
    }));
    this.dependencies.store.applyContentChanges(uri, changes);
    this.dependencies.queue.request(uri);
  }
}
