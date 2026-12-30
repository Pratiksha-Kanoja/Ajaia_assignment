import { ApiError, errorMessage } from "./api";

export type SaveStatus =
  | { state: "saved" }
  | { state: "unsaved" }
  | { state: "saving" }
  | { state: "error"; message: string; retrying: boolean }
  | { state: "conflict" };

type Options<T> = {
  version: number;
  /** Stores a value on top of `baseVersion` and returns the new version. */
  save: (value: T, baseVersion: number) => Promise<number>;
  onStatus: (status: SaveStatus) => void;
  delayMs?: number;
  retryMs?: number;
};

/**
 * Debounced saving with one request in flight at a time. Edits made during a
 * save go out in the next one, based on the version that save returned, so a
 * person never conflicts with themselves.
 */
export class Autosaver<T> {
  version: number;
  private pending: { value: T } | null = null;
  private inFlight: Promise<void> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private conflicted = false;

  constructor(private readonly options: Options<T>) {
    this.version = options.version;
  }

  get hasUnsavedChanges() {
    return this.pending !== null || this.inFlight !== null;
  }

  change(value: T) {
    this.pending = { value };
    if (this.conflicted) return; // Wait for the person to choose a version.
    if (!this.inFlight) this.options.onStatus({ state: "unsaved" });
    this.schedule(this.options.delayMs ?? 800);
  }

  /** Saves now instead of waiting for the delay. */
  flush(): Promise<void> {
    clearTimeout(this.timer);
    this.inFlight ??= this.drain().finally(() => {
      this.inFlight = null;
    });
    return this.inFlight;
  }

  /** Resolves a conflict by saving the local value over `latestVersion`. */
  overwrite(latestVersion: number) {
    this.version = latestVersion;
    this.conflicted = false;
    return this.flush();
  }

  /** Drops local changes because the editor now shows `version` from the server. */
  reset(version: number) {
    clearTimeout(this.timer);
    this.version = version;
    this.pending = null;
    this.conflicted = false;
    this.options.onStatus({ state: "saved" });
  }

  private schedule(delay: number) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), delay);
  }

  private async drain() {
    while (this.pending && !this.conflicted) {
      const attempt = this.pending;
      this.pending = null;
      this.options.onStatus({ state: "saving" });
      try {
        this.version = await this.options.save(attempt.value, this.version);
      } catch (error) {
        this.pending ??= attempt; // Keep the newest text, never lose it.
        this.fail(error);
        return;
      }
      if (!this.pending) this.options.onStatus({ state: "saved" });
    }
  }

  private fail(error: unknown) {
    if (error instanceof ApiError && error.code === "conflict") {
      this.conflicted = true;
      clearTimeout(this.timer);
      this.options.onStatus({ state: "conflict" });
      return;
    }
    // Retrying helps with network and server faults, not with lost access.
    const retrying = !(error instanceof ApiError) || error.status === 0 || error.status >= 500;
    this.options.onStatus({ state: "error", message: errorMessage(error), retrying });
    if (retrying) this.schedule(this.options.retryMs ?? 5000);
    else clearTimeout(this.timer);
  }
}
