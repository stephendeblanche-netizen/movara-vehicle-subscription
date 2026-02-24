/**
 * Manus Runtime - Communication layer between Expo web app and parent container (next-agent-webapp)
 *
 * Simplified flow:
 * 1. initManusRuntime() called
 * 2. Send 'appDevServerReady' to parent to signal app is ready
 *
 * User will manually login via the app's login page - no automatic cookie injection.
 */

import { Platform } from "react-native";
import type { Metrics } from "react-native-safe-area-context";

// Debug logging with timestamps
const DEBUG = true;
const log = (msg: string) => {
  if (!DEBUG) return;
  const ts = new Date().toISOString();
  console.log(`[ManusRuntime ${ts}] ${msg}`);
};

type MessageType = "appDevServerReady";
type SafeAreaInsets = { top: number; right: number; bottom: number; left: number };
type SafeAreaCallback = (metrics: Metrics) => void;

interface SpacePreviewerMessage {
  type: "SpacePreviewerChannel";
  payload: {
    type: string;
    from: "container" | "content";
    to: "container" | "content";
    payload: Record<string, unknown>;
  };
}

function isWeb(): boolean {
  return Platform.OS === "web";
}

function isInIframe(): boolean {
  if (!isWeb()) return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

/**
 * Broadcast the ready signal to all possible parent targets using multiple message formats.
 * This handles cases where:
 * - The app is in a nested iframe (window.parent !== window.top)
 * - The container expects a different message format
 * - The container expects the simplified (unwrapped) message
 */
function broadcastReady(): void {
  if (!isWeb()) return;

  // Wrapped message (SpacePreviewerChannel envelope)
  const wrappedMessage: SpacePreviewerMessage = {
    type: "SpacePreviewerChannel",
    payload: {
      type: "appDevServerReady",
      from: "content",
      to: "container",
      payload: {},
    },
  };

  // Simplified message (flat format in case container expects this)
  const simpleMessage = { type: "appDevServerReady" };

  const targets: Window[] = [];

  // Always try window.parent
  try {
    if (window.parent && window.parent !== window.self) {
      targets.push(window.parent);
    }
  } catch {
    // Cross-origin parent - can't access but can still postMessage
    try {
      targets.push(window.parent);
    } catch {
      // Completely blocked
    }
  }

  // Also try window.top if it's different from parent (nested iframe case)
  try {
    if (window.top && window.top !== window.parent && window.top !== window.self) {
      targets.push(window.top);
    }
  } catch {
    // Cross-origin top - try anyway
    try {
      if (window.top) targets.push(window.top);
    } catch {
      // Completely blocked
    }
  }

  // If no targets found but we're on web, try parent anyway
  if (targets.length === 0) {
    try {
      targets.push(window.parent);
    } catch {
      // Nothing we can do
    }
  }

  for (const target of targets) {
    try {
      target.postMessage(wrappedMessage, "*");
      target.postMessage(simpleMessage, "*");
    } catch (e) {
      log(`Failed to postMessage to target: ${e}`);
    }
  }

  log(`Broadcast appDevServerReady to ${targets.length} target(s)`);
}

let initialized = false;
let ackReceived = false;
let retryInterval: ReturnType<typeof setInterval> | null = null;
let safeAreaCallback: SafeAreaCallback | null = null;

function isValidInsets(payload: Record<string, unknown>): payload is SafeAreaInsets {
  return (
    typeof payload.top === "number" &&
    typeof payload.bottom === "number" &&
    typeof payload.left === "number" &&
    typeof payload.right === "number"
  );
}

function handleMessage(event: MessageEvent<unknown>): void {
  const data = event.data as SpacePreviewerMessage | undefined;
  if (!data || data.type !== "SpacePreviewerChannel") return;

  const { payload } = data;
  if (!payload || payload.to !== "content") return;

  // Treat any message from container as implicit ACK
  ackReceived = true;
  if (retryInterval) {
    clearInterval(retryInterval);
    retryInterval = null;
    log("Received message from container - stopped retry interval");
  }

  if (payload.type === "setSafeAreaInsets" && isValidInsets(payload.payload) && safeAreaCallback) {
    const insets = payload.payload;
    const frame = { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
    safeAreaCallback({ insets, frame });
    log(
      `Received safe area insets from parent: top=${insets.top}, bottom=${insets.bottom}, left=${insets.left}, right=${insets.right}`,
    );
  }
}

/**
 * Subscribe to safe area updates from the parent container.
 */
export function subscribeSafeAreaInsets(callback: SafeAreaCallback): () => void {
  safeAreaCallback = callback;
  return () => {
    if (safeAreaCallback === callback) {
      safeAreaCallback = null;
    }
  };
}

/**
 * Initialize Manus Runtime - notifies parent that app is ready.
 * Uses aggressive retry strategy:
 * - Immediate send
 * - Rapid retries in first 5 seconds (100ms, 300ms, 600ms, 1s, 2s, 3s, 4s, 5s)
 * - Then every 2 seconds for up to 60 seconds
 * - Also sends on requestAnimationFrame for post-paint timing
 * - Stops retrying once an ACK (any message from container) is received
 */
export function initManusRuntime(): void {
  if (typeof window === "undefined") return;
  if (!isWeb()) return;
  if (initialized) return;
  initialized = true;

  log(`initManusRuntime called - isInIframe: ${isInIframe()}, href: ${window.location.href}`);
  window.addEventListener("message", handleMessage);

  // Send immediately
  broadcastReady();

  // Send after first paint
  requestAnimationFrame(() => {
    broadcastReady();
  });

  // Rapid retries in first 5 seconds
  const rapidDelays = [100, 300, 600, 1000, 1500, 2000, 3000, 4000, 5000];
  rapidDelays.forEach((delay) => {
    setTimeout(() => {
      if (!ackReceived) broadcastReady();
    }, delay);
  });

  // Long-running interval retry every 2 seconds for up to 60 seconds
  let elapsed = 0;
  retryInterval = setInterval(() => {
    elapsed += 2000;
    if (ackReceived || elapsed > 60000) {
      if (retryInterval) {
        clearInterval(retryInterval);
        retryInterval = null;
      }
      if (!ackReceived) {
        log("Stopped retrying after 60 seconds without ACK");
      }
      return;
    }
    broadcastReady();
  }, 2000);
}

/**
 * Check if running inside preview iframe
 */
export function isRunningInPreviewIframe(): boolean {
  return isWeb() && isInIframe();
}
