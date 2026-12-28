// Pure alert-decision logic for the push cron (unit-tested, no I/O).

const RAIN_CODES = new Set([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82]);

/**
 * Decide a rain start/stop transition from nowcast probabilities.
 * probs: precipitation probabilities (%) for the next hours, index 0 = current hour.
 * Returns 'starting' | 'stopping' | null.
 */
export function rainTransition(currentCode, probs) {
  if (!Array.isArray(probs) || probs.length < 3) return null;
  const rainingNow = RAIN_CODES.has(currentCode) || probs[0] >= 50;
  const soonDry = probs[1] < 50 && probs[2] < 30;
  const soonWet = probs.slice(1, 3).some((p) => p >= 60);
  if (rainingNow && soonDry) return 'stopping';
  if (!rainingNow && soonWet) return 'starting';
  return null;
}

/** True when the local time in tz is exactly the wake hour (HH:MM) and it has not fired today. */
export function isMorningBriefDue(prefs, dateStr, hour, minute, lastSentDate) {
  if (!prefs?.morning) return false;
  const [wakeH, wakeM] = String(prefs.wake || '07:00')
    .split(':')
    .map(Number);
  if (hour !== wakeH) return false;
  if (minute < wakeM || minute > wakeM + 59) return false;
  return lastSentDate !== dateStr;
}

/** True when UV is about to become high (>=6) within the next hours and has not fired today. */
export function isUvAlertDue(prefs, uvNow, uvNextHours, lastSentDate, dateStr) {
  if (prefs?.uv === false) return false;
  if (uvNow == null || uvNow >= 6) return false;
  if (lastSentDate === dateStr) return false;
  return (uvNextHours || []).slice(0, 2).some((u) => u != null && u >= 6);
}

/** True when the local time reaches the user's leave time and it has not fired today. */
export function isCommuteDue(prefs, hour, minute, lastSentDate, dateStr) {
  if (!prefs?.leave) return false;
  const [lh, lm] = String(prefs.leave).split(':').map(Number);
  if (hour !== lh) return false;
  if (minute < lm || minute > lm + 59) return false;
  return lastSentDate !== dateStr;
}
