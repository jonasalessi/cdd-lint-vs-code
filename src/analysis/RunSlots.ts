// Runs at most `limit` tasks at a time. The other tasks wait and start in the order of their calls.
export class RunSlots {
  private taken = 0;
  private readonly waiting: (() => void)[] = [];

  constructor(private readonly limit: number) {}

  async run<Result>(task: () => Promise<Result>): Promise<Result> {
    await this.take();
    try {
      return await task();
    } finally {
      this.release();
    }
  }

  private take(): Promise<void> {
    if (this.taken < this.limit) {
      this.taken += 1;
      return Promise.resolve();
    }
    return new Promise((resolve) => this.waiting.push(resolve));
  }

  // A released slot goes straight to the next task, so the count stays the same.
  private release(): void {
    const startNext = this.waiting.shift();
    if (startNext === undefined) {
      this.taken -= 1;
    } else {
      startNext();
    }
  }
}
