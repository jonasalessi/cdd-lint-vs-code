export type ActivityListener = (uri: string) => void;

export type ActivitySubscription = { dispose: () => void };

export class ActivityListeners {
  private readonly listeners = new Set<ActivityListener>();

  add(listener: ActivityListener): ActivitySubscription {
    this.listeners.add(listener);
    return { dispose: () => this.listeners.delete(listener) };
  }

  emit(uri: string): void {
    this.listeners.forEach((listener) => listener(uri));
  }

  clear(): void {
    this.listeners.clear();
  }
}
