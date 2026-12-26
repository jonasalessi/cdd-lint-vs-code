import { describe, expect, it } from "vitest";
import { downloadFailed } from "@app/problems/installProblems";
import { downloadErrorOf } from "./downloadError";

function errorWithCode(code: string): Error {
  return Object.assign(new Error(code), { code });
}

describe("downloadErrorOf", () => {
  it.each(["ECONNRESET", "ERR_STREAM_PREMATURE_CLOSE"])("gives X4001 for %s", (code) => {
    expect(downloadErrorOf(errorWithCode(code))).toMatchObject({
      problem: downloadFailed.of(`The connection ended during the download: ${code}.`),
    });
  });

  it("keeps the error of a full disk, which is no problem of the connection", () => {
    const error = errorWithCode("ENOSPC");

    expect(downloadErrorOf(error)).toBe(error);
  });
});
