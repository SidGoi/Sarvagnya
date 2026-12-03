export const USER_ROLES = ["ADMIN", "SANCHALAK", "SAH_SANCHALAK", "SEVAK"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Admin",
  SANCHALAK: "Sanchalak",
  SAH_SANCHALAK: "Sah Sanchalak",
  SEVAK: "Sevak",
};

export const PHOTO_STATUSES = ["NONE", "PENDING", "VERIFIED", "REJECTED"] as const;
export type PhotoStatus = (typeof PHOTO_STATUSES)[number];

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_MATERIAL_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
] as const;

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_MATERIAL_BYTES = 15 * 1024 * 1024; // 15 MB

/**
 * Normalizes Indian mobile numbers to +91XXXXXXXXXX format.
 * Defaults to +91 if a 10-digit number is supplied without country code.
 */
export function normalizeIndianMobile(input: string): string {
  const cleaned = input.replace(/[\s()-]/g, "").trim();
  if (!cleaned) return "";

  if (/^\+91\d{10}$/.test(cleaned)) {
    return cleaned;
  }
  if (/^91\d{10}$/.test(cleaned)) {
    return `+${cleaned}`;
  }
  if (/^0\d{10}$/.test(cleaned)) {
    return `+91${cleaned.slice(1)}`;
  }
  if (/^\d{10}$/.test(cleaned)) {
    return `+91${cleaned}`;
  }
  return cleaned;
}

export function isValidIndianMobile(input: string): boolean {
  const normalized = normalizeIndianMobile(input);
  return /^\+91[6-9]\d{9}$/.test(normalized);
}

export function stripMobileCountryPrefix(input?: string | null): string {
  if (!input) return "";
  const normalized = normalizeIndianMobile(input);
  return normalized.startsWith("+91") ? normalized.slice(3) : normalized;
}
