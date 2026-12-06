import { extractYouTubeId } from './weekMatcher';

export const PORTION_ID_MAX_LENGTH = 128;
export const PORTION_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export const VIDEO_URL_MAX_LENGTH = 500;
export const YOUTUBE_URL_REGEX =
  /^(|https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\/[A-Za-z0-9_\-?=&/%#+.]+)$/;

export const VIDEO_TITLE_MAX_LENGTH = 200;
export const READING_RANGE_MAX_LENGTH = 200;
export const ADMIN_LABEL_MAX_LENGTH = 80;

export function normalizeVideoUrlInput(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('http://')) {
    return `https://${trimmed.slice('http://'.length)}`;
  }
  return trimmed;
}

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

export function validateVideoOverrideInput(
  portionId: string,
  rawVideoUrl: string,
  rawVideoTitle: string
): ValidationResult<{ portionId: string; videoUrl: string; videoTitle: string }> {
  const trimmedId = portionId.trim();
  if (
    !trimmedId ||
    trimmedId.length > PORTION_ID_MAX_LENGTH ||
    !PORTION_ID_REGEX.test(trimmedId)
  ) {
    return {
      ok: false,
      message: '유효하지 않은 토라포션 식별자입니다.',
    };
  }

  const videoUrl = normalizeVideoUrlInput(rawVideoUrl);
  if (videoUrl.length > VIDEO_URL_MAX_LENGTH) {
    return {
      ok: false,
      message: `강의 영상 링크는 최대 ${VIDEO_URL_MAX_LENGTH}자까지 입력할 수 있습니다.`,
    };
  }

  if (!YOUTUBE_URL_REGEX.test(videoUrl)) {
    return {
      ok: false,
      message:
        'https://로 시작하는 유효한 유튜브 링크(youtube.com 또는 youtu.be)를 입력하거나 비워두세요.',
    };
  }

  if (videoUrl && !extractYouTubeId(videoUrl)) {
    return {
      ok: false,
      message:
        '유튜브 영상 ID를 확인할 수 없습니다. watch?v=, youtu.be/, /live/, /shorts/ 형식의 링크를 확인해 주세요.',
    };
  }

  const videoTitle = rawVideoTitle.trim();
  if (videoTitle.length > VIDEO_TITLE_MAX_LENGTH) {
    return {
      ok: false,
      message: `강의 제목은 최대 ${VIDEO_TITLE_MAX_LENGTH}자까지 입력할 수 있습니다.`,
    };
  }

  return {
    ok: true,
    data: {
      portionId: trimmedId,
      videoUrl,
      videoTitle,
    },
  };
}

export function validateReadingOverrideInput(
  portionId: string,
  rawParashahReading: string,
  rawHaftarahReading: string,
  rawBritChadashahReading: string
): ValidationResult<{
  portionId: string;
  parashahReading: string;
  haftarahReading: string;
  britChadashahReading: string;
}> {
  const trimmedId = portionId.trim();
  if (
    !trimmedId ||
    trimmedId.length > PORTION_ID_MAX_LENGTH ||
    !PORTION_ID_REGEX.test(trimmedId)
  ) {
    return {
      ok: false,
      message: '유효하지 않은 토라포션 식별자입니다.',
    };
  }

  const parashahReading = rawParashahReading.trim();
  const haftarahReading = rawHaftarahReading.trim();
  const britChadashahReading = rawBritChadashahReading.trim();

  if (
    parashahReading.length > READING_RANGE_MAX_LENGTH ||
    haftarahReading.length > READING_RANGE_MAX_LENGTH ||
    britChadashahReading.length > READING_RANGE_MAX_LENGTH
  ) {
    return {
      ok: false,
      message: `각 성경 읽기 범위는 최대 ${READING_RANGE_MAX_LENGTH}자까지 입력할 수 있습니다.`,
    };
  }

  return {
    ok: true,
    data: {
      portionId: trimmedId,
      parashahReading,
      haftarahReading,
      britChadashahReading,
    },
  };
}

export function validateAdminMemberInput(
  rawUid: string,
  rawLabel: string
): ValidationResult<{ uid: string; label: string }> {
  const uid = rawUid.trim();
  if (!uid || uid.length > PORTION_ID_MAX_LENGTH || !PORTION_ID_REGEX.test(uid)) {
    return {
      ok: false,
      message: '올바른 Firebase 사용자 UID(영문, 숫자, -, _)를 입력해 주세요.',
    };
  }

  const label = rawLabel.trim();
  if (!label || label.length > ADMIN_LABEL_MAX_LENGTH) {
    return {
      ok: false,
      message: `관리자 이름/직분은 1~${ADMIN_LABEL_MAX_LENGTH}자로 입력해 주세요.`,
    };
  }

  return {
    ok: true,
    data: { uid, label },
  };
}

export const REMITTANCE_RECIPIENT_MAX_LENGTH = 60;
export const REMITTANCE_NOTICE_MAX_LENGTH = 400;
export const REMITTANCE_URL_MAX_LENGTH = 500;
export const REMITTANCE_REQUIRED_URL_REGEX =
  /^https:\/\/[A-Za-z0-9.-]+(\/[A-Za-z0-9_\-?=&/%#+.@]*)?$/;

export function normalizeRemittanceUrlInput(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  const embeddedHttpsMatch = trimmed.match(/https?:\/\/[^\s]+/i);
  const candidate = embeddedHttpsMatch ? embeddedHttpsMatch[0] : trimmed;

  if (candidate.startsWith('http://')) {
    return `https://${candidate.slice('http://'.length)}`;
  }
  if (/^(qr|link)\.kakaopay\.com\//i.test(candidate)) {
    return `https://${candidate}`;
  }
  return candidate;
}

export function validateRemittanceSettingsInput(input: {
  recipientLabel: string;
  remittanceUrl: string;
  noticeMessage: string;
}): ValidationResult<{
  recipientLabel: string;
  remittanceUrl: string;
  secondaryRemittanceUrl: string;
  noticeMessage: string;
}> {
  const recipientLabel = input.recipientLabel.trim();
  if (!recipientLabel || recipientLabel.length > REMITTANCE_RECIPIENT_MAX_LENGTH) {
    return {
      ok: false,
      message: `후원 받는 곳 이름을 1~${REMITTANCE_RECIPIENT_MAX_LENGTH}자로 입력해 주세요.`,
    };
  }

  const remittanceUrl = normalizeRemittanceUrlInput(input.remittanceUrl);
  if (!remittanceUrl || remittanceUrl.length > REMITTANCE_URL_MAX_LENGTH) {
    return {
      ok: false,
      message: `카카오페이 자동 송금 링크를 1~${REMITTANCE_URL_MAX_LENGTH}자로 입력해 주세요.`,
    };
  }
  if (!REMITTANCE_REQUIRED_URL_REGEX.test(remittanceUrl)) {
    return {
      ok: false,
      message:
        '카카오페이 송금 링크는 https://로 시작하는 올바른 주소여야 합니다. (예: https://link.kakaopay.com/... 또는 https://qr.kakaopay.com/...)',
    };
  }

  const noticeMessage = input.noticeMessage.trim();
  if (noticeMessage.length > REMITTANCE_NOTICE_MAX_LENGTH) {
    return {
      ok: false,
      message: `안내 문구는 최대 ${REMITTANCE_NOTICE_MAX_LENGTH}자까지 입력할 수 있습니다.`,
    };
  }

  return {
    ok: true,
    data: {
      recipientLabel,
      remittanceUrl,
      secondaryRemittanceUrl: '',
      noticeMessage,
    },
  };
}

export function detectRemittanceProvider(rawUrl: string): {
  name: string;
} {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (host.includes('kakaopay.com')) {
      return { name: '카카오페이' };
    }
    if (host.includes('naver.me') || host.includes('pay.naver.com')) {
      return { name: '네이버페이' };
    }
    if (host.includes('paypal.com') || host.includes('paypal.me')) {
      return { name: 'PayPal' };
    }
  } catch {
    // ignore URL parse error
  }
  return { name: '간편 송금' };
}

export const DONATION_DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
export const DONATION_DONOR_MIN_LENGTH = 1;
export const DONATION_DONOR_MAX_LENGTH = 60;
export const DONATION_AMOUNT_MIN = 100;
export const DONATION_AMOUNT_MAX = 100000000;
export const DONATION_MEMO_MAX_LENGTH = 300;

export type DonationCategory = 'operation' | 'mission' | 'shared';
export type DonationMethod = 'kakaopay' | 'transfer' | 'cash';

export const DONATION_CATEGORY_LABELS: Record<DonationCategory, string> = {
  operation: '운영비',
  mission: '선교지원비',
  shared: '운영비·선교지원 공동',
};

export const DONATION_METHOD_LABELS: Record<DonationMethod, string> = {
  kakaopay: '카카오페이',
  transfer: '계좌이체',
  cash: '현금/기타',
};

function isValidCalendarDate(dateStr: string): boolean {
  if (!DONATION_DATE_REGEX.test(dateStr)) return false;
  const [yearStr, monthStr, dayStr] = dateStr.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

export function validateDonationRecordInput(input: {
  donatedDate: string;
  donorLabel: string;
  amount: number | string;
  category: string;
  method: string;
  memo: string;
}): ValidationResult<{
  donatedDate: string;
  donorLabel: string;
  amount: number;
  category: DonationCategory;
  method: DonationMethod;
  memo: string;
}> {
  const donatedDate = input.donatedDate.trim();
  if (!isValidCalendarDate(donatedDate)) {
    return {
      ok: false,
      message: '올바른 입금일(YYYY-MM-DD)을 선택해 주세요.',
    };
  }

  const donorLabel = input.donorLabel.trim();
  if (
    donorLabel.length < DONATION_DONOR_MIN_LENGTH ||
    donorLabel.length > DONATION_DONOR_MAX_LENGTH
  ) {
    return {
      ok: false,
      message: `후원자 표기명은 ${DONATION_DONOR_MIN_LENGTH}~${DONATION_DONOR_MAX_LENGTH}자로 입력해 주세요.`,
    };
  }

  const rawAmountStr =
    typeof input.amount === 'number'
      ? String(input.amount)
      : input.amount.replaceAll(',', '').trim();
  const parsedAmount = Number(rawAmountStr);
  if (
    !rawAmountStr ||
    !Number.isInteger(parsedAmount) ||
    parsedAmount < DONATION_AMOUNT_MIN ||
    parsedAmount > DONATION_AMOUNT_MAX
  ) {
    return {
      ok: false,
      message: `후원 금액은 ${DONATION_AMOUNT_MIN.toLocaleString()}원 ~ ${DONATION_AMOUNT_MAX.toLocaleString()}원 사이의 정수로 입력해 주세요.`,
    };
  }

  if (
    input.category !== 'operation' &&
    input.category !== 'mission' &&
    input.category !== 'shared'
  ) {
    return {
      ok: false,
      message: '올바른 후원 구분을 선택해 주세요.',
    };
  }

  if (
    input.method !== 'kakaopay' &&
    input.method !== 'transfer' &&
    input.method !== 'cash'
  ) {
    return {
      ok: false,
      message: '올바른 송금 수단을 선택해 주세요.',
    };
  }

  const memo = input.memo.trim();
  if (memo.length > DONATION_MEMO_MAX_LENGTH) {
    return {
      ok: false,
      message: `메모는 최대 ${DONATION_MEMO_MAX_LENGTH}자까지 입력할 수 있습니다.`,
    };
  }

  return {
    ok: true,
    data: {
      donatedDate,
      donorLabel,
      amount: parsedAmount,
      category: input.category,
      method: input.method,
      memo,
    },
  };
}

export type WeeklyScheduleMode = 'auto' | 'manual';

export function validateWeeklyScheduleInput(input: {
  mode: string;
  primaryPortionId: string;
  isDoublePortion: boolean;
  secondaryPortionId: string;
  resolvedPrimaryPortionId: string;
}): ValidationResult<{
  mode: WeeklyScheduleMode;
  primaryPortionId: string;
  isDoublePortion: boolean;
  secondaryPortionId: string;
}> {
  if (input.mode !== 'auto' && input.mode !== 'manual') {
    return {
      ok: false,
      message: '올바른 주차 지정 방식을 선택해 주세요.',
    };
  }

  let primaryPortionId = '';
  if (input.mode === 'manual') {
    const trimmedPrimary = input.primaryPortionId.trim();
    if (
      !trimmedPrimary ||
      trimmedPrimary.length > PORTION_ID_MAX_LENGTH ||
      !PORTION_ID_REGEX.test(trimmedPrimary)
    ) {
      return {
        ok: false,
        message: '이번 주 본문으로 지정할 포션을 선택해 주세요.',
      };
    }
    primaryPortionId = trimmedPrimary;
  }

  let secondaryPortionId = '';
  if (input.isDoublePortion) {
    const trimmedSecondary = input.secondaryPortionId.trim();
    if (
      !trimmedSecondary ||
      trimmedSecondary.length > PORTION_ID_MAX_LENGTH ||
      !PORTION_ID_REGEX.test(trimmedSecondary)
    ) {
      return {
        ok: false,
        message: '더블포션으로 함께 볼 2번째 포션(또는 특별절기)을 선택해 주세요.',
      };
    }

    const effectivePrimaryId =
      input.mode === 'manual' ? primaryPortionId : input.resolvedPrimaryPortionId.trim();

    if (effectivePrimaryId && trimmedSecondary === effectivePrimaryId) {
      return {
        ok: false,
        message: '이번 주 기본 포션과 동일한 포션은 더블포션으로 선택할 수 없습니다.',
      };
    }
    secondaryPortionId = trimmedSecondary;
  }

  return {
    ok: true,
    data: {
      mode: input.mode,
      primaryPortionId,
      isDoublePortion: Boolean(input.isDoublePortion),
      secondaryPortionId,
    },
  };
}



