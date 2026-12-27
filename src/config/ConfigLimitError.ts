// A configuration that would keep the extension host busy for too long. The user sees the message
// as the reason, so its text form has no error name.
export class ConfigLimitError extends Error {
  override toString(): string {
    return this.message;
  }
}
