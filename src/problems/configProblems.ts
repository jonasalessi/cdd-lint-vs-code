import { defineProblem } from "./problem";

export const configNotValid = defineProblem({
  code: "X1001",
  title: "Configuration file is not valid",
  message: (fileName: string, reason: string) => `${fileName}: ${reason}`,
  hint: "Correct the file, then save it.",
});

export const noWorkspaceFolder = defineProblem({
  code: "X1003",
  title: "No workspace folder for the configuration",
  message: () =>
    "The extension does not know in which workspace folder to create the configuration.",
  hint: "Open a file of a workspace folder, then create the CDD configuration.",
});

export const configExists = defineProblem({
  code: "X1004",
  title: "Configuration file exists already",
  message: (configPath: string) => `The file ${configPath} exists already.`,
  hint: "Open the file and change it.",
});

export const outputFileConfigured = defineProblem({
  code: "X1002",
  title: "reporter.outputFile is not supported in the editor",
  message: (configPath: string) =>
    `CDD cannot analyze files in the editor while reporter.outputFile is set in ${configPath}.`,
  hint: "Remove reporter.outputFile from the file.",
});
