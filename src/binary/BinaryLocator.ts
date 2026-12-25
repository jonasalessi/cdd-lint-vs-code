import { findOnPath } from "./findOnPath";
import { managedBinaryCandidates } from "./managedVersions";
import { logUntestedBinary, logValidation, type BinaryLog } from "./binaryLog";
import {
  resolutionOfConfigured,
  resolutionOfRejected,
  type BinaryResolution,
} from "./binaryResolution";
import { validateBinary, type BinaryValidation, type ExecFileFunction } from "./validateBinary";

export type BinaryLocatorDependencies = {
  execFile: ExecFileFunction;
  getBinaryPathSetting: () => string;
  getPathValue: () => string;
  platform: NodeJS.Platform;
  storageDir: string;
  log: BinaryLog;
};

type Candidate = {
  label: string;
  locate: () => Promise<string | undefined>;
};

export class BinaryLocator {
  constructor(private readonly dependencies: BinaryLocatorDependencies) {}

  async locate(): Promise<BinaryResolution> {
    const configuredPath = this.dependencies.getBinaryPathSetting();
    const resolution = await (configuredPath === ""
      ? this.discover()
      : this.resolveConfigured(configuredPath));
    logUntestedBinary(this.dependencies.log, resolution);
    return resolution;
  }

  private async resolveConfigured(configuredPath: string): Promise<BinaryResolution> {
    return resolutionOfConfigured(await this.validate("cdd.binaryPath", configuredPath));
  }

  private async discover(): Promise<BinaryResolution> {
    const rejected: BinaryValidation[] = [];
    for (const candidate of await this.discoveryCandidates()) {
      const validation = await this.validateCandidate(candidate);
      if (validation.isValid) {
        return { kind: "resolved", binaryPath: validation.binaryPath };
      }
      rejected.push(validation);
    }
    return resolutionOfRejected(rejected);
  }

  private async discoveryCandidates(): Promise<Candidate[]> {
    return [
      { label: "cdd on PATH", locate: () => this.findOnPath("cdd") },
      { label: "cdd-lint on PATH", locate: () => this.findOnPath("cdd-lint") },
      ...(await this.managedCandidates()),
    ];
  }

  // The newest valid version folder wins, so a failed update falls back to the older binary.
  private async managedCandidates(): Promise<Candidate[]> {
    const { platform, storageDir } = this.dependencies;
    const paths = await managedBinaryCandidates({ storageDir, platform });
    return paths.map((path) => ({ label: "managed binary", locate: () => Promise.resolve(path) }));
  }

  private findOnPath(name: string): Promise<string | undefined> {
    const { getPathValue, platform } = this.dependencies;
    return findOnPath({ name, pathValue: getPathValue(), platform });
  }

  private async validateCandidate(candidate: Candidate): Promise<BinaryValidation> {
    const candidatePath = await candidate.locate();
    if (candidatePath === undefined) {
      this.dependencies.log.info(`Binary candidate ${candidate.label}: not-found`);
      return { isValid: false, failureClass: "not-found" };
    }
    return this.validate(candidate.label, candidatePath);
  }

  private async validate(label: string, candidatePath: string): Promise<BinaryValidation> {
    const validation = await validateBinary(candidatePath, this.dependencies.execFile);
    logValidation(
      this.dependencies.log,
      `Binary candidate ${label} (${candidatePath})`,
      validation,
    );
    return validation;
  }
}
