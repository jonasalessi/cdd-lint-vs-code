export type DocumentState = {
  isOpen: boolean;
  isSupported: boolean;
  isClean: boolean;
  version: number;
};

export type RequestResult = "scheduled" | "unsupported" | "dirty";

export function rejectionOf(state: DocumentState): Exclude<RequestResult, "scheduled"> | undefined {
  if (!state.isOpen || !state.isSupported) {
    return "unsupported";
  }
  return state.isClean ? undefined : "dirty";
}

export function isAnalyzable(state: DocumentState): boolean {
  return rejectionOf(state) === undefined;
}
