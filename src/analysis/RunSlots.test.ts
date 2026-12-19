import { describe, expect, it } from "vitest";
import { RunSlots } from "./RunSlots";

type Gate = { open: () => void; fail: (reason: Error) => void };

function tasksBehindGates(slots: RunSlots) {
  const started: string[] = [];
  const gates = new Map<string, Gate>();
  const run = (name: string) =>
    slots.run(() => {
      started.push(name);
      return new Promise<string>((resolve, reject) =>
        gates.set(name, { open: () => resolve(name), fail: reject }),
      );
    });
  return { started, gates, run };
}

function queuedWorkIsDone(): Promise<void> {
  return new Promise((resolve) => setImmediate(resolve));
}

describe("RunSlots", () => {
  it("starts no more tasks than the limit", async () => {
    const { started, run } = tasksBehindGates(new RunSlots(2));

    ["a", "b", "c", "d"].forEach((name) => void run(name));
    await queuedWorkIsDone();

    expect(started).toEqual(["a", "b"]);
  });

  it("starts the waiting tasks in the order of their calls", async () => {
    const { started, gates, run } = tasksBehindGates(new RunSlots(1));
    ["a", "b", "c"].forEach((name) => void run(name));
    await queuedWorkIsDone();

    gates.get("a")?.open();
    await queuedWorkIsDone();
    gates.get("b")?.open();
    await queuedWorkIsDone();

    expect(started).toEqual(["a", "b", "c"]);
  });

  it("gives the result of the task", async () => {
    await expect(new RunSlots(1).run(() => Promise.resolve(7))).resolves.toBe(7);
  });

  it("frees the slot of a task that fails", async () => {
    const { started, gates, run } = tasksBehindGates(new RunSlots(1));
    const failed = run("a");
    void run("b");
    await queuedWorkIsDone();

    gates.get("a")?.fail(new Error("run failed"));

    await expect(failed).rejects.toThrow("run failed");
    await queuedWorkIsDone();
    expect(started).toEqual(["a", "b"]);
  });

  it("takes a new task after all slots are free again", async () => {
    const { started, gates, run } = tasksBehindGates(new RunSlots(1));
    const first = run("a");
    await queuedWorkIsDone();
    gates.get("a")?.open();
    await first;

    void run("b");
    await queuedWorkIsDone();

    expect(started).toEqual(["a", "b"]);
  });
});
