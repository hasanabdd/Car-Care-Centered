/**
 * Availability calculation engine.
 *
 * Core algorithm:
 * 1. Build a list of occupied time ranges from existing bookings.
 * 2. For each candidate start time within working hours:
 *    - Count how many bookings overlap with [start, start + duration].
 *    - If overlap count < effective bays, this slot is available.
 * 3. "Effective bays" for online bookings = floor(numberOfBays * onlineCapacityPercent / 100).
 *    Walk-in and phone bookings can use all bays (pass onlineCapacityPercent: 100).
 * 4. A 5-minute cleanup buffer is added after each booking.
 * 5. Slots are rounded to the nearest `slotInterval` minutes.
 */

export interface OccupiedRange {
  startTime: string; // "10:00"
  endTime: string;   // "10:45"
}

export interface AvailabilityInput {
  openTime: string;               // "09:00"
  closeTime: string;              // "18:00"
  numberOfBays: number;           // Physical bays
  serviceDurationMinutes: number; // Duration of the requested service
  existingBookings: OccupiedRange[];
  bufferMinutes?: number;         // Cleanup buffer between jobs (default: 5)
  slotInterval?: number;          // Round slots to this interval in minutes (default: 10)
  onlineCapacityPercent?: number; // 0-100 (default: 100 = all bays available)
}

/** Parse "HH:MM" to minutes since midnight. */
export function timeToMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + (m || 0);
}

/** Convert minutes since midnight to "HH:MM". */
export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Round up to the nearest interval. */
function roundUpToInterval(minutes: number, interval: number): number {
  return Math.ceil(minutes / interval) * interval;
}

/** Format "HH:MM" as "10:00 AM" display string. */
export function formatTimeDisplay(time: string): string {
  const mins = timeToMinutes(time);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const displayH = h > 12 ? h - 12 : h === 0 ? 12 : h;
  return `${displayH}:${String(m).padStart(2, '0')} ${suffix}`;
}

/**
 * Returns an array of available start times (e.g. ["09:00", "09:10", "10:30"]).
 */
export function calculateAvailableSlots(input: AvailabilityInput): string[] {
  const {
    openTime,
    closeTime,
    numberOfBays,
    serviceDurationMinutes,
    existingBookings,
    bufferMinutes = 5,
    slotInterval = 10,
    onlineCapacityPercent = 100,
  } = input;

  const openMins = timeToMinutes(openTime);
  const closeMins = timeToMinutes(closeTime);
  const effectiveBays = Math.max(1, Math.floor(numberOfBays * onlineCapacityPercent / 100));
  const now = new Date();
  const nowMins = now.getHours() * 60 + now.getMinutes();

  const slots: string[] = [];
  let t = roundUpToInterval(Math.max(openMins, nowMins + 10), slotInterval);

  while (t + serviceDurationMinutes <= closeMins) {
    const endT = t + serviceDurationMinutes;

    // Count how many existing bookings overlap [t, endT]
    const concurrentBookings = existingBookings.filter(b => {
      const bStart = timeToMinutes(b.startTime);
      const bEnd = timeToMinutes(b.endTime) + bufferMinutes;
      return bStart < endT && bEnd > t;
    }).length;

    if (concurrentBookings < effectiveBays) {
      slots.push(minutesToTime(t));
    }

    t += slotInterval;
  }

  return slots;
}

/**
 * Given a start time + duration, compute the end time string.
 */
export function calcEndTime(startTime: string, durationMinutes: number): string {
  return minutesToTime(timeToMinutes(startTime) + durationMinutes);
}

/**
 * Check if a specific time slot is still available (for transaction validation).
 * Returns true if the slot can accommodate one more booking.
 */
export function isSlotAvailable(
  startTime: string,
  durationMinutes: number,
  existingBookings: OccupiedRange[],
  numberOfBays: number,
  bufferMinutes = 5,
): boolean {
  const endTime = timeToMinutes(startTime) + durationMinutes;
  const startMins = timeToMinutes(startTime);

  const concurrent = existingBookings.filter(b => {
    const bStart = timeToMinutes(b.startTime);
    const bEnd = timeToMinutes(b.endTime) + bufferMinutes;
    return bStart < endTime && bEnd > startMins;
  }).length;

  return concurrent < numberOfBays;
}
