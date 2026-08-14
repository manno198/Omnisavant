// ─── Reactive read/write of the demo script stored in sessionStorage ────────
// sessionStorage is an external mutable data source, so we subscribe to it
// via useSyncExternalStore rather than useState+useEffect. This avoids the
// synchronous setState-on-mount anti-pattern and, as a side effect, avoids
// the flash of "no script" content the effect-based version showed before
// hydration corrected it. Writers call writeStoredScript() directly from
// event handlers, which notifies subscribed components synchronously.

import { useSyncExternalStore } from "react";
import type { DemoScript } from "./schema";

export const DEMO_SCRIPT_STORAGE_KEY = "demoScript";

type Listener = () => void;
const listeners = new Set<Listener>();

function subscribe(callback: Listener) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot(): string | null {
  return sessionStorage.getItem(DEMO_SCRIPT_STORAGE_KEY);
}

function getServerSnapshot(): string | null {
  return null;
}

/** Raw JSON string of the stored demo script, or null if there isn't one. */
export function useStoredScriptRaw(): string | null {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/** Persist a script and notify any components subscribed via useStoredScriptRaw(). */
export function writeStoredScript(script: DemoScript): void {
  sessionStorage.setItem(DEMO_SCRIPT_STORAGE_KEY, JSON.stringify(script));
  listeners.forEach((listener) => listener());
}
