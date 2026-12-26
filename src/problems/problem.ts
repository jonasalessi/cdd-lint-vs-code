import { ProblemError } from "./ProblemError";

// What the user sees when the extension cannot do its work: what happened, why, and the next step.
export type Problem = {
  // An entry of docs/errors.md, or of the error reference of cdd. It never changes its meaning.
  code: string;
  title: string;
  message: string;
  hint: string;
  docsUrl: string;
};

export type ProblemDefinition<Facts extends unknown[]> = {
  code: string;
  title: string;
  message: (...facts: Facts) => string;
  hint: string;
};

const errorReferenceUrl =
  "https://github.com/jonasalessi/cdd-lint-vs-code/blob/main/docs/errors.md";

// `of` gives the problem with the facts of one case, and `error` gives it as an error to throw.
export function defineProblem<Facts extends unknown[]>(definition: ProblemDefinition<Facts>) {
  const { code, title, hint } = definition;
  const docsUrl = `${errorReferenceUrl}#${code.toLowerCase()}`;
  const of = (...facts: Facts): Problem => ({
    code,
    title,
    message: definition.message(...facts),
    hint,
    docsUrl,
  });
  return { code, title, hint, of, error: (...facts: Facts) => new ProblemError(of(...facts)) };
}
