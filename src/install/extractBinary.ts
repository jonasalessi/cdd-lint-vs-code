import { chmod } from "node:fs/promises";
import { binaryMode, type ExtractRequest } from "./binaryEntry";
import { extractFromTar } from "./tarArchive";
import { extractFromZip } from "./zipArchive";

export async function extractBinary(request: ExtractRequest): Promise<void> {
  const extract = request.archivePath.endsWith(".zip") ? extractFromZip : extractFromTar;
  await extract(request);
  await chmod(request.outputPath, binaryMode);
}
