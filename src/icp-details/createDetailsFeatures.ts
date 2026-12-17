import type * as vscode from "vscode";
import type { AnalysisStore } from "@app/analysis/AnalysisStore";
import { CddCodeLensProvider } from "@app/code-lens/CddCodeLensProvider";
import { DetailsVisibility } from "./DetailsVisibility";
import { IcpDetailsDecorations } from "./IcpDetailsDecorations";
import { IcpHoverProvider } from "./IcpHoverProvider";
import { registerToggleDetailsCommand } from "./toggleDetailsCommand";

export type DetailsFeatures = {
  decorations: IcpDetailsDecorations;
  disposables: vscode.Disposable[];
};

// The CodeLens, the line labels, the hover and the toggle share one visibility state.
export function createDetailsFeatures(store: AnalysisStore): DetailsFeatures {
  const visibility = new DetailsVisibility();
  const decorations = new IcpDetailsDecorations({ store, visibility });
  return {
    decorations,
    disposables: [
      new CddCodeLensProvider({ store, visibility }),
      decorations,
      new IcpHoverProvider(store),
      registerToggleDetailsCommand(visibility),
    ],
  };
}
