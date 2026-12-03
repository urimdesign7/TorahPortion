import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import {
  Heart,
  Send,
  QrCode,
  X,
  Pencil,
  Save,
  RotateCcw,
  ExternalLink,
  ShieldCheck,
  Lock,
  Copy,
  Check,
  Smartphone,
} from 'lucide-react';
import { DonationSettingsRecord } from '../hooks/useDonationSettings';
import {
  REMITTANCE_NOTICE_MAX_LENGTH,
  REMITTANCE_RECIPIENT_MAX_LENGTH,
  REMITTANCE_URL_MAX_LENGTH,
  detectRemittanceProvider,
} from '../utils/videoValidation';

interface DonationModalProps {
  isOpen: boolean;
  onClose: () => void;
  donationSettings: DonationSettingsRecord | null;
  isAdmin: boolean;
  onSaveDonationSettings: (input: {
    recipientLabel: string;
    remittanceUrl: string;
    noticeMessage: string;
  }) => Promise<void>;
  onResetDonationSettings: () => Promise<void>;
  onOpenAdminLogin: () => void;
}

const DEFAULT_REMITTANCE_NOTICE =
  '후원금은 주간 토라포션 운영비와 선교지원비로 사용됩니다. 후원해 주시는 모든 걸음에 감사와 축복을 전합니다.';

function formatRecipientLabel(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (
    trimmed === '주간 토라포션 개발자' ||
    trimmed === '주간 토라포선 개발자'
  ) {
    return '토라포션 운영자';
  }
  return trimmed;
}

function formatNoticeMessage(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (
    trimmed.includes('개발 및 운영관리를 제외한 금액은 선교사님에게 후원') ||
    trimmed.includes('개발 및 운영관리에 사용됩니다') ||
    trimmed.includes('운영비외의 금액은 선교사님에게 후원')
  ) {
    return DEFAULT_REMITTANCE_NOTICE;
  }
  return trimmed
    .replace(/기부금/g, '후원금')
    .replace(
      /운영비\s*외의\s*금액은\s*선교사님에게\s*후원\s*됩니다\.?/g,
      '운영비와 선교지원비로 사용됩니다.'
    )
    .replace(/[ \t\r\n]+(후원해\s*주시는)/g, ' $1');
}

