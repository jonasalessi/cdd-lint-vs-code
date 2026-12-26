import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

const adapterFiles = [
  "src/extension.ts",
  "src/registerCommands.ts",
  "src/binary/binaryPathSetting.ts",
  "src/status/createNotifications.ts",
  "src/status/notificationUi.ts",
  "src/icp-details/createDetailsFeatures.ts",
  "src/logging/logger.ts",
  "src/binary/selectBinaryCommand.ts",
  "src/install/installBinaryCommand.ts",
  "src/config/configWatcher.ts",
  "src/config/createConfigCommand.ts",
  "src/analysis/AnalysisScheduler.ts",
  "src/analysis/openDocuments.ts",
  "src/analysis/reanalysisTriggers.ts",
  "src/analysis/storeCleanup.ts",
  "src/analysis/analyzeCurrentFileCommand.ts",
  "src/code-lens/CddCodeLensProvider.ts",
  "src/diagnostics/CddDiagnostics.ts",
  "src/icp-details/IcpDetailsDecorations.ts",
  "src/icp-details/IcpHoverProvider.ts",
  "src/icp-details/toggleDetailsCommand.ts",
  "src/markdown/markdownOfLines.ts",
  "src/status/CddStatusItem.ts",
  "src/status/statusItemView.ts",
  "src/update/createUpdateFlow.ts",
  "src/update/maintainManagedBinary.ts",
];

const vscodeImportMessage = "Only the adapter files of plan section 4.3 import vscode.";

const parentImportPatterns = [
  {
    group: ["../*"],
    message: "Import a file of another feature folder with @app/<feature>/<file>.",
  },
];

export default tseslint.config(
  {
    ignores: [
      "dist/",
      "out/",
      "node_modules/",
      ".vscode-test/",
      ".cdd-bin/",
      "e2e/workspace/",
      "contract/fixtures/",
    ],
  },
  js.configs.recommended,
  {
    files: ["**/*.ts"],
    extends: [tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
  },
  {
    files: ["**/*.mjs"],
    languageOptions: { globals: globals.node },
  },
  {
    rules: { "max-params": ["error", 4] },
  },
  {
    files: ["src/**/*.ts", "contract/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: parentImportPatterns }],
    },
  },
  {
    files: ["src/**/*.ts", "contract/**/*.ts"],
    ignores: adapterFiles,
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [{ name: "vscode", message: vscodeImportMessage }],
          patterns: parentImportPatterns,
        },
      ],
    },
  },
);
