/** Shared input validation and sanitization utilities */

/** Strip HTML tags and trim whitespace to prevent stored XSS */
export const sanitizeText = (value: string): string =>
  value.replace(/<[^>]*>/g, '').trim();

/** Valid email regex */
export const isValidEmail = (email: string): boolean =>
  /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());

/** Accepts international phone numbers: +962 79 123 4567 or 0791234567 */
export const isValidPhone = (phone: string): boolean =>
  /^\+?[\d\s\-().]{7,20}$/.test(phone.trim());

/** Password must be 8+ chars, one uppercase, one number */
export const isStrongPassword = (pw: string): string | null => {
  if (pw.length < 8)        return 'Password must be at least 8 characters.';
  if (!/[A-Z]/.test(pw))   return 'Password must contain at least one uppercase letter.';
  if (!/[0-9]/.test(pw))   return 'Password must contain at least one number.';
  return null;
};

/** Clamp a string to a max length */
export const maxLength = (value: string, max: number, label: string): string | null =>
  value.length > max ? `${label} must be ${max} characters or fewer.` : null;

/** Require a non-empty trimmed string */
export const required = (value: string, label: string): string | null =>
  value.trim().length === 0 ? `${label} is required.` : null;

// ─── Additional validators ────────────────────────────────────────────────────

/**
 * Validates a numeric value is a positive finite number optionally bounded by max.
 * Returns an error string on failure, null on success.
 */
export const isPositiveNumber = (
  value: unknown,
  label: string,
  max?: number
): string | null => {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return `${label} must be a positive number.`;
  if (max !== undefined && n > max)   return `${label} must be ${max} or less.`;
  return null;
};

/**
 * Validates an integer is within [min, max] (inclusive).
 * Returns an error string on failure, null on success.
 */
export const isIntegerInRange = (
  value: unknown,
  label: string,
  min: number,
  max: number
): string | null => {
  const n = Number(value);
  if (!Number.isInteger(n))      return `${label} must be a whole number.`;
  if (n < min || n > max)        return `${label} must be between ${min} and ${max}.`;
  return null;
};

/** Validates a vehicle model year is reasonable (1886–current year + 1). */
export const isValidYear = (value: unknown): string | null => {
  const n = Number(value);
  const currentYear = new Date().getFullYear();
  if (!Number.isInteger(n) || n < 1886 || n > currentYear + 1) {
    return `Year must be between 1886 and ${currentYear + 1}.`;
  }
  return null;
};

/**
 * Validates a license plate: 2–10 chars, letters/digits/spaces/hyphens only.
 * Adjust the regex if your locale uses different plate formats.
 */
export const isValidPlate = (plate: string): string | null => {
  const trimmed = plate.trim();
  if (trimmed.length < 2 || trimmed.length > 10) {
    return 'License plate must be 2–10 characters.';
  }
  if (!/^[A-Za-z0-9 \-]+$/.test(trimmed)) {
    return 'License plate may only contain letters, numbers, spaces, and hyphens.';
  }
  return null;
};

/**
 * Validates that a value is one of the explicitly allowed options.
 * Returns an error string if not in the whitelist, null if valid.
 */
export const isAllowedValue = <T>(
  value: T,
  allowed: readonly T[],
  label: string
): string | null =>
  allowed.includes(value)
    ? null
    : `${label} must be one of: ${(allowed as T[]).join(', ')}.`;
