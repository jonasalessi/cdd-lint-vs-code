import { validateBinary } from "@app/binary/validateBinary";
import type { CurrentBinary, UpdateFlow } from "./updateTypes";

// The binary in use, also with an unsupported version: a managed binary that is older than the
// supported range needs the update the most. A development build has no stable version to compare.
export async function currentBinaryOf(flow: UpdateFlow): Promise<CurrentBinary | undefined> {
  const binaryPath = await flow.resolveBinaryPath();
  if (binaryPath === undefined) {
    return undefined;
  }
  const validation = await validateBinary(binaryPath, flow.execFile);
  return validation.isValid
    ? { binaryPath, versionToken: validation.versionToken }
    : validation.unsupported;
}
