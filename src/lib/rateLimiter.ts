/**
 * Client-side sliding-window rate limiter.
 *
 * This is a defence-in-depth layer on top of Firestore security rules.
 * It prevents accidental rapid-fire submissions and discourages casual
 * abuse, but it is NOT a substitute for server-side enforcement.
 *
 * Storage strategy:
 *   - sessionStorage  – resets when the tab closes (auth, chat, bookings)
 *   - localStorage    – persists across tabs/reloads (partner apply, vehicle add)
 */

export interface RateLimit {
  /** Maximum number of requests in the window */
  maxRequests: number;
  /** Window size in milliseconds */
  windowMs: number;
  /** Use localStorage instead of sessionStorage for cross-tab persistence */
  persistent?: boolean;
}

/** Pre-defined limits — tweak values here without touching call sites */
export const LIMITS = {
  auth:          { maxRequests: 5,  windowMs: 15 * 60 * 1000              }, // 5 / 15 min
  bookingCreate: { maxRequests: 3,  windowMs:  5 * 60 * 1000              }, // 3 /  5 min
  reviewSubmit:  { maxRequests: 2,  windowMs: 10 * 60 * 1000              }, // 2 / 10 min
  partnerApply:  { maxRequests: 1,  windowMs: 24 * 60 * 60 * 1000, persistent: true }, // 1 / 24 h
  chatMessage:   { maxRequests: 20, windowMs:  1 * 60 * 1000              }, // 20 / min
  vehicleAdd:    { maxRequests: 5,  windowMs: 60 * 60 * 1000,  persistent: true }, // 5 / hour
  serviceAdd:    { maxRequests: 20, windowMs: 60 * 60 * 1000              }, // 20 / hour
  staffAdd:      { maxRequests: 20, windowMs: 60 * 60 * 1000              }, // 20 / hour
} as const;

type LimitKey = keyof typeof LIMITS;

function getStorage(persistent: boolean): Storage {
  return persistent ? localStorage : sessionStorage;
}

function storageKey(action: string, userId: string): string {
  return `rl:${action}:${userId}`;
}

/**
 * Check whether the action is allowed under the rate limit.
 *
 * Returns `null` if allowed (and records the attempt), or a human-readable
 * error string (including a retry-after hint) if the limit is exceeded.
 *
 * @param action  - one of the LIMITS keys
 * @param userId  - stable identifier for the current user (uid or IP placeholder)
 */
export function checkRateLimit(action: LimitKey, userId: string): string | null {
  const limit = LIMITS[action];
  const storage = getStorage(limit.persistent ?? false);
  const key = storageKey(action, userId);
  const now = Date.now();

  // Load existing timestamps
  let timestamps: number[] = [];
  try {
    const raw = storage.getItem(key);
    if (raw) timestamps = JSON.parse(raw) as number[];
  } catch {
    timestamps = [];
  }

  // Slide the window — discard entries older than windowMs
  timestamps = timestamps.filter(t => now - t < limit.windowMs);

  if (timestamps.length >= limit.maxRequests) {
    // Oldest entry in window tells us when the next slot opens
    const oldestInWindow = timestamps[0];
    const retryAfterMs = limit.windowMs - (now - oldestInWindow);
    const retryAfterSec = Math.ceil(retryAfterMs / 1000);
    const minutes = Math.ceil(retryAfterSec / 60);

    if (retryAfterSec >= 60) {
      return `Too many requests. Please try again in ${minutes} minute${minutes !== 1 ? 's' : ''}.`;
    }
    return `Too many requests. Please wait ${retryAfterSec} second${retryAfterSec !== 1 ? 's' : ''} before trying again.`;
  }

  // Record this attempt
  timestamps.push(now);
  try {
    storage.setItem(key, JSON.stringify(timestamps));
  } catch {
    // Storage full — fail open (don't block the user due to storage errors)
  }

  return null; // allowed
}

/**
 * Peek at the remaining quota without consuming a request.
 * Useful for disabling submit buttons when the limit is reached.
 */
export function getRemainingRequests(action: LimitKey, userId: string): number {
  const limit = LIMITS[action];
  const storage = getStorage(limit.persistent ?? false);
  const key = storageKey(action, userId);
  const now = Date.now();

  try {
    const raw = storage.getItem(key);
    if (!raw) return limit.maxRequests;
    const timestamps = (JSON.parse(raw) as number[]).filter(t => now - t < limit.windowMs);
    return Math.max(0, limit.maxRequests - timestamps.length);
  } catch {
    return limit.maxRequests;
  }
}