export const DonationModal: React.FC<DonationModalProps> = ({
  isOpen,
  onClose,
  donationSettings,
  isAdmin,
  onSaveDonationSettings,
  onResetDonationSettings,
  onOpenAdminLogin,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showQr, setShowQr] = useState<boolean>(true);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  const [isEditing, setIsEditing] = useState(false);
  const [recipientLabel, setRecipientLabel] = useState('');
  const [remittanceUrl, setRemittanceUrl] = useState('');
  const [noticeMessage, setNoticeMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setIsEditing(false);
      setFeedback(null);
      setCopiedLink(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isEditing) {
      setRecipientLabel(
        formatRecipientLabel(donationSettings?.recipientLabel || '')
      );
      setRemittanceUrl(donationSettings?.remittanceUrl || '');
      setNoticeMessage(
        donationSettings?.noticeMessage
          ? formatNoticeMessage(donationSettings.noticeMessage)
          : DEFAULT_REMITTANCE_NOTICE
      );
    }
  }, [donationSettings, isEditing]);

  const primaryProvider = useMemo(
    () =>
      donationSettings?.remittanceUrl
        ? detectRemittanceProvider(donationSettings.remittanceUrl)
        : null,
    [donationSettings?.remittanceUrl]
  );

  const primaryLaunchUrl = donationSettings?.remittanceUrl || '';

  const isMobileDevice = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  }, []);

  const isKakaoPayMobileOnlyUrl = useMemo(() => {
    if (!primaryLaunchUrl) return false;
    try {
      const host = new URL(primaryLaunchUrl).hostname.toLowerCase();
      return host === 'qr.kakaopay.com' || host.endsWith('.kakaopay.com');
    } catch {
      return false;
    }
  }, [primaryLaunchUrl]);

  const isDesktopKakaoPay = !isMobileDevice && isKakaoPayMobileOnlyUrl;

  useEffect(() => {
    let active = true;
    if (!isOpen || !primaryLaunchUrl || isEditing) {
      setQrDataUrl('');
      return;
    }

    QRCode.toDataURL(primaryLaunchUrl, {
      width: 184,
      margin: 1,
      color: {
        dark: '#1C1917',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [isOpen, primaryLaunchUrl, isEditing]);

  if (!isOpen) return null;

  const handleOpenEditor = () => {
    setRecipientLabel(
      formatRecipientLabel(donationSettings?.recipientLabel || '')
    );
    setRemittanceUrl(donationSettings?.remittanceUrl || '');
    setNoticeMessage(
      donationSettings?.noticeMessage
        ? formatNoticeMessage(donationSettings.noticeMessage)
        : DEFAULT_REMITTANCE_NOTICE
    );
    setFeedback(null);
    setIsEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      await onSaveDonationSettings({
        recipientLabel,
        remittanceUrl,
        noticeMessage,
      });
      setIsEditing(false);
      setFeedback({
        type: 'success',
        message: '카카오페이 송금 링크가 저장되었습니다.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : '자동 송금 설정 저장 중 오류가 발생했습니다.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    setFeedback(null);
    try {
      await onResetDonationSettings();
      setIsEditing(false);
      setFeedback({
        type: 'success',
        message: '등록된 자동 송금 설정이 삭제되었습니다.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : '자동 송금 설정 삭제 중 오류가 발생했습니다.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCopyLink = async () => {
    if (!primaryLaunchUrl) return;
    try {
      await navigator.clipboard.writeText(primaryLaunchUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setFeedback({
        type: 'error',
        message: '클립보드 복사에 실패했습니다.',
      });
    }
  };

  const buttonLabel =
    primaryProvider?.name === '간편 송금'
      ? '간편 송금으로 바로 자동 송금하기'
      : `${primaryProvider?.name ?? '카카오페이'}로 바로 자동 송금하기`;

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/45 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="donation-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-stone-200 rounded-lg shadow-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-200 bg-[#F7F4EE] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-[#78350F]" aria-hidden="true" />
            <h2
              id="donation-modal-title"
              className="text-base font-bold text-stone-900"
            >
              후원 및 자동 송금
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 text-stone-500 hover:text-stone-900 rounded-md hover:bg-stone-200/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[84vh] overflow-y-auto">
          {feedback && !isEditing && (
            <p
              className={`text-xs font-medium ${
                feedback.type === 'success'
                  ? 'text-emerald-700'
                  : 'text-red-700'
              }`}
            >
              {feedback.message}
            </p>
          )}

          {isEditing && isAdmin ? (
            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="p-3 rounded-md border border-[#1E3A8A]/20 bg-[#FBF9F5] text-xs text-stone-600 leading-relaxed space-y-1">
                <p className="font-semibold text-[#1E3A8A] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>계좌번호 비공개 · 카카오페이 송금 링크 전용</span>
                </p>
                <p>
                  은행명과 계좌번호를 저장하지 않고 카카오페이 송금 링크(link.kakaopay.com 또는 qr.kakaopay.com)만 저장합니다. 모바일 버튼과 PC용 QR 코드가 자동으로 생성됩니다.
                </p>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="remittance-recipient-label"
                  className="block text-xs font-medium text-stone-700"
                >
                  후원 받는 곳 이름 *
                </label>
                <input
                  id="remittance-recipient-label"
                  type="text"
                  required
                  value={recipientLabel}
                  onChange={(e) => setRecipientLabel(e.target.value)}
                  maxLength={REMITTANCE_RECIPIENT_MAX_LENGTH}
                  placeholder="예: 토라포션 운영자"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="remittance-primary-url"
                  className="block text-xs font-medium text-stone-700"
                >
                  카카오페이 자동 송금 링크 * (https://)
                </label>
                <input
                  id="remittance-primary-url"
                  type="text"
                  inputMode="url"
                  required
                  value={remittanceUrl}
                  onChange={(e) => setRemittanceUrl(e.target.value)}
                  maxLength={REMITTANCE_URL_MAX_LENGTH}
                  placeholder="https://link.kakaopay.com/... 또는 https://qr.kakaopay.com/..."
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="remittance-notice-message"
                  className="block text-xs font-medium text-stone-700"
                >
                  후원 안내 문구 (선택)
                </label>
                <textarea
                  id="remittance-notice-message"
                  rows={3}
                  value={noticeMessage}
                  onChange={(e) => setNoticeMessage(e.target.value)}
                  maxLength={REMITTANCE_NOTICE_MAX_LENGTH}
                  placeholder={DEFAULT_REMITTANCE_NOTICE}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              {feedback && (
                <p
                  className={`text-xs font-medium ${
                    feedback.type === 'success'
                      ? 'text-emerald-700'
                      : 'text-red-700'
                  }`}
                >
                  {feedback.message}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <div>
                  {donationSettings && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleReset()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>설정 삭제</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setIsEditing(false);
                      setFeedback(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{saving ? '저장 중...' : '저장하기'}</span>
                  </button>
                </div>
              </div>
            </form>
          ) : donationSettings ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-base font-bold text-stone-900 font-serif-kr">
                  {formatRecipientLabel(donationSettings.recipientLabel)}
                </p>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={handleOpenEditor}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-[#1E3A8A]/35 bg-[#1E3A8A]/8 text-[#1E3A8A] hover:bg-[#1E3A8A]/14 transition-colors cursor-pointer shrink-0"
                  >
                    <Pencil className="w-3 h-3" aria-hidden="true" />
                    <span>송금 링크 관리</span>
                  </button>
                )}
              </div>

              <p className="text-sm text-stone-700 leading-relaxed font-serif-kr whitespace-pre-line">
                {donationSettings.noticeMessage
                  ? formatNoticeMessage(donationSettings.noticeMessage)
                  : DEFAULT_REMITTANCE_NOTICE}
              </p>

              {isDesktopKakaoPay ? (
                <div className="space-y-3">
                  {qrDataUrl && (
                    <div className="p-4 rounded-md border border-[#1E3A8A]/25 bg-[#FBF9F5] flex flex-col items-center text-center gap-2.5">
                      <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A]">
                        <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>휴대폰 카메라로 스캔하여 카카오페이 송금</span>
                      </div>
                      <img
                        src={qrDataUrl}
                        alt="카카오페이 자동 송금 QR 코드"
                        className="w-44 h-44 rounded border border-stone-200 bg-white p-1.5"
                      />
                      <p className="text-[11px] text-stone-600 leading-relaxed">
                        PC 웹 브라우저에서는 카카오페이 정책상 링크를 직접 열면 404 오류가 표시됩니다. 스마트폰 기본 카메라 또는 카카오톡 코드스캔으로 위 QR을 스캔해 주세요.
                      </p>
                    </div>
                  )}

                  {primaryLaunchUrl && (
                    <button
                      type="button"
                      onClick={() => void handleCopyLink()}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-md border border-[#1E3A8A]/35 bg-white text-[#1E3A8A] hover:bg-[#1E3A8A]/8 transition-colors min-h-[42px] cursor-pointer"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                          <span className="text-emerald-700">송금 링크가 복사되었습니다</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>모바일용 송금 링크 복사하기</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {primaryLaunchUrl && (
                    <div className="space-y-2">
                      <a
                        href={primaryLaunchUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors min-h-[46px]"
                      >
                        <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{buttonLabel}</span>
                        <ExternalLink
                          className="w-3.5 h-3.5 shrink-0 opacity-80"
                          aria-hidden="true"
                        />
                      </a>

                      <button
                        type="button"
                        onClick={() => void handleCopyLink()}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-stone-200 bg-white text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
                      >
                        {copiedLink ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                            <span className="text-emerald-700">송금 링크가 복사되었습니다</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>송금 링크 복사하기</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {qrDataUrl && (
                    <div className="pt-2 border-t border-stone-200">
                      <button
                        type="button"
                        onClick={() => setShowQr((prev) => !prev)}
                        className="w-full flex items-center justify-between text-xs font-medium text-stone-600 hover:text-stone-900 py-1 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <QrCode
                            className="w-4 h-4 text-[#1E3A8A]"
                            aria-hidden="true"
                          />
                          <span>휴대폰 카메라 QR 자동 송금</span>
                        </span>
                        <span>{showQr ? '접기' : '열기'}</span>
                      </button>

                      {showQr && (
                        <div className="mt-2.5 p-3.5 rounded-md border border-stone-200 bg-[#FBF9F5] flex flex-col items-center text-center gap-2">
                          <img
                            src={qrDataUrl}
                            alt="카카오페이 자동 송금 QR 코드"
                            className="w-40 h-40 rounded border border-stone-200 bg-white p-1.5"
                          />
                          <p className="text-[11px] text-stone-500 leading-relaxed flex items-center gap-1">
                            <ShieldCheck
                              className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              스마트폰 기본 카메라나 카카오톡 코드스캔으로 스캔하면 송금 화면이 바로 열립니다.
                            </span>
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="py-6 text-center space-y-4">
              <div className="mx-auto w-11 h-11 rounded-full bg-[#F7F4EE] border border-stone-200 flex items-center justify-center text-[#78350F]">
                <Send className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-semibold text-stone-900">
                  {isAdmin
                    ? '아직 카카오페이 송금 링크가 등록되지 않았습니다.'
                    : '자동 송금 후원 안내가 준비 중입니다.'}
                </p>
                <p className="text-xs text-stone-500 leading-relaxed">
                  {isAdmin
                    ? '카카오페이 송금 링크(link.kakaopay.com 또는 qr.kakaopay.com)를 등록하면 계좌번호 노출 없이 바로 송금 버튼과 QR 코드가 제공됩니다.'
                    : '관리자가 자동 송금 링크 설정을 완료하면 계좌번호 입력 없이 바로 후원하실 수 있습니다.'}
                </p>
              </div>

              {isAdmin ? (
                <button
                  type="button"
                  onClick={handleOpenEditor}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer min-h-[42px]"
                >
                  <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>송금 링크 등록하기</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdminLogin();
                  }}
                  className="text-xs text-stone-500 hover:text-stone-800 underline underline-offset-4 cursor-pointer"
                >
                  관리자이신가요? 로그인하여 송금 링크 등록하기
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
