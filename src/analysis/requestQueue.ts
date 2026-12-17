import type { ActivityListener, ActivitySubscription } from "./activityListeners";
import { rejectionOf, type RequestResult } from "./documentState";
import { PendingTimers } from "./pendingTimers";
import { PipelineRunner } from "./PipelineRunner";
import type { RequestQueueDependencies } from "./requestQueueDependencies";

export const requestDelayMs = 50;

// Waits requestDelayMs after the last request of a document, then runs its pipeline.
export class RequestQueue {
  private readonly pendingRequests: PendingTimers;
  private readonly pipelines: PipelineRunner;

  constructor(private readonly dependencies: RequestQueueDependencies) {
    this.pendingRequests = new PendingTimers(dependencies);
    this.pipelines = new PipelineRunner(dependencies);
  }

  request(uri: string): RequestResult {
    const rejection = rejectionOf(this.dependencies.getDocumentState(uri));
    if (rejection !== undefined) {
      return rejection;
    }
    this.pendingRequests.start(uri, () => this.pipelines.start(uri), requestDelayMs);
    return "scheduled";
  }

  cancel(uri: string): void {
    this.pendingRequests.cancel(uri);
    this.pipelines.abort(uri);
  }

  cancelAll(): void {
    const uris = [...this.pendingRequests.keys(), ...this.pipelines.activeUris()];
    uris.forEach((uri) => this.cancel(uri));
  }

  isActive(uri: string): boolean {
    return this.pipelines.isActive(uri);
  }

  // The listener receives the URI when a pipeline of that document starts or ends.
  onDidChangeActivity(listener: ActivityListener): ActivitySubscription {
    return this.pipelines.activity.add(listener);
  }

  dispose(): void {
    this.cancelAll();
    this.pipelines.activity.clear();
  }
}
