import * as vscode from "vscode";
import type { DocumentState } from "./documentState";
import { isSupportedDocument } from "./isSupportedDocument";

export type DocumentLocation = {
  documentPath: string;
  workspaceFolderPath: string;
};

const closedDocument: DocumentState = {
  isOpen: false,
  isSupported: false,
  isClean: false,
  version: -1,
};

export function documentStateOf(uri: string): DocumentState {
  const document = vscode.workspace.textDocuments.find(
    (openDocument) => !openDocument.isClosed && uriOf(openDocument) === uri,
  );
  if (document === undefined) {
    return closedDocument;
  }
  const filePath = document.uri.fsPath;
  const workspaceFolderPath = workspaceFolderPathOf(document.uri);
  return {
    isOpen: true,
    isSupported: isSupportedDocument({
      scheme: document.uri.scheme,
      filePath,
      workspaceFolderPath,
    }),
    isClean: !document.isDirty,
    version: document.version,
  };
}

export function documentLocationOf(uri: string): DocumentLocation | undefined {
  const documentUri = vscode.Uri.parse(uri);
  const workspaceFolderPath = workspaceFolderPathOf(documentUri);
  return workspaceFolderPath === undefined
    ? undefined
    : { documentPath: documentUri.fsPath, workspaceFolderPath };
}

export function visibleDocumentUris(): string[] {
  return vscode.window.visibleTextEditors.map((editor) => uriOf(editor.document));
}

export function uriOf(document: vscode.TextDocument): string {
  return document.uri.toString();
}

function workspaceFolderPathOf(uri: vscode.Uri): string | undefined {
  return vscode.workspace.getWorkspaceFolder(uri)?.uri.fsPath;
}
