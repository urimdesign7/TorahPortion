import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { PORTION_ID_MAX_LENGTH, PORTION_ID_REGEX } from './videoValidation';

export type SourceCategory =
  | 'direct'
  | 'kakaotalk'
  | 'naver'
  | 'google'
  | 'youtube'
  | 'social'
  | 'external';

export type DeviceType = 'mobile' | 'tablet' | 'desktop';
export type DisplayMode = 'browser' | 'standalone';
export type PlatformOs =
  | 'android'
  | 'windows'
  | 'macos'
  | 'linux'
  | 'ios'
  | 'other';

export const SOURCE_CATEGORY_LABELS: Record<SourceCategory, string> = {
  direct: '직접 접속 / 북마크',
  kakaotalk: '카카오톡 / 카카오',
  naver: '네이버',
  google: '구글 검색',
  youtube: '유튜브',
  social: 'SNS (인스타·페이스북 등)',
  external: '기타 외부 링크',
};

export const DEVICE_TYPE_LABELS: Record<DeviceType, string> = {
  mobile: '모바일',
  tablet: '태블릿',
  desktop: 'PC (데스크톱)',
};

export const DISPLAY_MODE_LABELS: Record<DisplayMode, string> = {
  browser: '웹 브라우저',
  standalone: '설치된 앱 (홈 화면)',
};

export const PLATFORM_OS_LABELS: Record<PlatformOs, string> = {
  android: 'Android',
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux / ChromeOS',
  ios: 'iOS / iPadOS',
  other: '기타',
};

const SESSION_VISIT_KEY = 'torah_visit_logged_v1';
const SESSION_INSTALL_KEY = 'torah_app_install_logged_v1';
const SOURCE_DETAIL_MAX_LENGTH = 120;
let hasLoggedInstallInMemory = false;

export function getKstDateKey(date: Date = new Date()): string {
  try {
    const formatted = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
    if (/^\d{4}-\d{2}-\d{2}$/.test(formatted)) {
      return formatted;
    }
  } catch {
    // fallback below
  }
  const kstMs = date.getTime() + 9 * 60 * 60 * 1000;
  const kstDate = new Date(kstMs);
  const y = kstDate.getUTCFullYear();
  const m = String(kstDate.getUTCMonth() + 1).padStart(2, '0');
  const d = String(kstDate.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function detectDeviceType(): DeviceType {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (
    /iPad|Tablet|PlayBook|Silk/i.test(ua) ||
    (/Android/i.test(ua) && !/Mobile/i.test(ua))
  ) {
    return 'tablet';
  }
  if (
    /Mobi|Android|iPhone|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)
  ) {
    return 'mobile';
  }
  return 'desktop';
}

export function detectDisplayMode(): DisplayMode {
  if (typeof window === 'undefined') return 'browser';
  try {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    return isStandalone ? 'standalone' : 'browser';
  } catch {
    return 'browser';
  }
}

export function detectPlatformOs(): PlatformOs {
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent || '';
  if (
    /iPhone|iPad|iPod/i.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  ) {
    return 'ios';
  }
  if (/Android/i.test(ua)) return 'android';
  if (/Windows/i.test(ua)) return 'windows';
  if (/Macintosh|Mac OS X/i.test(ua)) return 'macos';
  if (/Linux|CrOS/i.test(ua)) return 'linux';
  return 'other';
}

function sanitizeSourceDetail(raw: string): string {
  const cleaned = raw
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\p{L}\p{N}._:\-/ ]/gu, '')
    .trim();
  if (!cleaned) return '직접 접속';
  return cleaned.slice(0, SOURCE_DETAIL_MAX_LENGTH);
}

function classifyHostOrTag(rawTag: string): SourceCategory | null {
  const value = rawTag.toLowerCase();
  if (!value) return null;
  if (
    value.includes('kakao') ||
    value.includes('daum.net')
  ) {
    return 'kakaotalk';
  }
  if (value.includes('naver')) {
    return 'naver';
  }
  if (value.includes('youtube') || value.includes('youtu.be')) {
    return 'youtube';
  }
  if (value.includes('google')) {
    return 'google';
  }
  if (
    value.includes('instagram') ||
    value.includes('facebook') ||
    value.includes('fb.com') ||
    value.includes('l.instagram.com') ||
    value.includes('threads.net') ||
    value.includes('twitter') ||
    value.includes('x.com') ||
    value.includes('t.co') ||
    value.includes('band.us')
  ) {
    return 'social';
  }
  return null;
}

