export interface ProLicense {
  customerName: string;
  customerPhone?: string;
  expiryDate: string; // YYYY-MM-DD
  activatedAt: string;
  code: string;
}

export const FREE_USAGE_LIMIT = 2;
export const USAGE_COUNT_STORAGE_KEY = 'smartankara_usage_count_v1';
export const PRO_LICENSE_STORAGE_KEY = 'smartankara_pro_license_v1';
export const ADMIN_PASSWORD = 'TimQuote@Mbeya#2026!';

const KEY_SALT = 'SA#PRO#2026#CHRISTINA#TIM';

function utf8ToBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(b64Url: string): string {
  const normalized = b64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLength);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

function computeKeyChecksum(
  customerName: string,
  expiryDate: string,
  customerPhone = ''
): string {
  const cleanName = customerName.trim();
  const cleanPhone = customerPhone.trim().replace(/\s+/g, '');
  const input = cleanPhone
    ? `${KEY_SALT}|${cleanName}|${cleanPhone}|${expiryDate}`
    : `${KEY_SALT}|${cleanName}|${expiryDate}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i += 1) {
    const c = input.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + ((i + 1) * 31);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const combined = ((h1 >>> 0).toString(36) + (h2 >>> 0).toString(36)).toUpperCase();
  return combined.slice(0, 6).padStart(6, '0');
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getExpiryDate30DaysFromToday(): string {
  const date = new Date();
  date.setDate(date.getDate() + 30);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function generateActivationCode(
  customerName: string,
  customerPhone: string
): {
  code: string;
  customerName: string;
  customerPhone: string;
  expiryDate: string;
} {
  const cleanName = customerName.trim().replace(/\s+/g, ' ');
  const cleanPhone = customerPhone.trim().replace(/\s+/g, '');
  const expiryDate = getExpiryDate30DaysFromToday();
  const encodedPayload = utf8ToBase64Url(`${cleanName}|${cleanPhone}|${expiryDate}`);
  const checksum = computeKeyChecksum(cleanName, expiryDate, cleanPhone);
  return {
    code: `SA-${encodedPayload}-${checksum}`,
    customerName: cleanName,
    customerPhone: cleanPhone,
    expiryDate,
  };
}

export function verifyActivationCode(
  rawCode: string
): { valid: true; license: ProLicense } | { valid: false; error: string } {
  const trimmed = rawCode.trim().replace(/\s+/g, '');
  if (!trimmed.startsWith('SA-')) {
    return {
      valid: false,
      error: 'Invalid activation code format. Code should start with SA-.',
    };
  }

  const withoutPrefix = trimmed.slice(3);
  const lastDashIdx = withoutPrefix.lastIndexOf('-');
  if (lastDashIdx <= 0) {
    return {
      valid: false,
      error: 'Invalid activation code. Please check and paste the full code.',
    };
  }

  const encodedPayload = withoutPrefix.slice(0, lastDashIdx);
  const providedChecksum = withoutPrefix.slice(lastDashIdx + 1).toUpperCase();

  if (!encodedPayload || !providedChecksum) {
    return {
      valid: false,
      error: 'Incomplete activation code. Please paste the complete code.',
    };
  }

  let decoded: string;
  try {
    decoded = base64UrlToUtf8(encodedPayload);
  } catch {
    return {
      valid: false,
      error: 'Activation code could not be read. Please double-check the code.',
    };
  }

  const parts = decoded.split('|');
  let customerName = '';
  let customerPhone = '';
  let expiryDate = '';

  if (parts.length >= 3) {
    expiryDate = parts[parts.length - 1].trim();
    customerPhone = parts[parts.length - 2].trim();
    customerName = parts.slice(0, parts.length - 2).join('|').trim();
  } else if (parts.length === 2) {
    customerName = parts[0].trim();
    expiryDate = parts[1].trim();
  } else {
    return {
      valid: false,
      error: 'Invalid activation code data.',
    };
  }

  if (!customerName || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) {
    return {
      valid: false,
      error: 'Invalid activation code payload.',
    };
  }

  const expectedChecksum = computeKeyChecksum(customerName, expiryDate, customerPhone);
  if (providedChecksum !== expectedChecksum) {
    return {
      valid: false,
      error: 'Activation code is invalid. Please request a valid code.',
    };
  }

  const today = getTodayDateString();
  if (today > expiryDate) {
    return {
      valid: false,
      error: `This activation code expired on ${expiryDate}. Please renew for another 30 days.`,
    };
  }

  return {
    valid: true,
    license: {
      customerName,
      customerPhone: customerPhone || undefined,
      expiryDate,
      activatedAt: new Date().toISOString(),
      code: trimmed,
    },
  };
}

export function isProLicenseActive(license: ProLicense | null): boolean {
  if (!license || !license.code) return false;
  const result = verifyActivationCode(license.code);
  return result.valid;
}

export function loadUsageCount(): number {
  try {
    const raw = localStorage.getItem(USAGE_COUNT_STORAGE_KEY);
    if (!raw) return 0;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

export function saveUsageCount(count: number): void {
  try {
    localStorage.setItem(USAGE_COUNT_STORAGE_KEY, String(Math.max(0, count)));
  } catch {
    // Ignore storage errors
  }
}

export function loadProLicense(): ProLicense | null {
  try {
    const raw = localStorage.getItem(PRO_LICENSE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ProLicense;
    if (!parsed || typeof parsed.code !== 'string') return null;
    return isProLicenseActive(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveProLicense(license: ProLicense): void {
  try {
    localStorage.setItem(PRO_LICENSE_STORAGE_KEY, JSON.stringify(license));
  } catch {
    // Ignore storage errors
  }
}
