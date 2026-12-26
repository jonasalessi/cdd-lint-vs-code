import type { Problem } from "./problem";

export const learnMoreAction = "Learn More";

const messageLengthLimit = 300;

// The message can quote a file of the project or the output of a program. VS Code shows
// [text](link) in a notification as a link, so such a text must not be able to add one.
export function plainText(text: string): string {
  const oneLine = text.replaceAll("](", "] (").replace(/\s+/g, " ").trim();
  return oneLine.length > messageLengthLimit ? `${oneLine.slice(0, messageLengthLimit)}…` : oneLine;
}

// One line for a notification: why, the next step and the code.
export function noticeTextOf({ message, hint, code }: Problem): string {
  return `${asSentence(plainText(message))} ${plainText(hint)} (${plainText(code)})`;
}

export function statusDetailOf({ hint, code }: Pick<Problem, "hint" | "code">): string {
  return `${plainText(hint)} (${plainText(code)})`;
}

// The form of an error of cdd on stderr, with the complete message, for the Output Channel.
export function logTextOf({ code, title, message, hint, docsUrl }: Problem): string {
  return `[${code}] ${title}: ${message}\n\n  Hint: ${hint}\n  Reference: ${docsUrl}`;
}

function asSentence(text: string): string {
  return /[.!?…]$/.test(text) ? text : `${text}.`;
}