export function detectAcquisitionSource(): {
  sourceCategory: SourceCategory;
  sourceDetail: string;
} {
  if (typeof window === 'undefined') {
    return { sourceCategory: 'direct', sourceDetail: '직접 접속' };
  }

  // 1. Check UTM / ref query parameters first
  try {
    const params = new URLSearchParams(window.location.search);
    const utmSource = (params.get('utm_source') || params.get('ref') || '').trim();
    const utmMedium = (params.get('utm_medium') || '').trim();
    if (utmSource) {
      const matchedCategory = classifyHostOrTag(utmSource) || 'external';
      const detailLabel = utmMedium
        ? `utm:${utmSource}/${utmMedium}`
        : `utm:${utmSource}`;
      return {
        sourceCategory: matchedCategory,
        sourceDetail: sanitizeSourceDetail(detailLabel),
      };
    }
  } catch {
    // ignore URL parse errors
  }

  // 2. Check document.referrer hostname (ignore self-referrals)
  const rawReferrer = typeof document !== 'undefined' ? document.referrer || '' : '';
  if (rawReferrer) {
    try {
      const refUrl = new URL(rawReferrer);
      const refHost = refUrl.hostname.toLowerCase();
      const currentHost = window.location.hostname.toLowerCase();
      if (refHost && refHost !== currentHost) {
        const matchedCategory = classifyHostOrTag(refHost) || 'external';
        return {
          sourceCategory: matchedCategory,
          sourceDetail: sanitizeSourceDetail(refHost),
        };
      }
    } catch {
      // ignore invalid referrer
    }
  }

  // 3. Check Korean in-app browser signatures (KakaoTalk, Naver, Band, Instagram)
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (/KAKAOTALK/i.test(ua)) {
    return {
      sourceCategory: 'kakaotalk',
      sourceDetail: '카카오톡 인앱 브라우저',
    };
  }
  if (/NAVER\(/i.test(ua)) {
    return {
      sourceCategory: 'naver',
      sourceDetail: '네이버 인앱 브라우저',
    };
  }
  if (/Instagram|FBAN|FBAV/i.test(ua)) {
    return {
      sourceCategory: 'social',
      sourceDetail: 'SNS 인앱 브라우저',
    };
  }

  return {
    sourceCategory: 'direct',
    sourceDetail: '직접 접속',
  };
}

function generateVisitId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `v_${crypto.randomUUID()}`;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `v_${Date.now()}_${rand}`;
}

export async function trackVisitIfNeeded(rawPortionId?: string): Promise<void> {
  if (typeof window === 'undefined') return;

  // Never log admin view visits
  if (window.location.hash.startsWith('#/admin')) return;

  try {
    if (sessionStorage.getItem(SESSION_VISIT_KEY) === '1') {
      return;
    }
    sessionStorage.setItem(SESSION_VISIT_KEY, '1');
  } catch {
    // proceed even if sessionStorage is restricted
  }

  const candidatePortion = (rawPortionId || '').trim();
  const portionId =
    candidatePortion &&
    candidatePortion.length <= PORTION_ID_MAX_LENGTH &&
    PORTION_ID_REGEX.test(candidatePortion)
      ? candidatePortion
      : 'home';

  const visitId = generateVisitId();
  const dateKey = getKstDateKey();
  const deviceType = detectDeviceType();
  const displayMode = detectDisplayMode();
  const { sourceCategory, sourceDetail } = detectAcquisitionSource();

  try {
    await setDoc(doc(db, 'visit_logs', visitId), {
      visitId,
      dateKey,
      sourceCategory,
      sourceDetail,
      deviceType,
      portionId,
      displayMode,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Visit telemetry must never interrupt reading experience
  }
}

function generateInstallEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `ins_${crypto.randomUUID()}`;
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `ins_${Date.now()}_${rand}`;
}

export async function trackAppInstallIfNeeded(): Promise<void> {
  if (typeof window === 'undefined') return;
  if (window.location.hash.startsWith('#/admin')) return;
  if (hasLoggedInstallInMemory) return;

  try {
    if (sessionStorage.getItem(SESSION_INSTALL_KEY) === '1') {
      hasLoggedInstallInMemory = true;
      return;
    }
    sessionStorage.setItem(SESSION_INSTALL_KEY, '1');
  } catch {
    // proceed even if sessionStorage is restricted
  }
  hasLoggedInstallInMemory = true;

  const eventId = generateInstallEventId();
  const dateKey = getKstDateKey();
  const deviceType = detectDeviceType();
  const platformOs = detectPlatformOs();
  const { sourceCategory } = detectAcquisitionSource();

  try {
    await setDoc(doc(db, 'app_install_events', eventId), {
      eventId,
      dateKey,
      deviceType,
      platformOs,
      sourceCategory,
      createdAt: serverTimestamp(),
    });
  } catch {
    // Install telemetry must never interrupt app experience
  }
}
