export const INACTIVITY_LOCK_MS = 10 * 60 * 1000; // 10 minutes
export const RECENT_AUTH_WINDOW_MS = 15 * 60 * 1000; // 15 minutes for sensitive actions

export const STAFF_ACTIVITY_KEY = "mulberry_staff_last_activity_ms";
export const STAFF_LOCKED_KEY = "mulberry_staff_locked";
export const STAFF_VERIFIED_KEY = "mulberry_staff_last_verified_ms";

function getStorage() {
  try {
    if (typeof window !== "undefined" && window.sessionStorage) {
      return window.sessionStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function readSessionNumber(key) {
  const store = getStorage();
  if (!store) return 0;
  const val = Number(store.getItem(key) || 0);
  return Number.isFinite(val) ? val : 0;
}

export function writeSessionNumber(key, value) {
  const store = getStorage();
  if (!store) return;
  store.setItem(key, String(Number(value) || 0));
}

export function readSessionBool(key) {
  const store = getStorage();
  if (!store) return false;
  return store.getItem(key) === "1";
}

export function writeSessionBool(key, flag) {
  const store = getStorage();
  if (!store) return;
  if (flag) {
    store.setItem(key, "1");
  } else {
    store.removeItem(key);
  }
}

export function hasInactivityExpired(
  lastActivityMs,
  nowMs = Date.now(),
  timeoutMs = INACTIVITY_LOCK_MS
) {
  if (!lastActivityMs || !Number.isFinite(Number(lastActivityMs))) {
    return true;
  }
  return nowMs - Number(lastActivityMs) >= timeoutMs;
}

export function isRecentAuthValid(
  lastVerifiedMs,
  nowMs = Date.now(),
  windowMs = RECENT_AUTH_WINDOW_MS
) {
  if (!lastVerifiedMs || !Number.isFinite(Number(lastVerifiedMs))) {
    return false;
  }
  return nowMs - Number(lastVerifiedMs) <= windowMs;
}

export function markStaffVerified(nowMs = Date.now()) {
  writeSessionBool(STAFF_LOCKED_KEY, false);
  writeSessionNumber(STAFF_ACTIVITY_KEY, nowMs);
  writeSessionNumber(STAFF_VERIFIED_KEY, nowMs);
}

export function touchStaffActivity(nowMs = Date.now()) {
  if (readSessionBool(STAFF_LOCKED_KEY)) return;
  writeSessionNumber(STAFF_ACTIVITY_KEY, nowMs);
}

export function lockStaffSessionStorage() {
  writeSessionBool(STAFF_LOCKED_KEY, true);
}

export function clearStaffSecurityMarkers() {
  const store = getStorage();
  if (!store) return;
  store.removeItem(STAFF_ACTIVITY_KEY);
  store.removeItem(STAFF_LOCKED_KEY);
  store.removeItem(STAFF_VERIFIED_KEY);
}
