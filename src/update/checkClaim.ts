import { mkdir, readdir, rm } from "node:fs/promises";
import { join } from "node:path";

export type CheckClaims = {
  claim: (name: string) => Promise<boolean>;
  release: (name: string) => Promise<void>;
};

// A claim is a folder, because only one of several processes can create the same folder. The
// claims are in the storage folder of the extension, which all windows share.
export function checkClaimsIn(storageDir: string): CheckClaims {
  const claimsDir = join(storageDir, "update-check");
  return {
    claim: (name) => claim(claimsDir, name),
    release: (name) => removeIgnoringErrors(join(claimsDir, name)),
  };
}

// Only an existing claim stops a window. With any other error, such as a storage folder that is
// not writable, the check runs without a claim.
async function claim(claimsDir: string, name: string): Promise<boolean> {
  await mkdir(claimsDir, { recursive: true }).catch(() => undefined);
  try {
    await mkdir(join(claimsDir, name));
  } catch (error) {
    return (error as NodeJS.ErrnoException).code !== "EEXIST";
  }
  await removeOtherClaims(claimsDir, name);
  return true;
}

async function removeOtherClaims(claimsDir: string, name: string): Promise<void> {
  const names = await readdir(claimsDir).catch(() => []);
  const otherNames = names.filter((other) => other !== name);
  await Promise.all(otherNames.map((other) => removeIgnoringErrors(join(claimsDir, other))));
}

// A claim that stays has no effect after its day, and the next claim deletes it.
async function removeIgnoringErrors(claimDir: string): Promise<void> {
  await rm(claimDir, { recursive: true, force: true }).catch(() => undefined);
}
