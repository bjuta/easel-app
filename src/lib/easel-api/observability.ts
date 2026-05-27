// === Observability — Track failures and performance ===
//
// Tracks:
//   - API failures
//   - Generation failures
//   - Export failures
//   - Slow loading states
//   - Broken actions
//   - Empty states (unexpected)
//   - Permission errors
//   - Canvas errors
//   - Costly AI calls
//   - Failed jobs

type EventCategory =
  | "api_failure"
  | "generation_failure"
  | "export_failure"
  | "slow_loading"
  | "broken_action"
  | "empty_state"
  | "permission_error"
  | "canvas_error"
  | "costly_ai_call"
  | "failed_job";

interface ObservabilityEvent {
  category: EventCategory;
  message: string;
  context?: Record<string, unknown>;
  timestamp: string;
}

// In-memory buffer (batched to Supabase or console in production)
const _buffer: ObservabilityEvent[] = [];
const MAX_BUFFER = 100;

function flush(): void {
  if (_buffer.length === 0) return;
  // In production, batch-send to a monitoring endpoint
  // For now, log to console in dev
  if (import.meta.env.DEV) {
    console.groupCollapsed(
      `[Easel Observability] ${_buffer.length} event(s)`
    );
    for (const event of _buffer) {
      console.log(`[${event.category}]`, event.message, event.context);
    }
    console.groupEnd();
  }
  _buffer.length = 0;
}

function enqueue(event: ObservabilityEvent): void {
  _buffer.push(event);
  if (_buffer.length >= MAX_BUFFER) flush();
}

// Auto-flush every 30 seconds
if (typeof window !== "undefined") {
  setInterval(flush, 30000);
  window.addEventListener("beforeunload", flush);
}

// === Public API ===

export const observability = {
  track(
    category: EventCategory,
    message: string,
    context?: Record<string, unknown>
  ): void {
    enqueue({
      category,
      message,
      context,
      timestamp: new Date().toISOString(),
    });
  },

  // Convenience methods
  apiFailure(endpoint: string, error: string, context?: Record<string, unknown>): void {
    this.track("api_failure", `${endpoint}: ${error}`, context);
  },

  generationFailure(
    provider: string,
    error: string,
    context?: Record<string, unknown>
  ): void {
    this.track("generation_failure", `${provider}: ${error}`, context);
  },

  exportFailure(
    format: string,
    assetId: number,
    error: string
  ): void {
    this.track("export_failure", `${format} export for asset ${assetId}: ${error}`, {
      format,
      assetId,
    });
  },

  slowLoad(
    component: string,
    durationMs: number,
    thresholdMs: number = 3000
  ): void {
    if (durationMs > thresholdMs) {
      this.track("slow_loading", `${component} took ${durationMs}ms (threshold: ${thresholdMs}ms)`, {
        component,
        durationMs,
      });
    }
  },

  brokenAction(
    action: string,
    error: string,
    context?: Record<string, unknown>
  ): void {
    this.track("broken_action", `${action}: ${error}`, context);
  },

  unexpectedEmptyState(
    component: string,
    reason: string
  ): void {
    this.track("empty_state", `${component} is empty: ${reason}`);
  },

  permissionDenied(
    action: string,
    requiredRole: string,
    actualRole: string
  ): void {
    this.track(
      "permission_error",
      `${action} requires ${requiredRole}, user has ${actualRole}`
    );
  },

  canvasError(
    error: string,
    context?: Record<string, unknown>
  ): void {
    this.track("canvas_error", error, context);
  },

  costlyAICall(
    provider: string,
    estimatedCost: number,
    context?: Record<string, unknown>
  ): void {
    this.track("costly_ai_call", `${provider} call costing ~$${estimatedCost.toFixed(4)}`, {
      provider,
      estimatedCost,
      ...context,
    });
  },

  failedJob(
    jobType: string,
    jobId: string,
    error: string
  ): void {
    this.track("failed_job", `${jobType} job ${jobId}: ${error}`, {
      jobType,
      jobId,
    });
  },

  // Debug
  getBuffer(): ReadonlyArray<ObservabilityEvent> {
    return _buffer;
  },

  flush,
};