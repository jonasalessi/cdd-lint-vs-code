import type { Problem } from "@app/problems/problem";
import { cddFailed } from "@app/problems/runProblems";
import type { RunFailure } from "./runFailure";

const cddRepositoryUrl = "https://github.com/jonasalessi/cdd-lint/";

// cdd explains its failure better than the extension can, so its texts win. A failure outside the
// error reference of cdd has only a message.
export function problemOfFailure(failure: RunFailure): Problem {
  const { code, title, message, hint, docs_url: docsUrl } = failure;
  const fallback = cddFailed.of(message);
  return {
    code: code ?? fallback.code,
    title: title ?? fallback.title,
    message,
    hint: hint ?? fallback.hint,
    // The user can open this link, so it must go to the documentation of cdd.
    docsUrl: docsUrl?.startsWith(cddRepositoryUrl) ? docsUrl : fallback.docsUrl,
  };
}
