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

