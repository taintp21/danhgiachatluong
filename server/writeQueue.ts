/**
 * FIFO queue for write HTTP requests handled by this single Express process.
 * SQLite still enforces its own single-writer rule; this queue makes the
 * application's write order explicit and prevents requests from piling up
 * without a limit.
 */
export class WriteQueueFullError extends Error {
  constructor() {
    super('Hệ thống đang có quá nhiều yêu cầu ghi. Vui lòng thử lại sau.');
    this.name = 'WriteQueueFullError';
  }
}

export class WriteQueue {
  private tail: Promise<void> = Promise.resolve();
  private pendingCount = 0;
  private activeCount = 0;
  private completedCount = 0;
  private failedCount = 0;
  private readonly maxPending: number;

  constructor(maxPending = 100) {
    this.maxPending = maxPending;
  }

  get stats() {
    return {
      pending: Math.max(0, this.pendingCount - this.activeCount),
      active: this.activeCount,
      total: this.pendingCount,
      completed: this.completedCount,
      failed: this.failedCount,
      maxPending: this.maxPending,
    };
  }

  enqueue<T>(task: () => T | Promise<T>): Promise<T> {
    if (this.pendingCount >= this.maxPending) {
      return Promise.reject(new WriteQueueFullError());
    }

    this.pendingCount += 1;
    const run = this.tail.then(async () => {
      this.activeCount += 1;
      try {
        const result = await task();
        this.completedCount += 1;
        return result;
      } catch (error) {
        this.failedCount += 1;
        throw error;
      } finally {
        this.activeCount -= 1;
      }
    });

    // Keep the chain alive after a failed task so later writes still run.
    this.tail = run
      .then(
        () => undefined,
        () => undefined
      )
      .finally(() => {
        this.pendingCount -= 1;
      });

    return run;
  }
}

export const writeQueue = new WriteQueue(
  Math.max(1, Number.parseInt(process.env.WRITE_QUEUE_MAX_PENDING || '100', 10) || 100)
);
