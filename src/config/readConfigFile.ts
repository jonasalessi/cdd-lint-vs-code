import { createReadStream } from "node:fs";
import { ConfigLimitError } from "./ConfigLimitError";

// The time to parse a file grows with the square of its keys, and the parser blocks the extension
// host. The file that cdd init writes for all languages has 16 KiB.
const maxConfigKibibytes = 64;
export const maxConfigBytes = maxConfigKibibytes * 1024;

// It reads at most one byte more than the limit, so a file that grows cannot pass the limit.
export async function readConfigFile(configPath: string): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of createReadStream(configPath, { end: maxConfigBytes })) {
    chunks.push(chunk as Buffer);
  }
  const bytes = Buffer.concat(chunks);
  if (bytes.length > maxConfigBytes) {
    throw new ConfigLimitError(
      `The file is larger than ${maxConfigKibibytes} KiB, the limit of the extension. ` +
        "Shorten it, for example by removing comments",
    );
  }
  return bytes;
}
