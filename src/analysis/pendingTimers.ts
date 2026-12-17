export type TimerHandle = ReturnType<typeof setTimeout>;

export type TimerFunctions = {
  setTimer: (callback: () => void, delayMs: number) => TimerHandle;
  clearTimer: (timer: TimerHandle) => void;
};

// At most one pending timer for each key. Starting a key again replaces its timer.
export class PendingTimers {
  private readonly timers = new Map<string, TimerHandle>();

  constructor(private readonly functions: TimerFunctions) {}

  start(key: string, callback: () => void, delayMs: number): void {
    this.cancel(key);
    const timer = this.functions.setTimer(() => {
      this.timers.delete(key);
      callback();
    }, delayMs);
    this.timers.set(key, timer);
  }

  cancel(key: string): void {
    const timer = this.timers.get(key);
    if (timer !== undefined) {
      this.functions.clearTimer(timer);
      this.timers.delete(key);
    }
  }

  keys(): string[] {
    return [...this.timers.keys()];
  }
}
