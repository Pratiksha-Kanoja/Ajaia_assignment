import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api";
import { Autosaver, type SaveStatus } from "@/lib/autosaver";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

function setup(save: (value: string, baseVersion: number) => Promise<number>) {
  const statuses: SaveStatus["state"][] = [];
  const spy = vi.fn(save);
  const saver = new Autosaver<string>({
    version: 1,
    save: spy,
    onStatus: (status) => statuses.push(status.state),
  });
  return { saver, save: spy, statuses };
}

it("combines quick edits into one save", async () => {
  const { saver, save } = setup(async (_value, version) => version + 1);
  saver.change("a");
  saver.change("ab");
  await vi.advanceTimersByTimeAsync(1000);
  expect(save.mock.calls).toEqual([["ab", 1]]);
  expect(saver.hasUnsavedChanges).toBe(false);
});

it("saves edits made during a save on top of the new version", async () => {
  let finishFirst = (_version: number) => {};
  const { saver, save } = setup((_value, version) =>
    version === 1 ? new Promise((resolve) => (finishFirst = resolve)) : Promise.resolve(version + 1),
  );
  saver.change("first");
  await vi.advanceTimersByTimeAsync(1000);
  saver.change("second");
  await vi.advanceTimersByTimeAsync(1000);
  expect(save).toHaveBeenCalledTimes(1);

  finishFirst(2);
  await vi.advanceTimersByTimeAsync(0);
  expect(save.mock.calls[1]).toEqual(["second", 2]);
});

it("keeps the text and retries after a network failure", async () => {
  let online = false;
  const { saver, save, statuses } = setup(async (_value, version) => {
    if (!online) throw new ApiError(0, "offline", "Offline");
    return version + 1;
  });
  saver.change("draft");
  await vi.advanceTimersByTimeAsync(1000);
  expect(statuses.at(-1)).toBe("error");
  expect(saver.hasUnsavedChanges).toBe(true);

  online = true;
  await vi.advanceTimersByTimeAsync(5000);
  expect(save).toHaveBeenLastCalledWith("draft", 1);
  expect(statuses.at(-1)).toBe("saved");
});

it("stops on a conflict until the person chooses, then can overwrite", async () => {
  const { saver, save, statuses } = setup(async (_value, version) => {
    if (version < 5) throw new ApiError(409, "conflict", "Conflict");
    return version + 1;
  });
  saver.change("mine");
  await vi.advanceTimersByTimeAsync(1000);
  saver.change("mine, longer");
  await vi.advanceTimersByTimeAsync(60_000);
  expect(save).toHaveBeenCalledTimes(1);
  expect(statuses.at(-1)).toBe("conflict");

  await saver.overwrite(5);
  expect(save).toHaveBeenLastCalledWith("mine, longer", 5);
  expect(statuses.at(-1)).toBe("saved");
});
