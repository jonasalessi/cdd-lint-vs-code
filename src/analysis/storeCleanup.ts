import * as vscode from "vscode";
import type { AnalysisStore } from "./AnalysisStore";

// A deleted or renamed file loses its record.
export function storeCleanupSubscriptions(store: AnalysisStore): vscode.Disposable[] {
  return [
    vscode.workspace.onDidDeleteFiles((event) => {
      for (const uri of event.files) {
        store.delete(uri.toString());
      }
    }),
    vscode.workspace.onDidRenameFiles((event) => {
      for (const file of event.files) {
        store.delete(file.oldUri.toString());
      }
    }),
  ];
}
