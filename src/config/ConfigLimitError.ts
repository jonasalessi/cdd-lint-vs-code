// A configuration that cdd can accept, but that is beyond a limit of the extension. The user sees
// the message as the reason, so its text form has no error name.
export class ConfigLimitError extends Error {
  override toString(): string {
    return this.message;
  }
}
