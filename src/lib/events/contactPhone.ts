/**
 * South African contact numbers stored as E.164 (+27 and 9 national digits).
 * Accepts local 0XX XXX XXXX and +27 / 27 / 0027 forms, including spaces.
 */

const MAX_INPUT_LENGTH = 40;
const ALLOWED_CHARS = /^[+0-9\s().-]+$/;
const NATIONAL_NUMBER = /^[1-9]\d{8}$/;
const SEPARATORS = /[\s().-]/g;

export function normalizeSouthAfricanPhone(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed || trimmed.length > MAX_INPUT_LENGTH) return null;
  if (!ALLOWED_CHARS.test(trimmed)) return null;
  if ((trimmed.match(/\+/g) ?? []).length > 1) return null;
  if (trimmed.includes("+") && !trimmed.startsWith("+")) return null;

  let digits = trimmed.replace(SEPARATORS, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (!/^\d+$/.test(digits)) return null;

  let national: string;
  if (digits.startsWith("27")) {
    national = digits.slice(2);
  } else if (digits.startsWith("0")) {
    national = digits.slice(1);
  } else {
    return null;
  }

  if (national.startsWith("0") && national.length === 10) {
    national = national.slice(1);
  }

  if (!NATIONAL_NUMBER.test(national)) return null;
  return `+27${national}`;
}

export function formatSouthAfricanPhone(e164: string): string {
  const normalized = normalizeSouthAfricanPhone(e164);
  if (!normalized) return e164;
  const national = normalized.slice(3);
  return `+27 ${national.slice(0, 2)} ${national.slice(2, 5)} ${national.slice(5)}`;
}
