/**
 * South African ID Number Utilities
 *
 * SA ID format: YYMMDD SSSS C A Z
 * - YYMMDD: Date of birth
 * - SSSS: Sequence number (0000-4999 = female, 5000-9999 = male)
 * - C: Citizenship (0 = SA citizen, 1 = permanent resident)
 * - A: Usually 8 (was used for race classification, now unused)
 * - Z: Checksum digit (Luhn algorithm)
 */

export interface SAIdInfo {
  dateOfBirth: string; // DD/MM/YYYY format
  gender: "male" | "female";
  isCitizen: boolean;
  isValid: boolean;
}

/**
 * Parse a South African ID number and extract date of birth, gender, and citizenship.
 * Returns null if the ID number is not 13 digits or contains non-numeric characters.
 */
export function parseSAId(idNumber: string): SAIdInfo | null {
  const cleaned = idNumber.replace(/\s/g, "");

  // Must be exactly 13 digits
  if (!/^\d{13}$/.test(cleaned)) return null;

  // Extract date components
  const yy = parseInt(cleaned.substring(0, 2), 10);
  const mm = parseInt(cleaned.substring(2, 4), 10);
  const dd = parseInt(cleaned.substring(4, 6), 10);

  // Validate month and day ranges
  if (mm < 1 || mm > 12) return null;
  if (dd < 1 || dd > 31) return null;

  // Determine century: if yy > current 2-digit year + 10, assume 1900s
  const currentYear = new Date().getFullYear();
  const currentTwoDigit = currentYear % 100;
  const century = yy > currentTwoDigit + 10 ? 1900 : 2000;
  const fullYear = century + yy;

  // Validate the date is real
  const testDate = new Date(fullYear, mm - 1, dd);
  if (
    testDate.getFullYear() !== fullYear ||
    testDate.getMonth() !== mm - 1 ||
    testDate.getDate() !== dd
  ) {
    return null;
  }

  // Gender from sequence number (digits 6-9)
  const genderDigits = parseInt(cleaned.substring(6, 10), 10);
  const gender: "male" | "female" = genderDigits >= 5000 ? "male" : "female";

  // Citizenship (digit 10)
  const citizenDigit = parseInt(cleaned.substring(10, 11), 10);
  const isCitizen = citizenDigit === 0;

  // Luhn checksum validation
  const isValid = validateLuhn(cleaned);

  // Format DOB as DD/MM/YYYY
  const dayStr = dd.toString().padStart(2, "0");
  const monthStr = mm.toString().padStart(2, "0");
  const dateOfBirth = `${dayStr}/${monthStr}/${fullYear}`;

  return { dateOfBirth, gender, isCitizen, isValid };
}

/**
 * Validate a 13-digit SA ID number using the Luhn algorithm.
 */
function validateLuhn(idNumber: string): boolean {
  let sum = 0;
  for (let i = 0; i < 13; i++) {
    let digit = parseInt(idNumber[i], 10);
    // Double every second digit (0-indexed: positions 1, 3, 5, ...)
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

/**
 * Extract just the date of birth from a SA ID number.
 * Returns the DOB in DD/MM/YYYY format, or empty string if invalid.
 */
export function getDOBFromId(idNumber: string): string {
  const info = parseSAId(idNumber);
  return info?.dateOfBirth || "";
}

/**
 * Validate a SA ID number format (13 digits + valid Luhn checksum).
 */
export function isValidSAId(idNumber: string): boolean {
  const info = parseSAId(idNumber);
  return info?.isValid ?? false;
}
