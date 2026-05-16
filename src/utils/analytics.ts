type EventName =
  | "wallet_connect"
  | "wallet_disconnect"
  | "swap_initiated"
  | "swap_confirmed"
  | "swap_completed"
  | "swap_failed"
  | "tab_switch"
  | "max_clicked"
  | "direction_flip";

interface AnalyticsEvent {
  event: EventName;
  properties?: Record<string, string | number | boolean>;
  timestamp: number;
}

const eventQueue: AnalyticsEvent[] = [];
const FLUSH_INTERVAL = 10000;
const BATCH_SIZE = 20;

export function track(event: EventName, properties?: Record<string, string | number | boolean>) {
  eventQueue.push({ event, properties, timestamp: Date.now() });

  if (eventQueue.length >= BATCH_SIZE) {
    flush();
  }
}

export async function flush() {
  if (eventQueue.length === 0) return;

  const batch = eventQueue.splice(0, BATCH_SIZE);

  try {
    await fetch("/api/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ events: batch }),
    });
  } catch {
    // Re-queue on failure
    eventQueue.unshift(...batch);
  }
}

// Auto-flush periodically
if (typeof window !== "undefined") {
  setInterval(flush, FLUSH_INTERVAL);
  window.addEventListener("beforeunload", flush);
}
