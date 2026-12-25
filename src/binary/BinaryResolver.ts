import { existsSync } from "node:fs";
import { BinaryLocator, type BinaryLocatorDependencies } from "./BinaryLocator";
import type { BinaryResolution } from "./binaryResolution";

// "setting-changed" and "installation-completed" are trigger 6 of plan section 3.4.
export type CacheClearCause = "setting-changed" | "installation-completed" | "run-start-failed";

export type CacheClearListener = (cause: CacheClearCause) => void;

export type CacheClearSubscription = { dispose: () => void };

export class BinaryResolver {
  private readonly locator: BinaryLocator;
  private cachedBinaryPath: string | undefined;
  private cacheGeneration = 0;
  private readonly listeners = new Set<CacheClearListener>();

  constructor(dependencies: BinaryLocatorDependencies) {
    this.locator = new BinaryLocator(dependencies);
  }

  // Another window can delete the cached binary: after an update, the next start deletes old versions.
  async resolve(): Promise<BinaryResolution> {
    if (this.cachedBinaryPath !== undefined && existsSync(this.cachedBinaryPath)) {
      return { kind: "resolved", binaryPath: this.cachedBinaryPath };
    }
    this.cachedBinaryPath = undefined;
    const generation = this.cacheGeneration;
    const resolution = await this.locator.locate();
    this.cacheWhenCurrent(resolution, generation);
    return resolution;
  }

  clearCache(cause: CacheClearCause): void {
    this.cachedBinaryPath = undefined;
    this.cacheGeneration += 1;
    this.listeners.forEach((listener) => listener(cause));
  }

  onDidClearCache(listener: CacheClearListener): CacheClearSubscription {
    this.listeners.add(listener);
    return { dispose: () => this.listeners.delete(listener) };
  }

  // A resolution that started before a cache clear can hold a path that is no longer correct.
  private cacheWhenCurrent(resolution: BinaryResolution, generation: number): void {
    if (resolution.kind === "resolved" && generation === this.cacheGeneration) {
      this.cachedBinaryPath = resolution.binaryPath;
    }
  }
}
