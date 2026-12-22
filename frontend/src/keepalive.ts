// Keeps the demo awake while someone is using it.
//
// The demo runs on a small VM that its host pauses when it sees no traffic, and
// the host can pause it again seconds after a wake. A light request every few
// seconds while the page is in use keeps it up. It stops when the tab is hidden
// or the visitor has been idle for a while, so a forgotten tab does not hold the
// VM awake and spend the hosting budget.

import { API_BASE } from "./api";

const EVERY_MS = 5_000;
// A request that arrives while the VM wakes is held by the host and answered
// once the app is up. In testing, each time a waiting request was dropped just
// after the VM woke, the VM went back to sleep and the wake started over. So
// each request is given a long time.
const PATIENCE_MS = 90_000;
const MAX_WAITING = 4; // while the VM wakes, requests wait; never more than this many
const IDLE_AFTER_MS = 5 * 60_000;
const ACTIVITY = ["pointerdown", "pointermove", "keydown", "scroll", "touchstart"] as const;

export function startKeepalive(): void {
  let lastActive = Date.now();
  let timer: number | undefined;
  let waiting = 0;

  const inUse = () =>
    document.visibilityState === "visible" && Date.now() - lastActive < IDLE_AFTER_MS;

  const stop = () => {
    window.clearInterval(timer);
    timer = undefined;
  };

  const ping = () => {
    if (!inUse()) {
      stop();
      return;
    }
    if (waiting >= MAX_WAITING) return;
    waiting += 1;
    // The answer does not matter, only that the host sees traffic.
    fetch(`${API_BASE}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(PATIENCE_MS),
    })
      .catch(() => {})
      .finally(() => {
        waiting -= 1;
      });
  };

  const start = () => {
    if (timer !== undefined || !inUse()) return;
    ping();
    timer = window.setInterval(ping, EVERY_MS);
  };

  const onActivity = () => {
    lastActive = Date.now();
    start();
  };

  for (const type of ACTIVITY) {
    window.addEventListener(type, onActivity, { passive: true, capture: true });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") onActivity();
    else stop();
  });

  start();
}
