import { LANGUAGES_LIST } from './mehfilData';

export interface WorldCountry {
  iso: string;
  name: string;
  dialCode: string;
  flag: string;
  defaultLanguage: string;
  samplePhone: string;
  tzPrefixes: string[];
}

export const WORLD_COUNTRIES: WorldCountry[] = [
  { iso: 'PK', name: 'Pakistan', dialCode: '+92', flag: '🇵🇰', defaultLanguage: 'Urdu', samplePhone: '3001234567', tzPrefixes: ['Asia/Karachi'] },
  { iso: 'IN', name: 'India', dialCode: '+91', flag: '🇮🇳', defaultLanguage: 'Hindi', samplePhone: '9876543210', tzPrefixes: ['Asia/Kolkata', 'Asia/Calcutta'] },
  { iso: 'US', name: 'United States', dialCode: '+1', flag: '🇺🇸', defaultLanguage: 'English', samplePhone: '4155552671', tzPrefixes: ['America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'America/Phoenix'] },
  { iso: 'CA', name: 'Canada', dialCode: '+1', flag: '🇨🇦', defaultLanguage: 'English', samplePhone: '4165550199', tzPrefixes: ['America/Toronto', 'America/Vancouver', 'America/Edmonton'] },
  { iso: 'GB', name: 'United Kingdom', dialCode: '+44', flag: '🇬🇧', defaultLanguage: 'English', samplePhone: '7700900077', tzPrefixes: ['Europe/London'] },
  { iso: 'AE', name: 'United Arab Emirates', dialCode: '+971', flag: '🇦🇪', defaultLanguage: 'Arabic', samplePhone: '501234567', tzPrefixes: ['Asia/Dubai'] },
  { iso: 'SA', name: 'Saudi Arabia', dialCode: '+966', flag: '🇸🇦', defaultLanguage: 'Arabic', samplePhone: '501234567', tzPrefixes: ['Asia/Riyadh'] },
  { iso: 'BD', name: 'Bangladesh', dialCode: '+880', flag: '🇧🇩', defaultLanguage: 'Bangla', samplePhone: '1711234567', tzPrefixes: ['Asia/Dhaka'] },
  { iso: 'MY', name: 'Malaysia', dialCode: '+60', flag: '🇲🇾', defaultLanguage: 'English', samplePhone: '123456789', tzPrefixes: ['Asia/Kuala_Lumpur'] },
  { iso: 'ID', name: 'Indonesia', dialCode: '+62', flag: '🇮🇩', defaultLanguage: 'Bahasa Indonesia', samplePhone: '81234567890', tzPrefixes: ['Asia/Jakarta', 'Asia/Makassar'] },
  { iso: 'TR', name: 'Turkey', dialCode: '+90', flag: '🇹🇷', defaultLanguage: 'Turkish', samplePhone: '5051234567', tzPrefixes: ['Europe/Istanbul'] },
  { iso: 'EG', name: 'Egypt', dialCode: '+20', flag: '🇪🇬', defaultLanguage: 'Arabic', samplePhone: '1001234567', tzPrefixes: ['Africa/Cairo'] },
  { iso: 'QA', name: 'Qatar', dialCode: '+974', flag: '🇶🇦', defaultLanguage: 'Arabic', samplePhone: '55123456', tzPrefixes: ['Asia/Qatar'] },
  { iso: 'KW', name: 'Kuwait', dialCode: '+965', flag: '🇰🇼', defaultLanguage: 'Arabic', samplePhone: '50123456', tzPrefixes: ['Asia/Kuwait'] },
  { iso: 'OM', name: 'Oman', dialCode: '+968', flag: '🇴🇲', defaultLanguage: 'Arabic', samplePhone: '92123456', tzPrefixes: ['Asia/Muscat'] },
  { iso: 'BH', name: 'Bahrain', dialCode: '+973', flag: '🇧🇭', defaultLanguage: 'Arabic', samplePhone: '36001234', tzPrefixes: ['Asia/Bahrain'] },
  { iso: 'DE', name: 'Germany', dialCode: '+49', flag: '🇩🇪', defaultLanguage: 'English', samplePhone: '15123456789', tzPrefixes: ['Europe/Berlin'] },
  { iso: 'FR', name: 'France', dialCode: '+33', flag: '🇫🇷', defaultLanguage: 'English', samplePhone: '612345678', tzPrefixes: ['Europe/Paris'] },
  { iso: 'IT', name: 'Italy', dialCode: '+39', flag: '🇮🇹', defaultLanguage: 'English', samplePhone: '3123456789', tzPrefixes: ['Europe/Rome'] },
  { iso: 'ES', name: 'Spain', dialCode: '+34', flag: '🇪🇸', defaultLanguage: 'English', samplePhone: '612345678', tzPrefixes: ['Europe/Madrid'] },
  { iso: 'NL', name: 'Netherlands', dialCode: '+31', flag: '🇳🇱', defaultLanguage: 'English', samplePhone: '612345678', tzPrefixes: ['Europe/Amsterdam'] },
  { iso: 'RU', name: 'Russia', dialCode: '+7', flag: '🇷🇺', defaultLanguage: 'Russian', samplePhone: '9123456789', tzPrefixes: ['Europe/Moscow', 'Asia/Yekaterinburg'] },
  { iso: 'AU', name: 'Australia', dialCode: '+61', flag: '🇦🇺', defaultLanguage: 'English', samplePhone: '412345678', tzPrefixes: ['Australia/Sydney', 'Australia/Melbourne'] },
  { iso: 'NZ', name: 'New Zealand', dialCode: '+64', flag: '🇳🇿', defaultLanguage: 'English', samplePhone: '211234567', tzPrefixes: ['Pacific/Auckland'] },
  { iso: 'SG', name: 'Singapore', dialCode: '+65', flag: '🇸🇬', defaultLanguage: 'English', samplePhone: '81234567', tzPrefixes: ['Asia/Singapore'] },
  { iso: 'PH', name: 'Philippines', dialCode: '+63', flag: '🇵🇭', defaultLanguage: 'Filipino', samplePhone: '9171234567', tzPrefixes: ['Asia/Manila'] },
  { iso: 'TH', name: 'Thailand', dialCode: '+66', flag: '🇹🇭', defaultLanguage: 'Thai', samplePhone: '812345678', tzPrefixes: ['Asia/Bangkok'] },
  { iso: 'VN', name: 'Vietnam', dialCode: '+84', flag: '🇻🇳', defaultLanguage: 'Vietnamese', samplePhone: '912345678', tzPrefixes: ['Asia/Ho_Chi_Minh'] },
  { iso: 'IR', name: 'Iran', dialCode: '+98', flag: '🇮🇷', defaultLanguage: 'Persian', samplePhone: '9123456789', tzPrefixes: ['Asia/Tehran'] },
  { iso: 'AF', name: 'Afghanistan', dialCode: '+93', flag: '🇦🇫', defaultLanguage: 'Persian', samplePhone: '701234567', tzPrefixes: ['Asia/Kabul'] },
  { iso: 'NP', name: 'Nepal', dialCode: '+977', flag: '🇳🇵', defaultLanguage: 'Hindi', samplePhone: '9841234567', tzPrefixes: ['Asia/Kathmandu'] },
  { iso: 'LK', name: 'Sri Lanka', dialCode: '+94', flag: '🇱🇰', defaultLanguage: 'Tamil', samplePhone: '712345678', tzPrefixes: ['Asia/Colombo'] },
  { iso: 'JP', name: 'Japan', dialCode: '+81', flag: '🇯🇵', defaultLanguage: 'English', samplePhone: '9012345678', tzPrefixes: ['Asia/Tokyo'] },
  { iso: 'KR', name: 'South Korea', dialCode: '+82', flag: '🇰🇷', defaultLanguage: 'English', samplePhone: '1012345678', tzPrefixes: ['Asia/Seoul'] },
  { iso: 'CN', name: 'China', dialCode: '+86', flag: '🇨🇳', defaultLanguage: 'English', samplePhone: '13800138000', tzPrefixes: ['Asia/Shanghai'] },
  { iso: 'NG', name: 'Nigeria', dialCode: '+234', flag: '🇳🇬', defaultLanguage: 'English', samplePhone: '8021234567', tzPrefixes: ['Africa/Lagos'] },
  { iso: 'KE', name: 'Kenya', dialCode: '+254', flag: '🇰🇪', defaultLanguage: 'English', samplePhone: '712345678', tzPrefixes: ['Africa/Nairobi'] },
  { iso: 'ZA', name: 'South Africa', dialCode: '+27', flag: '🇿🇦', defaultLanguage: 'English', samplePhone: '711234567', tzPrefixes: ['Africa/Johannesburg'] },
  { iso: 'ET', name: 'Ethiopia', dialCode: '+251', flag: '🇪🇹', defaultLanguage: 'Amharic', samplePhone: '911234567', tzPrefixes: ['Africa/Addis_Ababa'] },
  { iso: 'MA', name: 'Morocco', dialCode: '+212', flag: '🇲🇦', defaultLanguage: 'Arabic', samplePhone: '612345678', tzPrefixes: ['Africa/Casablanca'] },
  { iso: 'BR', name: 'Brazil', dialCode: '+55', flag: '🇧🇷', defaultLanguage: 'English', samplePhone: '11912345678', tzPrefixes: ['America/Sao_Paulo'] },
  { iso: 'MX', name: 'Mexico', dialCode: '+52', flag: '🇲🇽', defaultLanguage: 'English', samplePhone: '5512345678', tzPrefixes: ['America/Mexico_City'] },
];

const LOCALE_TO_LANGUAGE: Record<string, string> = {
  en: 'English',
  hi: 'Hindi',
  bn: 'Bangla',
  ur: 'Urdu',
  ar: 'Arabic',
  tr: 'Turkish',
  id: 'Bahasa Indonesia',
  vi: 'Vietnamese',
  tl: 'Filipino',
  fil: 'Filipino',
  th: 'Thai',
  fa: 'Persian',
  am: 'Amharic',
  ru: 'Russian',
  te: 'Telugu',
  ta: 'Tamil',
  kn: 'Kannada',
  ml: 'Malayalam',
};

export function detectDeviceLanguage(): string {
  try {
    const navLang = (navigator.language || 'en').toLowerCase();
    const base = navLang.split('-')[0];
    const mapped = LOCALE_TO_LANGUAGE[navLang] || LOCALE_TO_LANGUAGE[base] || 'English';
    const exists = LANGUAGES_LIST.some((l) => l.name === mapped);
    return exists ? mapped : 'English';
  } catch {
    return 'English';
  }
}

export function detectDeviceCountry(): WorldCountry {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    const byTz = WORLD_COUNTRIES.find((c) => c.tzPrefixes.some((p) => tz.startsWith(p)));
    if (byTz) return byTz;

    const navLang = (navigator.language || '').toUpperCase();
    const region = navLang.split('-')[1];
    if (region) {
      const byIso = WORLD_COUNTRIES.find((c) => c.iso === region);
      if (byIso) return byIso;
    }
  } catch {
    // fallback below
  }
  return WORLD_COUNTRIES[0];
}

export function formatLocalTime(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return date.toLocaleTimeString();
  }
}

export function formatLocalDate(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function getLocalTimezoneName(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local Time';
  } catch {
    return 'Local Time';
  }
}
