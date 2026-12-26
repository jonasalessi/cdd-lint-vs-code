import { downloadFailed } from "@app/problems/installProblems";

const connectionErrorCodes = [
  "ECONNRESET",
  "ETIMEDOUT",
  "EPIPE",
  "ENETDOWN",
  "ENETUNREACH",
  "ERR_STREAM_PREMATURE_CLOSE",
];

// A connection that ends during the body is a problem of the download. Another error, such as a
// full disk, stays as it is.
export function downloadErrorOf(error: unknown): unknown {
  const code = (error as NodeJS.ErrnoException | undefined)?.code ?? "";
  return error instanceof Error && connectionErrorCodes.includes(code)
    ? downloadFailed.error(`The connection ended during the download: ${error.message}.`)
    : error;
}
