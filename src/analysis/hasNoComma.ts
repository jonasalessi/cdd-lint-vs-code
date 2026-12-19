// The CLI splits its path arguments on commas, and has no escape for one.
export function hasNoComma(path: string): boolean {
  return !path.includes(",");
}
