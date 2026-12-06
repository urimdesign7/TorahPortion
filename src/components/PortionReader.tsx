import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  Circle,
  ExternalLink,
  Play,
  X,
  BookMarked,
  Minus,
  Plus,
  Pencil,
  RotateCcw,
  Save,
} from 'lucide-react';
import { FontScale, TorahPortion } from '../types/torah';
import { extractYouTubeId } from '../utils/weekMatcher';
import {
  VIDEO_TITLE_MAX_LENGTH,
  VIDEO_URL_MAX_LENGTH,
  READING_RANGE_MAX_LENGTH,
  normalizeVideoUrlInput,
} from '../utils/videoValidation';

const YouTubeLogoIcon: React.FC<{ muted?: boolean; className?: string }> = ({
  muted = false,
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <rect
      x="1.5"
      y="4.5"
      width="21"
      height="15"
      rx="4.2"
      fill={muted ? '#A8A29E' : '#DC2626'}
    />
    <path d="M10 9L15.8 12L10 15V9Z" fill="#FFFFFF" />
  </svg>
);

interface PortionReaderProps {
  portion: TorahPortion;
  isCurrentWeek: boolean;
  doublePortionRole?: 'primary' | 'secondary';
  isDoublePortionMember?: boolean;
  onViewCombinedDoublePortion?: () => void;
  isCompleted: boolean;
  totalCount: number;
  displayNumber?: number;
  fontScale: FontScale;
  showVideoPlayer: boolean;
  isAdmin: boolean;
  hasVideoOverride: boolean;
  hasReadingOverride: boolean;
  hasScriptureVideo: boolean;
  hasMemoryVerseVideo: boolean;
  onToggleVideoPlayer: () => void;
  onChangeFontScale: (scale: FontScale) => void;
  onToggleCompleted: (id: string) => void;
  onSaveVideoOverride: (
    portionId: string,
    videoUrl: string,
    videoTitle: string
  ) => Promise<void>;
  onResetVideoOverride: (portionId: string) => Promise<void>;
  onSaveReadingOverride: (
    portionId: string,
    parashahReading: string,
    haftarahReading: string,
    britChadashahReading: string
  ) => Promise<void>;
  onResetReadingOverride: (portionId: string) => Promise<void>;
  onSaveScriptureVideo: (
    portionId: string,
    scriptureVideoUrl: string,
    scriptureVideoTitle: string
  ) => Promise<void>;
  onResetScriptureVideo: (portionId: string) => Promise<void>;
  onSaveMemoryVerseVideo: (
    portionId: string,
    memoryVerseVideoUrl: string,
    memoryVerseVideoTitle: string
  ) => Promise<void>;
  onResetMemoryVerseVideo: (portionId: string) => Promise<void>;
}

export const PortionReader: React.FC<PortionReaderProps> = ({
  portion,
  isCurrentWeek,
  doublePortionRole,
  isDoublePortionMember = false,
  onViewCombinedDoublePortion,
  isCompleted,
  totalCount,
  displayNumber,
  fontScale,
  showVideoPlayer,
  isAdmin,
  hasVideoOverride,
  hasReadingOverride,
  hasScriptureVideo,
  hasMemoryVerseVideo,
  onToggleVideoPlayer,
  onChangeFontScale,
  onToggleCompleted,
  onSaveVideoOverride,
  onResetVideoOverride,
  onSaveReadingOverride,
  onResetReadingOverride,
  onSaveScriptureVideo,
  onResetScriptureVideo,
  onSaveMemoryVerseVideo,
  onResetMemoryVerseVideo,
}) => {
  const isSecondaryDoublePortion = doublePortionRole === 'secondary';
  // -1 means "Show all chapters"
  const [selectedChapterIdx, setSelectedChapterIdx] = useState<number>(0);
  const [isEditingVideo, setIsEditingVideo] = useState<boolean>(false);
  const [draftVideoUrl, setDraftVideoUrl] = useState<string>(portion.videoUrl);
  const [draftVideoTitle, setDraftVideoTitle] = useState<string>(portion.videoTitle);
  const [videoSaving, setVideoSaving] = useState<boolean>(false);
  const [videoFeedback, setVideoFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [isEditingReadings, setIsEditingReadings] = useState<boolean>(false);
  const [draftParashah, setDraftParashah] = useState<string>(
    portion.parashahReading
  );
  const [draftHaftarah, setDraftHaftarah] = useState<string>(
    portion.haftarahReading
  );
  const [draftBritChadashah, setDraftBritChadashah] = useState<string>(
    portion.britChadashahReading
  );
  const [readingsSaving, setReadingsSaving] = useState<boolean>(false);
  const [readingsFeedback, setReadingsFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [showScripturePlayer, setShowScripturePlayer] = useState<boolean>(false);
  const [isEditingScriptureVideo, setIsEditingScriptureVideo] =
    useState<boolean>(false);
  const [draftScriptureVideoUrl, setDraftScriptureVideoUrl] = useState<string>(
    portion.scriptureVideoUrl || ''
  );
  const [draftScriptureVideoTitle, setDraftScriptureVideoTitle] =
    useState<string>(portion.scriptureVideoTitle || '');
  const [scriptureVideoSaving, setScriptureVideoSaving] =
    useState<boolean>(false);
  const [scriptureVideoFeedback, setScriptureVideoFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const [showMemoryVersePlayer, setShowMemoryVersePlayer] =
    useState<boolean>(false);
  const [isEditingMemoryVerseVideo, setIsEditingMemoryVerseVideo] =
    useState<boolean>(false);
  const [draftMemoryVerseVideoUrl, setDraftMemoryVerseVideoUrl] =
    useState<string>(portion.memoryVerseVideoUrl || '');
  const [draftMemoryVerseVideoTitle, setDraftMemoryVerseVideoTitle] =
    useState<string>(portion.memoryVerseVideoTitle || '');
  const [memoryVerseVideoSaving, setMemoryVerseVideoSaving] =
    useState<boolean>(false);
  const [memoryVerseVideoFeedback, setMemoryVerseVideoFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Reset chapter selection & editor state when navigating to a different week
  useEffect(() => {
    setSelectedChapterIdx(0);
    setIsEditingVideo(false);
    setVideoFeedback(null);
    setIsEditingReadings(false);
    setReadingsFeedback(null);
    setShowScripturePlayer(false);
    setIsEditingScriptureVideo(false);
    setScriptureVideoFeedback(null);
    setShowMemoryVersePlayer(false);
    setIsEditingMemoryVerseVideo(false);
    setMemoryVerseVideoFeedback(null);
  }, [portion.id]);

  // Keep draft inputs synchronized when portion or override changes while editor is closed
  useEffect(() => {
    if (!isEditingVideo) {
      setDraftVideoUrl(portion.videoUrl);
      setDraftVideoTitle(portion.videoTitle);
    }
  }, [portion.videoUrl, portion.videoTitle, isEditingVideo]);

  useEffect(() => {
    if (!isEditingReadings) {
      setDraftParashah(portion.parashahReading);
      setDraftHaftarah(portion.haftarahReading);
      setDraftBritChadashah(portion.britChadashahReading);
    }
  }, [
    portion.parashahReading,
    portion.haftarahReading,
    portion.britChadashahReading,
    isEditingReadings,
  ]);

  useEffect(() => {
    if (!isEditingScriptureVideo) {
      setDraftScriptureVideoUrl(portion.scriptureVideoUrl || '');
      setDraftScriptureVideoTitle(portion.scriptureVideoTitle || '');
    }
  }, [
    portion.scriptureVideoUrl,
    portion.scriptureVideoTitle,
    isEditingScriptureVideo,
  ]);

  useEffect(() => {
    if (!isEditingMemoryVerseVideo) {
      setDraftMemoryVerseVideoUrl(portion.memoryVerseVideoUrl || '');
      setDraftMemoryVerseVideoTitle(portion.memoryVerseVideoTitle || '');
    }
  }, [
    portion.memoryVerseVideoUrl,
    portion.memoryVerseVideoTitle,
    isEditingMemoryVerseVideo,
  ]);

  const youtubeId = extractYouTubeId(portion.videoUrl);
  const draftYoutubeId = extractYouTubeId(normalizeVideoUrlInput(draftVideoUrl));
  const scriptureYoutubeId = extractYouTubeId(portion.scriptureVideoUrl || '');
  const draftScriptureYoutubeId = extractYouTubeId(
    normalizeVideoUrlInput(draftScriptureVideoUrl)
  );
  const memoryVerseYoutubeId = extractYouTubeId(
    portion.memoryVerseVideoUrl || ''
  );
  const draftMemoryVerseYoutubeId = extractYouTubeId(
    normalizeVideoUrlInput(draftMemoryVerseVideoUrl)
  );

  const handleOpenVideoEditor = () => {
    setDraftVideoUrl(portion.videoUrl);
    setDraftVideoTitle(portion.videoTitle);
    setVideoFeedback(null);
    setIsEditingVideo(true);
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setVideoSaving(true);
    setVideoFeedback(null);
    try {
      await onSaveVideoOverride(portion.id, draftVideoUrl, draftVideoTitle);
      setIsEditingVideo(false);
      setVideoFeedback({
        type: 'success',
        message: '강의 영상 링크가 저장되었습니다.',
      });
    } catch (error) {
      setVideoFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : '강의 영상 링크 저장 중 오류가 발생했습니다.',
      });
    } finally {
      setVideoSaving(false);
    }
  };

  const handleResetVideo = async () => {
    setVideoSaving(true);
    setVideoFeedback(null);
    try {
      await onResetVideoOverride(portion.id);
      setIsEditingVideo(false);
      setVideoFeedback({
        type: 'success',
        message: '원본 강의 영상 링크로 복원되었습니다.',
      });
    } catch (error) {
      setVideoFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : '원본 링크 복원 중 오류가 발생했습니다.',
      });
    } finally {
      setVideoSaving(false);
    }
  };

  const handleOpenReadingsEditor = () => {
    setDraftParashah(portion.parashahReading);
    setDraftHaftarah(portion.haftarahReading);
    setDraftBritChadashah(portion.britChadashahReading);
    setReadingsFeedback(null);
    setIsEditingReadings(true);
  };

  const handleSaveReadings = async (e: React.FormEvent) => {
    e.preventDefault();
    setReadingsSaving(true);
    setReadingsFeedback(null);
    try {
      await onSaveReadingOverride(
        portion.id,
        draftParashah,
        draftHaftarah,
        draftBritChadashah
      );
      setIsEditingReadings(false);
      setReadingsFeedback({
        type: 'success',
        message: '주간 읽기 본문 범위가 저장되었습니다.',
      });
    } catch (error) {
      setReadingsFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : '주간 읽기 본문 범위 저장 중 오류가 발생했습니다.',
      });
    } finally {
      setReadingsSaving(false);
    }
  };

  const handleResetReadings = async () => {
    setReadingsSaving(true);
    setReadingsFeedback(null);
    try {
      await onResetReadingOverride(portion.id);
      setIsEditingReadings(false);
      setReadingsFeedback({
        type: 'success',
        message: '원본 주간 읽기 본문 범위로 복원되었습니다.',
      });
    } catch (error) {
      setReadingsFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : '원본 범위 복원 중 오류가 발생했습니다.',
      });
    } finally {
      setReadingsSaving(false);
    }
  };

  const handleOpenScriptureVideoEditor = () => {
    setDraftScriptureVideoUrl(portion.scriptureVideoUrl || '');
    setDraftScriptureVideoTitle(portion.scriptureVideoTitle || '');
    setScriptureVideoFeedback(null);
    setIsEditingScriptureVideo(true);
  };

  const handleSaveScriptureVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setScriptureVideoSaving(true);
    setScriptureVideoFeedback(null);
    try {
      await onSaveScriptureVideo(
        portion.id,
        draftScriptureVideoUrl,
        draftScriptureVideoTitle
      );
      setIsEditingScriptureVideo(false);
      setScriptureVideoFeedback({
        type: 'success',
        message: '성경 본문 유튜브 링크가 저장되었습니다.',
      });
    } catch (error) {
      setScriptureVideoFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : '성경 본문 유튜브 링크 저장 중 오류가 발생했습니다.',
      });
    } finally {
      setScriptureVideoSaving(false);
    }
  };

  const handleResetScriptureVideo = async () => {
    setScriptureVideoSaving(true);
    setScriptureVideoFeedback(null);
    try {
      await onResetScriptureVideo(portion.id);
      setIsEditingScriptureVideo(false);
      setShowScripturePlayer(false);
      setScriptureVideoFeedback({
        type: 'success',
        message: '성경 본문 유튜브 링크가 삭제되었습니다.',
      });
    } catch (error) {
      setScriptureVideoFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : '성경 본문 유튜브 링크 삭제 중 오류가 발생했습니다.',
      });
    } finally {
      setScriptureVideoSaving(false);
    }
  };

  const handleOpenMemoryVerseVideoEditor = () => {
    setDraftMemoryVerseVideoUrl(portion.memoryVerseVideoUrl || '');
    setDraftMemoryVerseVideoTitle(portion.memoryVerseVideoTitle || '');
    setMemoryVerseVideoFeedback(null);
    setIsEditingMemoryVerseVideo(true);
  };

  const handleSaveMemoryVerseVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemoryVerseVideoSaving(true);
    setMemoryVerseVideoFeedback(null);
    try {
      await onSaveMemoryVerseVideo(
        portion.id,
        draftMemoryVerseVideoUrl,
        draftMemoryVerseVideoTitle
      );
      setIsEditingMemoryVerseVideo(false);
      setMemoryVerseVideoFeedback({
        type: 'success',
        message: '주간 암송 말씀 유튜브 링크가 저장되었습니다.',
      });
    } catch (error) {
      setMemoryVerseVideoFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : '주간 암송 말씀 유튜브 링크 저장 중 오류가 발생했습니다.',
      });
    } finally {
      setMemoryVerseVideoSaving(false);
    }
  };

  const handleResetMemoryVerseVideo = async () => {
    setMemoryVerseVideoSaving(true);
    setMemoryVerseVideoFeedback(null);
    try {
      await onResetMemoryVerseVideo(portion.id);
      setIsEditingMemoryVerseVideo(false);
      setShowMemoryVersePlayer(false);
      setMemoryVerseVideoFeedback({
        type: 'success',
        message: '주간 암송 말씀 유튜브 링크가 삭제되었습니다.',
      });
    } catch (error) {
      setMemoryVerseVideoFeedback({
        type: 'error',
        message:
          error instanceof Error
            ? error.message
            : '주간 암송 말씀 유튜브 링크 삭제 중 오류가 발생했습니다.',
      });
    } finally {
      setMemoryVerseVideoSaving(false);
    }
  };

  const verseTextClass =
    fontScale === 'sm'
      ? 'text-[15px] leading-[1.85]'
      : fontScale === 'lg'
      ? 'text-[19px] leading-[1.95]'
      : 'text-[17px] leading-[1.9]';

  const visibleChapters =
    selectedChapterIdx === -1
      ? portion.chapters
      : portion.chapters[selectedChapterIdx]
      ? [portion.chapters[selectedChapterIdx]]
      : [];

  return (
    <article
      id={isSecondaryDoublePortion ? 'double-portion-secondary' : 'portion-primary-top'}
      className={`bg-white border rounded-lg p-6 sm:p-10 scroll-mt-24 ${
        isSecondaryDoublePortion ? 'border-[#78350F]/35' : 'border-stone-200'
      }`}
    >
      {/* Editorial Title & Metadata Header */}
      <header className="pb-6 border-b border-stone-200">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Zero-pill unboxed metadata */}
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-stone-500">
            <span className="font-semibold text-[#1E3A8A]">{portion.book}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">
              {portion.book === '특별절기'
                ? `${portion.weekLabel} (${String(displayNumber ?? 1).padStart(2, '0')} / ${totalCount})`
                : `제${displayNumber ?? portion.index + 1}주 (${String(displayNumber ?? portion.index + 1).padStart(2, '0')} / ${totalCount})`}
            </span>
            {isCurrentWeek && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#78350F]">이번 주 본문</span>
              </>
            )}
            {doublePortionRole && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-[#78350F]">
                  {doublePortionRole === 'primary'
                    ? '더블포션 1 / 2'
                    : '더블포션 2 / 2'}
                </span>
              </>
            )}
            {!doublePortionRole && isDoublePortionMember && onViewCombinedDoublePortion && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={onViewCombinedDoublePortion}
                  className="font-semibold text-[#78350F] hover:underline underline-offset-4 cursor-pointer"
                >
                  이번 주 더블포션 2개 함께 보기 →
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleCompleted(portion.id)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[36px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
              isCompleted
                ? 'bg-[#1E3A8A]/8 border-[#1E3A8A]/30 text-[#1E3A8A]'
                : 'bg-white border-stone-200 text-stone-600 hover:border-stone-400 hover:text-stone-900'
            }`}
          >
            {isCompleted ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Circle className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{isCompleted ? '묵상 완료' : '읽기 완료 표시'}</span>
          </button>
        </div>

        <div className="mt-4 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2 sm:gap-6">
          <h1 className="font-serif-kr text-3xl sm:text-4xl font-bold text-stone-900 tracking-tight text-balance">
            {portion.koreanName}
          </h1>
          {portion.hebrewName && (
            <p
              dir="rtl"
              lang="he"
              className="font-hebrew text-2xl sm:text-3xl font-semibold text-[#78350F] shrink-0"
            >
              {portion.hebrewName}
            </p>
          )}
        </div>

        {portion.meaning && (
          <p className="mt-2 text-base sm:text-lg text-stone-600 font-serif-kr">
            {portion.meaning}
          </p>
        )}
      </header>

      {/* 3-Part Reading Schedule (Parashah / Haftarah / Brit Chadashah) */}
      <section
        id={isSecondaryDoublePortion ? undefined : 'readings'}
        aria-label="주간 성경 읽기 범위"
        className="py-6 border-b border-stone-200 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-400">
            주간 읽기 본문 범위
          </h2>
          {isAdmin && !isEditingReadings && (
            <button
              type="button"
              onClick={handleOpenReadingsEditor}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#1E3A8A]/35 bg-[#1E3A8A]/8 text-[#1E3A8A] hover:bg-[#1E3A8A]/14 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[34px]"
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>본문 범위 수정</span>
            </button>
          )}
        </div>

        <dl className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="pt-1">
            <dt className="text-xs font-medium text-stone-500">
              파라샤 (토라)
            </dt>
            <dd className="mt-1.5 text-sm sm:text-base font-semibold text-stone-900 font-serif-kr">
              {portion.parashahReading || '—'}
            </dd>
          </div>
          <div className="pt-1 md:border-l md:border-stone-200 md:pl-6">
            <dt className="text-xs font-medium text-stone-500">
              하프타라 (선지서)
            </dt>
            <dd className="mt-1.5 text-sm sm:text-base font-semibold text-stone-900 font-serif-kr">
              {portion.haftarahReading || '—'}
            </dd>
          </div>
          <div className="pt-1 md:border-l md:border-stone-200 md:pl-6">
            <dt className="text-xs font-medium text-stone-500">
              브리트 하닷샤 (신약)
            </dt>
            <dd className="mt-1.5 text-sm sm:text-base font-semibold text-stone-900 font-serif-kr">
              {portion.britChadashahReading || '—'}
            </dd>
          </div>
        </dl>

        {readingsFeedback && !isEditingReadings && (
          <p
            className={`mt-3 text-xs font-medium ${
              readingsFeedback.type === 'success'
                ? 'text-emerald-700'
                : 'text-red-700'
            }`}
          >
            {readingsFeedback.message}
          </p>
        )}

        {isAdmin && isEditingReadings && (
          <form
            onSubmit={handleSaveReadings}
            className="mt-4 p-4 rounded-md border border-stone-200 bg-[#FBF9F5] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-stone-800">
                주간 읽기 본문 범위 수정 ({portion.koreanName})
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsEditingReadings(false);
                  setReadingsFeedback(null);
                }}
                aria-label="범위 수정 닫기"
                className="p-1 text-stone-400 hover:text-stone-800 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label
                  htmlFor="reading-parashah-input"
                  className="block text-xs font-medium text-stone-700"
                >
                  파라샤 (토라)
                </label>
                <input
                  id="reading-parashah-input"
                  type="text"
                  value={draftParashah}
                  onChange={(e) => setDraftParashah(e.target.value)}
                  maxLength={READING_RANGE_MAX_LENGTH}
                  placeholder="예: 창 28:10 ~ 32:2"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="reading-haftarah-input"
                  className="block text-xs font-medium text-stone-700"
                >
                  하프타라 (선지서)
                </label>
                <input
                  id="reading-haftarah-input"
                  type="text"
                  value={draftHaftarah}
                  onChange={(e) => setDraftHaftarah(e.target.value)}
                  maxLength={READING_RANGE_MAX_LENGTH}
                  placeholder="예: 호 12:12 ~ 14:9"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="reading-brit-input"
                  className="block text-xs font-medium text-stone-700"
                >
                  브리트 하닷샤 (신약)
                </label>
                <input
                  id="reading-brit-input"
                  type="text"
                  value={draftBritChadashah}
                  onChange={(e) => setDraftBritChadashah(e.target.value)}
                  maxLength={READING_RANGE_MAX_LENGTH}
                  placeholder="예: 요 1:19 ~ 51"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            {readingsFeedback && (
              <p
                className={`text-xs font-medium ${
                  readingsFeedback.type === 'success'
                    ? 'text-emerald-700'
                    : 'text-red-700'
                }`}
              >
                {readingsFeedback.message}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div>
                {hasReadingOverride && (
                  <button
                    type="button"
                    disabled={readingsSaving}
                    onClick={() => void handleResetReadings()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>원본 범위로 복원</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={readingsSaving}
                  onClick={() => {
                    setIsEditingReadings(false);
                    setReadingsFeedback(null);
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={readingsSaving}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{readingsSaving ? '저장 중...' : '저장하기'}</span>
                </button>
              </div>
            </div>
          </form>
        )}
      </section>

      {/* Memory Verse Pull Quote */}
      {(portion.memoryVerseHebrew ||
        portion.memoryVerseKorean ||
        memoryVerseYoutubeId ||
        isAdmin) && (
        <section
          id={isSecondaryDoublePortion ? undefined : 'memory-verse'}
          aria-label="주간 암송 구절"
          className="my-8 py-7 border-y border-stone-200 bg-[#FBF9F5]/60 px-4 sm:px-6 scroll-mt-24"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5 mb-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold tracking-widest text-stone-500">
                <BookMarked className="w-3.5 h-3.5 text-[#78350F]" aria-hidden="true" />
                <span>주간 암송 말씀</span>
              </div>

              {memoryVerseYoutubeId ? (
                <button
                  type="button"
                  onClick={() => setShowMemoryVersePlayer((prev) => !prev)}
                  title={
                    portion.memoryVerseVideoTitle ||
                    '주간 암송 말씀 유튜브 영상 보기'
                  }
                  aria-label={
                    showMemoryVersePlayer
                      ? '주간 암송 말씀 유튜브 영상 닫기'
                      : '주간 암송 말씀 유튜브 영상 보기'
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    showMemoryVersePlayer
                      ? 'border-red-300 bg-red-50 text-red-800'
                      : 'border-stone-200 bg-white text-stone-700 hover:border-red-300 hover:bg-red-50/60'
                  }`}
                >
                  <YouTubeLogoIcon className="w-4 h-4 shrink-0" />
                  <span>{showMemoryVersePlayer ? '영상 닫기' : '유튜브'}</span>
                </button>
              ) : isAdmin ? (
                <button
                  type="button"
                  onClick={handleOpenMemoryVerseVideoEditor}
                  title="주간 암송 말씀 유튜브 링크 추가"
                  aria-label="주간 암송 말씀 유튜브 링크 추가"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-[#1E3A8A]/35 bg-[#1E3A8A]/8 text-[#1E3A8A] hover:bg-[#1E3A8A]/14 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <YouTubeLogoIcon className="w-4 h-4 shrink-0" />
                  <span>유튜브 링크 추가</span>
                </button>
              ) : (
                <span
                  title="등록된 주간 암송 말씀 유튜브 영상이 없습니다"
                  aria-label="주간 암송 말씀 유튜브 아이콘"
                  className="inline-flex items-center opacity-45"
                >
                  <YouTubeLogoIcon muted className="w-5 h-5" />
                </span>
              )}

              {isAdmin && memoryVerseYoutubeId && !isEditingMemoryVerseVideo && (
                <button
                  type="button"
                  onClick={handleOpenMemoryVerseVideoEditor}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-[#1E3A8A]/35 bg-[#1E3A8A]/8 text-[#1E3A8A] hover:bg-[#1E3A8A]/14 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Pencil className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>링크 수정</span>
                </button>
              )}
            </div>
          </div>

          {memoryVerseVideoFeedback && !isEditingMemoryVerseVideo && (
            <p
              className={`mb-4 text-xs font-medium ${
                memoryVerseVideoFeedback.type === 'success'
                  ? 'text-emerald-700'
                  : 'text-red-700'
              }`}
            >
              {memoryVerseVideoFeedback.message}
            </p>
          )}

          {isAdmin && isEditingMemoryVerseVideo && (
            <form
              onSubmit={handleSaveMemoryVerseVideo}
              className="mb-5 p-4 rounded-md border border-stone-200 bg-white space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-stone-800">
                  주간 암송 말씀 유튜브 링크 설정 ({portion.koreanName})
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsEditingMemoryVerseVideo(false);
                    setMemoryVerseVideoFeedback(null);
                  }}
                  aria-label="주간 암송 말씀 유튜브 설정 닫기"
                  className="p-1 text-stone-400 hover:text-stone-800 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="memory-verse-video-url-input"
                  className="block text-xs font-medium text-stone-700"
                >
                  유튜브 링크 (비워두면 연결 해제)
                </label>
                <input
                  id="memory-verse-video-url-input"
                  type="url"
                  value={draftMemoryVerseVideoUrl}
                  onChange={(e) => setDraftMemoryVerseVideoUrl(e.target.value)}
                  maxLength={VIDEO_URL_MAX_LENGTH}
                  placeholder="https://www.youtube.com/watch?v=... 또는 https://youtu.be/..."
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                />
                {draftMemoryVerseVideoUrl.trim() && (
                  <p
                    className={`text-[11px] ${
                      draftMemoryVerseYoutubeId
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {draftMemoryVerseYoutubeId
                      ? `유튜브 영상 ID 확인됨: ${draftMemoryVerseYoutubeId}`
                      : '유효한 유튜브 링크(youtube.com 또는 youtu.be)를 입력해 주세요.'}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="memory-verse-video-title-input"
                  className="block text-xs font-medium text-stone-700"
                >
                  영상 제목 (선택)
                </label>
                <input
                  id="memory-verse-video-title-input"
                  type="text"
                  value={draftMemoryVerseVideoTitle}
                  onChange={(e) => setDraftMemoryVerseVideoTitle(e.target.value)}
                  maxLength={VIDEO_TITLE_MAX_LENGTH}
                  placeholder="예: 봐예쩨 주간 암송 말씀 낭독"
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              {memoryVerseVideoFeedback && (
                <p
                  className={`text-xs font-medium ${
                    memoryVerseVideoFeedback.type === 'success'
                      ? 'text-emerald-700'
                      : 'text-red-700'
                  }`}
                >
                  {memoryVerseVideoFeedback.message}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div>
                  {hasMemoryVerseVideo && (
                    <button
                      type="button"
                      disabled={memoryVerseVideoSaving}
                      onClick={() => void handleResetMemoryVerseVideo()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>링크 삭제</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={memoryVerseVideoSaving}
                    onClick={() => {
                      setIsEditingMemoryVerseVideo(false);
                      setMemoryVerseVideoFeedback(null);
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={memoryVerseVideoSaving}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{memoryVerseVideoSaving ? '저장 중...' : '저장하기'}</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {showMemoryVersePlayer && memoryVerseYoutubeId && (
            <div className="mb-5 rounded-md border border-stone-200 bg-white p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <YouTubeLogoIcon className="w-4 h-4 shrink-0" />
                  <span className="text-xs font-semibold text-stone-800 truncate">
                    {portion.memoryVerseVideoTitle ||
                      `${portion.koreanName} 주간 암송 말씀 영상`}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {portion.memoryVerseVideoUrl && (
                    <a
                      href={portion.memoryVerseVideoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline underline-offset-4"
                    >
                      <span>유튜브에서 열기</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowMemoryVersePlayer(false)}
                    aria-label="영상 닫기"
                    className="p-1 text-stone-400 hover:text-stone-800 rounded cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="aspect-video w-full overflow-hidden rounded-md border border-stone-200 bg-stone-950">
                <iframe
                  className="w-full h-full"
                  src={`https://www.youtube.com/embed/${memoryVerseYoutubeId}?rel=0`}
                  title={
                    portion.memoryVerseVideoTitle ||
                    `${portion.koreanName} 주간 암송 말씀 영상`
                  }
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            </div>
          )}

          {portion.memoryVerseHebrew && (
            <p
              dir="rtl"
              lang="he"
              className="font-hebrew text-xl sm:text-2xl leading-relaxed text-stone-900 text-right mb-4"
            >
              {portion.memoryVerseHebrew}
            </p>
          )}

          {portion.memoryVerseKorean && (
            <blockquote className="font-serif-kr text-base sm:text-lg leading-relaxed text-stone-800">
              “{portion.memoryVerseKorean}”
            </blockquote>
          )}
        </section>
      )}

      {/* Teaching Video & Original Notion Source */}
      <section
        id={isSecondaryDoublePortion ? undefined : 'teaching'}
        aria-label="강의 영상 및 노션 원문"
        className="pb-6 border-b border-stone-200 scroll-mt-24"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-xs font-semibold uppercase tracking-widest text-stone-400">
              해설 강의 및 원문 링크
            </h2>
            {portion.videoTitle ? (
              <p className="mt-1 text-sm font-medium text-stone-800 truncate max-w-xl">
                {portion.videoTitle}
              </p>
            ) : !youtubeId ? (
              <p className="mt-1 text-xs text-stone-500">
                등록된 강의 영상이 없습니다.
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {youtubeId && (
              <button
                type="button"
                onClick={onToggleVideoPlayer}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-800 hover:bg-stone-50 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
              >
                {showVideoPlayer ? (
                  <>
                    <X className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>영상 닫기</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 shrink-0 text-[#1E3A8A]" aria-hidden="true" />
                    <span>강의 영상 보기</span>
                  </>
                )}
              </button>
            )}

            {isAdmin && !isEditingVideo && (
              <button
                type="button"
                onClick={handleOpenVideoEditor}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#1E3A8A]/35 bg-[#1E3A8A]/8 text-[#1E3A8A] hover:bg-[#1E3A8A]/14 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <Pencil className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>영상 링크 수정</span>
              </button>
            )}

            <a
              href={portion.notionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-stone-200 bg-[#F7F4EE] text-stone-700 hover:text-stone-900 hover:border-stone-300 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <span>노션 원문 보기</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        {videoFeedback && !isEditingVideo && (
          <p
            className={`mt-3 text-xs font-medium ${
              videoFeedback.type === 'success' ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {videoFeedback.message}
          </p>
        )}

        {isAdmin && isEditingVideo && (
          <form
            onSubmit={handleSaveVideo}
            className="mt-4 p-4 rounded-md border border-stone-200 bg-[#FBF9F5] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-stone-800">
                강의 영상 링크 수정 ({portion.koreanName})
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsEditingVideo(false);
                  setVideoFeedback(null);
                }}
                aria-label="수정 닫기"
                className="p-1 text-stone-400 hover:text-stone-800 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="video-url-input"
                className="block text-xs font-medium text-stone-700"
              >
                유튜브 링크 (비워두면 영상 숨김)
              </label>
              <input
                id="video-url-input"
                type="url"
                value={draftVideoUrl}
                onChange={(e) => setDraftVideoUrl(e.target.value)}
                maxLength={VIDEO_URL_MAX_LENGTH}
                placeholder="https://www.youtube.com/watch?v=... 또는 https://youtu.be/..."
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
              />
              {draftVideoUrl.trim() && (
                <p
                  className={`text-[11px] ${
                    draftYoutubeId ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {draftYoutubeId
                    ? `유튜브 영상 ID 확인됨: ${draftYoutubeId}`
                    : '유효한 유튜브 링크(youtube.com 또는 youtu.be)를 입력해 주세요.'}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="video-title-input"
                className="block text-xs font-medium text-stone-700"
              >
                강의 제목 (선택)
              </label>
              <input
                id="video-title-input"
                type="text"
                value={draftVideoTitle}
                onChange={(e) => setDraftVideoTitle(e.target.value)}
                maxLength={VIDEO_TITLE_MAX_LENGTH}
                placeholder="강의 영상 제목 입력"
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            {videoFeedback && (
              <p
                className={`text-xs font-medium ${
                  videoFeedback.type === 'success' ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {videoFeedback.message}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div>
                {hasVideoOverride && (
                  <button
                    type="button"
                    disabled={videoSaving}
                    onClick={() => void handleResetVideo()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>원본 링크로 복원</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={videoSaving}
                  onClick={() => {
                    setIsEditingVideo(false);
                    setVideoFeedback(null);
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={videoSaving}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{videoSaving ? '저장 중...' : '저장하기'}</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {showVideoPlayer && youtubeId && (
          <div className="mt-4 aspect-video w-full overflow-hidden rounded-md border border-stone-200 bg-stone-950">
            <iframe
              className="w-full h-full"
              src={`https://www.youtube.com/embed/${youtubeId}?rel=0`}
              title={portion.videoTitle || portion.koreanName}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}
      </section>

      {/* Scripture Chapters Reader */}
      <section
        id={isSecondaryDoublePortion ? undefined : 'scripture'}
        aria-label="성경 본문"
        className="pt-8 scroll-mt-24"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-serif-kr font-bold text-stone-900">
                성경 본문 읽기
              </h2>

              {scriptureYoutubeId ? (
                <button
                  type="button"
                  onClick={() => setShowScripturePlayer((prev) => !prev)}
                  title={
                    portion.scriptureVideoTitle || '성경 본문 유튜브 영상 보기'
                  }
                  aria-label={
                    showScripturePlayer
                      ? '성경 본문 유튜브 영상 닫기'
                      : '성경 본문 유튜브 영상 보기'
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    showScripturePlayer
                      ? 'border-red-300 bg-red-50 text-red-800'
                      : 'border-stone-200 bg-white text-stone-700 hover:border-red-300 hover:bg-red-50/60'
                  }`}
                >
                  <YouTubeLogoIcon className="w-4 h-4 shrink-0" />
                  <span>{showScripturePlayer ? '영상 닫기' : '유튜브'}</span>
                </button>
              ) : isAdmin ? (
                <button
                  type="button"
                  onClick={handleOpenScriptureVideoEditor}
                  title="성경 본문 유튜브 링크 추가"
                  aria-label="성경 본문 유튜브 링크 추가"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-[#1E3A8A]/35 bg-[#1E3A8A]/8 text-[#1E3A8A] hover:bg-[#1E3A8A]/14 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <YouTubeLogoIcon className="w-4 h-4 shrink-0" />
                  <span>유튜브 링크 추가</span>
                </button>
              ) : (
                <span
                  title="등록된 성경 본문 유튜브 영상이 없습니다"
                  aria-label="성경 본문 유튜브 아이콘"
                  className="inline-flex items-center opacity-45"
                >
                  <YouTubeLogoIcon muted className="w-5 h-5" />
                </span>
              )}

              {isAdmin && scriptureYoutubeId && !isEditingScriptureVideo && (
                <button
                  type="button"
                  onClick={handleOpenScriptureVideoEditor}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-[#1E3A8A]/35 bg-[#1E3A8A]/8 text-[#1E3A8A] hover:bg-[#1E3A8A]/14 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Pencil className="w-3 h-3 shrink-0" aria-hidden="true" />
                  <span>링크 수정</span>
                </button>
              )}
            </div>
            <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
              {portion.chaptersCount}개 장 · 총 {portion.totalVerses}절 수록
            </p>
          </div>

          {/* Font Size Controls */}
          <div className="flex items-center gap-1 bg-[#F7F4EE] p-1 rounded-md border border-stone-200 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => onChangeFontScale('sm')}
              aria-label="글자 작게"
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                fontScale === 'sm'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Minus className="w-3 h-3" aria-hidden="true" />
              <span>작게</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeFontScale('md')}
              aria-label="글자 보통"
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                fontScale === 'md'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              보통
            </button>
            <button
              type="button"
              onClick={() => onChangeFontScale('lg')}
              aria-label="글자 크게"
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                fontScale === 'lg'
                  ? 'bg-white text-stone-900 shadow-xs'
                  : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              <Plus className="w-3 h-3" aria-hidden="true" />
              <span>크게</span>
            </button>
          </div>
        </div>

        {scriptureVideoFeedback && !isEditingScriptureVideo && (
          <p
            className={`mb-4 text-xs font-medium ${
              scriptureVideoFeedback.type === 'success'
                ? 'text-emerald-700'
                : 'text-red-700'
            }`}
          >
            {scriptureVideoFeedback.message}
          </p>
        )}

        {isAdmin && isEditingScriptureVideo && (
          <form
            onSubmit={handleSaveScriptureVideo}
            className="mb-6 p-4 rounded-md border border-stone-200 bg-[#FBF9F5] space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-stone-800">
                성경 본문 유튜브 링크 설정 ({portion.koreanName})
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsEditingScriptureVideo(false);
                  setScriptureVideoFeedback(null);
                }}
                aria-label="성경 본문 유튜브 설정 닫기"
                className="p-1 text-stone-400 hover:text-stone-800 rounded cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="scripture-video-url-input"
                className="block text-xs font-medium text-stone-700"
              >
                유튜브 링크 (비워두면 연결 해제)
              </label>
              <input
                id="scripture-video-url-input"
                type="url"
                value={draftScriptureVideoUrl}
                onChange={(e) => setDraftScriptureVideoUrl(e.target.value)}
                maxLength={VIDEO_URL_MAX_LENGTH}
                placeholder="https://www.youtube.com/watch?v=... 또는 https://youtu.be/..."
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
              />
              {draftScriptureVideoUrl.trim() && (
                <p
                  className={`text-[11px] ${
                    draftScriptureYoutubeId ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {draftScriptureYoutubeId
                    ? `유튜브 영상 ID 확인됨: ${draftScriptureYoutubeId}`
                    : '유효한 유튜브 링크(youtube.com 또는 youtu.be)를 입력해 주세요.'}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label
                htmlFor="scripture-video-title-input"
                className="block text-xs font-medium text-stone-700"
              >
                영상 제목 (선택)
              </label>
              <input
                id="scripture-video-title-input"
                type="text"
                value={draftScriptureVideoTitle}
                onChange={(e) => setDraftScriptureVideoTitle(e.target.value)}
                maxLength={VIDEO_TITLE_MAX_LENGTH}
                placeholder="예: 봐예쩨 성경 본문 낭독"
                className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            {scriptureVideoFeedback && (
              <p
                className={`text-xs font-medium ${
                  scriptureVideoFeedback.type === 'success'
                    ? 'text-emerald-700'
                    : 'text-red-700'
                }`}
              >
                {scriptureVideoFeedback.message}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div>
                {hasScriptureVideo && (
                  <button
                    type="button"
                    disabled={scriptureVideoSaving}
                    onClick={() => void handleResetScriptureVideo()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>링크 삭제</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={scriptureVideoSaving}
                  onClick={() => {
                    setIsEditingScriptureVideo(false);
                    setScriptureVideoFeedback(null);
                  }}
                  className="px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={scriptureVideoSaving}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{scriptureVideoSaving ? '저장 중...' : '저장하기'}</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {showScripturePlayer && scriptureYoutubeId && (
          <div className="mb-6 rounded-md border border-stone-200 bg-[#FBF9F5] p-3 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <YouTubeLogoIcon className="w-4 h-4 shrink-0" />
                <span className="text-xs font-semibold text-stone-800 truncate">
                  {portion.scriptureVideoTitle ||
                    `${portion.koreanName} 성경 본문 영상`}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {portion.scriptureVideoUrl && (
                  <a
                    href={portion.scriptureVideoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:underline underline-offset-4"
                  >
                    <span>유튜브에서 열기</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setShowScripturePlayer(false)}
                  aria-label="영상 닫기"
                  className="p-1 text-stone-400 hover:text-stone-800 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="aspect-video w-full overflow-hidden rounded-md border border-stone-200 bg-stone-950">
              <iframe
                className="w-full h-full"
                src={`https://www.youtube.com/embed/${scriptureYoutubeId}?rel=0`}
                title={
                  portion.scriptureVideoTitle ||
                  `${portion.koreanName} 성경 본문 영상`
                }
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}

        {/* Chapter Tabs */}
        {portion.chapters.length > 0 ? (
          <>
            <div
              role="tablist"
              aria-label="성경 장 선택"
              className="flex flex-wrap items-center gap-1.5 pb-6 border-b border-stone-200"
            >
              {portion.chapters.map((ch, idx) => (
                <button
                  key={`${portion.id}-ch-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={selectedChapterIdx === idx}
                  onClick={() => setSelectedChapterIdx(idx)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[36px] ${
                    selectedChapterIdx === idx
                      ? 'bg-[#1E3A8A] text-white'
                      : 'bg-[#F7F4EE] text-stone-700 hover:bg-stone-200/70'
                  }`}
                >
                  {ch.title.replace(/^\[|\]$/g, '').trim()}
                </button>
              ))}
              {portion.chapters.length > 1 && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedChapterIdx === -1}
                  onClick={() => setSelectedChapterIdx(-1)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[36px] ${
                    selectedChapterIdx === -1
                      ? 'bg-stone-900 text-white'
                      : 'bg-[#F7F4EE] text-stone-600 hover:bg-stone-200/70'
                  }`}
                >
                  전체 보기
                </button>
              )}
            </div>

            {/* Verse Prose List */}
            <div className="mt-6 space-y-10 max-w-prose">
              {visibleChapters.map((chapter, cIdx) => (
                <div key={`${portion.id}-content-${cIdx}`}>
                  <h3 className="font-serif-kr text-xl font-bold text-stone-900 mb-4 pb-2 border-b border-stone-100">
                    {chapter.title.replace(/^\[|\]$/g, '').trim()}
                  </h3>
                  <ol className="space-y-3.5">
                    {chapter.verses.map((verse, vIdx) => (
                      <li
                        key={`${cIdx}-${vIdx}`}
                        className={`flex items-baseline gap-3 font-serif-kr text-stone-800 ${verseTextClass}`}
                      >
                        <span className="text-xs font-sans font-semibold text-stone-400 tabular-nums w-7 text-right shrink-0 select-none">
                          {(chapter.startVerse ?? 1) + vIdx}
                        </span>
                        <span className="flex-1">{verse}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="py-12 text-center border border-stone-200 rounded-md bg-[#FBF9F5]">
            <p className="text-sm text-stone-600">
              이 주간의 상세 절 본문은 원본 노션 페이지에서 바로 확인하실 수 있습니다.
            </p>
            <a
              href={portion.notionUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:underline underline-offset-4"
            >
              <span>노션 원문 열기</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        )}
      </section>
    </article>
  );
};
