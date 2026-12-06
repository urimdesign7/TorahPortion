import React, { useState, useEffect, useMemo } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Globe,
  Heart,
  LogIn,
  LogOut,
  Monitor,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Smartphone,
  Tablet,
  Trash2,
  TrendingUp,
  Users,
  Video,
  Wallet,
  X,
  Plus,
  AlertCircle,
} from 'lucide-react';
import { BookFilter, TorahPortion } from '../types/torah';
import { VideoOverride } from '../hooks/usePortionVideoOverrides';
import { ReadingOverride } from '../hooks/usePortionReadingOverrides';
import { ScriptureVideoRecord } from '../hooks/usePortionScriptureVideos';
import { MemoryVerseVideoRecord } from '../hooks/usePortionMemoryVerseVideos';
import { useVisitAnalytics } from '../hooks/useVisitAnalytics';
import {
  DonationRecordItem,
  useDonationRecords,
} from '../hooks/useDonationRecords';
import {
  DEVICE_TYPE_LABELS,
  DISPLAY_MODE_LABELS,
  getKstDateKey,
  PLATFORM_OS_LABELS,
  SOURCE_CATEGORY_LABELS,
  SourceCategory,
} from '../utils/trafficTracker';
import {
  DONATION_AMOUNT_MAX,
  DONATION_AMOUNT_MIN,
  DONATION_CATEGORY_LABELS,
  DONATION_DONOR_MAX_LENGTH,
  DONATION_MEMO_MAX_LENGTH,
  DONATION_METHOD_LABELS,
  DonationCategory,
  DonationMethod,
  READING_RANGE_MAX_LENGTH,
  VIDEO_TITLE_MAX_LENGTH,
  VIDEO_URL_MAX_LENGTH,
} from '../utils/videoValidation';
import { WeeklyScheduleConfig } from '../hooks/useWeeklySchedule';

export type AdminMenuTab = 'portions' | 'feasts' | 'donations' | 'analytics';

interface AdminPageProps {
  portions: TorahPortion[];
  basePortions: TorahPortion[];
  thisWeekIndex: number;
  autoThisWeekIndex: number;
  doublePortionIndex: number | null;
  weeklySchedule: WeeklyScheduleConfig;
  selectedIndex: number;
  user: User | null;
  isAdmin: boolean;
  isBootstrappedAdmin: boolean;
  adminCheckLoading: boolean;
  authError: string | null;
  overridesMap: Record<string, VideoOverride>;
  readingOverridesMap: Record<string, ReadingOverride>;
  scriptureVideosMap: Record<string, ScriptureVideoRecord>;
  memoryVerseVideosMap: Record<string, MemoryVerseVideoRecord>;
  onSignIn: () => Promise<void>;
  onLogout: () => Promise<void>;
  onExitAdminPage: () => void;
  onJumpToPortionInReader: (index: number) => void;
  onOpenAdminModal: () => void;
  onOpenDonationModal: () => void;
  onSaveWeeklySchedule: (config: WeeklyScheduleConfig) => Promise<void>;
  onResetWeeklySchedule: () => Promise<void>;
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
    videoUrl: string,
    videoTitle: string
  ) => Promise<void>;
  onResetScriptureVideo: (portionId: string) => Promise<void>;
  onSaveMemoryVerseVideo: (
    portionId: string,
    videoUrl: string,
    videoTitle: string
  ) => Promise<void>;
  onResetMemoryVerseVideo: (portionId: string) => Promise<void>;
}

const CLASSIC_DOUBLE_PAIR_IDS: Record<string, string> = {
  '1bef5a05-5c9d-802b-8abb-e62618d31cdc': '1bef5a05-5c9d-802b-8abb-e62618d31cdd',
  '1bef5a05-5c9d-802b-8abb-e62618d31cdd': '1bef5a05-5c9d-802b-8abb-e62618d31cdc',
  '1e1f5a05-5c9d-80f7-bb78-da24673f882c': '1e1f5a05-5c9d-80f7-bb78-da24673f882d',
  '1e1f5a05-5c9d-80f7-bb78-da24673f882d': '1e1f5a05-5c9d-80f7-bb78-da24673f882c',
  '1e8f5a05-5c9d-8019-b1c8-e96093d1ce2f': '1e8f5a05-5c9d-8019-b1c8-e96093d1ce30',
  '1e8f5a05-5c9d-8019-b1c8-e96093d1ce30': '1e8f5a05-5c9d-8019-b1c8-e96093d1ce2f',
  '1f6f5a05-5c9d-80cf-b87d-f92f31e45069': '1f6f5a05-5c9d-80cf-b87d-f92f31e4506a',
  '1f6f5a05-5c9d-80cf-b87d-f92f31e4506a': '1f6f5a05-5c9d-80cf-b87d-f92f31e45069',
  '235f5a05-5c9d-8025-80e2-c8afb49635ae': '235f5a05-5c9d-8025-80e2-c8afb49635af',
  '235f5a05-5c9d-8025-80e2-c8afb49635af': '235f5a05-5c9d-8025-80e2-c8afb49635ae',
  '26df5a05-5c9d-80f8-8b6d-d3445ddbb153': '26df5a05-5c9d-80f8-8b6d-d3445ddbb154',
  '26df5a05-5c9d-80f8-8b6d-d3445ddbb154': '26df5a05-5c9d-80f8-8b6d-d3445ddbb153',
};

const REGULAR_BOOK_FILTERS: BookFilter[] = [
  '전체',
  '창세기',
  '출애굽기',
  '레위기',
  '민수기',
  '신명기',
];

const SOURCE_BAR_COLORS: Record<SourceCategory, string> = {
  kakaotalk: 'bg-amber-500',
  naver: 'bg-emerald-600',
  google: 'bg-[#1E3A8A]',
  direct: 'bg-stone-700',
  youtube: 'bg-red-600',
  social: 'bg-indigo-500',
  external: 'bg-stone-400',
};

function formatKstDateTime(ms: number): string {
  try {
    return new Intl.DateTimeFormat('ko-KR', {
      timeZone: 'Asia/Seoul',
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(ms));
  } catch {
    return '-';
  }
}

export const AdminPage: React.FC<AdminPageProps> = ({
  portions,
  basePortions,
  thisWeekIndex,
  autoThisWeekIndex,
  doublePortionIndex,
  weeklySchedule,
  selectedIndex,
  user,
  isAdmin,
  isBootstrappedAdmin,
  adminCheckLoading,
  authError,
  overridesMap,
  readingOverridesMap,
  scriptureVideosMap,
  memoryVerseVideosMap,
  onSignIn,
  onLogout,
  onExitAdminPage,
  onJumpToPortionInReader,
  onOpenAdminModal,
  onOpenDonationModal,
  onSaveWeeklySchedule,
  onResetWeeklySchedule,
  onSaveVideoOverride,
  onResetVideoOverride,
  onSaveReadingOverride,
  onResetReadingOverride,
  onSaveScriptureVideo,
  onResetScriptureVideo,
  onSaveMemoryVerseVideo,
  onResetMemoryVerseVideo,
}) => {
  const [activeTab, setActiveTab] = useState<AdminMenuTab>(() =>
    portions[selectedIndex]?.book === '특별절기' ? 'feasts' : 'portions'
  );
  const [copiedUid, setCopiedUid] = useState(false);

  // Portion selector state
  const [editingIndex, setEditingIndex] = useState<number>(selectedIndex);
  const [searchQuery, setSearchQuery] = useState('');
  const [bookFilter, setBookFilter] = useState<BookFilter>('전체');

  // Form states for selected portion
  const editingPortion = portions[editingIndex] || portions[0];
  const basePortion = basePortions[editingIndex] || basePortions[0];

  const [parashahInput, setParashahInput] = useState('');
  const [haftarahInput, setHaftarahInput] = useState('');
  const [britInput, setBritInput] = useState('');
  const [readingStatus, setReadingStatus] = useState<{
    saving: boolean;
    error: string | null;
    success: string | null;
  }>({ saving: false, error: null, success: null });

  const [lectureUrlInput, setLectureUrlInput] = useState('');
  const [lectureTitleInput, setLectureTitleInput] = useState('');
  const [lectureStatus, setLectureStatus] = useState<{
    saving: boolean;
    error: string | null;
    success: string | null;
  }>({ saving: false, error: null, success: null });

  const [memoryUrlInput, setMemoryUrlInput] = useState('');
  const [memoryTitleInput, setMemoryTitleInput] = useState('');
  const [memoryStatus, setMemoryStatus] = useState<{
    saving: boolean;
    error: string | null;
    success: string | null;
  }>({ saving: false, error: null, success: null });

  const [scriptureUrlInput, setScriptureUrlInput] = useState('');
  const [scriptureTitleInput, setScriptureTitleInput] = useState('');
  const [scriptureStatus, setScriptureStatus] = useState<{
    saving: boolean;
    error: string | null;
    success: string | null;
  }>({ saving: false, error: null, success: null });

  // Analytics hook (strictly gated inside hook on isAdmin)
  const {
    loading: analyticsLoading,
    error: analyticsError,
    lastFetchedAt,
    summary,
    refreshAnalytics,
  } = useVisitAnalytics(isAdmin);

  // Donation ledger hook (strictly gated inside hook on isAdmin)
  const {
    records: donationRecords,
    loading: donationsLoading,
    error: donationsError,
    lastFetchedAt: donationsLastFetchedAt,
    refreshRecords: refreshDonationRecords,
    createDonationRecord,
    updateDonationRecord,
    deleteDonationRecord,
  } = useDonationRecords(isAdmin);

  const [editingDonationId, setEditingDonationId] = useState<string | null>(null);
  const [confirmDeleteDonationId, setConfirmDeleteDonationId] = useState<string | null>(null);
  const [deletingDonationId, setDeletingDonationId] = useState<string | null>(null);
  const [donatedDateInput, setDonatedDateInput] = useState<string>(() => getKstDateKey());
  const [donorLabelInput, setDonorLabelInput] = useState<string>('');
  const [donationAmountInput, setDonationAmountInput] = useState<string>('');
  const [donationCategoryInput, setDonationCategoryInput] = useState<DonationCategory>('mission');
  const [donationMethodInput, setDonationMethodInput] = useState<DonationMethod>('kakaopay');
  const [donationMemoInput, setDonationMemoInput] = useState<string>('');
  const [donationFormStatus, setDonationFormStatus] = useState<{
    saving: boolean;
    error: string | null;
    success: string | null;
  }>({ saving: false, error: null, success: null });
  const [donationMonthFilter, setDonationMonthFilter] = useState<string>('all');
  const [donationCategoryFilter, setDonationCategoryFilter] = useState<'all' | DonationCategory>('all');
  const [donationSearchQuery, setDonationSearchQuery] = useState<string>('');

  // Sync form inputs whenever the selected portion or remote overrides change
  useEffect(() => {
    if (!editingPortion) return;
    setParashahInput(editingPortion.parashahReading || '');
    setHaftarahInput(editingPortion.haftarahReading || '');
    setBritInput(editingPortion.britChadashahReading || '');
    setLectureUrlInput(editingPortion.videoUrl || '');
    setLectureTitleInput(editingPortion.videoTitle || '');
    setMemoryUrlInput(editingPortion.memoryVerseVideoUrl || '');
    setMemoryTitleInput(editingPortion.memoryVerseVideoTitle || '');
    setScriptureUrlInput(editingPortion.scriptureVideoUrl || '');
    setScriptureTitleInput(editingPortion.scriptureVideoTitle || '');
    setReadingStatus({ saving: false, error: null, success: null });
    setLectureStatus({ saving: false, error: null, success: null });
    setMemoryStatus({ saving: false, error: null, success: null });
    setScriptureStatus({ saving: false, error: null, success: null });
  }, [editingPortion?.id]);

  const [scheduleModeInput, setScheduleModeInput] = useState<'auto' | 'manual'>(
    weeklySchedule.mode
  );
  const [primaryIdInput, setPrimaryIdInput] = useState<string>(
    weeklySchedule.primaryPortionId || portions[thisWeekIndex]?.id || ''
  );
  const [isDoubleInput, setIsDoubleInput] = useState<boolean>(
    weeklySchedule.isDoublePortion
  );
  const [secondaryIdInput, setSecondaryIdInput] = useState<string>(
    weeklySchedule.secondaryPortionId || ''
  );
  const [scheduleStatus, setScheduleStatus] = useState<{
    saving: boolean;
    error: string | null;
    success: string | null;
  }>({ saving: false, error: null, success: null });

  useEffect(() => {
    setScheduleModeInput(weeklySchedule.mode);
    setPrimaryIdInput(
      weeklySchedule.primaryPortionId || portions[thisWeekIndex]?.id || ''
    );
    setIsDoubleInput(weeklySchedule.isDoublePortion);
    setSecondaryIdInput(weeklySchedule.secondaryPortionId || '');
  }, [
    weeklySchedule.mode,
    weeklySchedule.primaryPortionId,
    weeklySchedule.isDoublePortion,
    weeklySchedule.secondaryPortionId,
    portions,
    thisWeekIndex,
  ]);

  const regularPortionsList = useMemo(
    () => portions.filter((p) => p.book !== '특별절기'),
    [portions]
  );
  const feastPortionsList = useMemo(
    () => portions.filter((p) => p.book === '특별절기'),
    [portions]
  );
  const regularPortionsCount = regularPortionsList.length;
  const feastPortionsCount = feastPortionsList.length;

  const activePrimaryPortion = portions[thisWeekIndex] || portions[0];
  const activeDoublePortion =
    doublePortionIndex !== null ? portions[doublePortionIndex] || null : null;
  const autoThisWeekPortion = portions[autoThisWeekIndex] || portions[0];

  const effectiveDraftPrimaryId =
    scheduleModeInput === 'manual'
      ? primaryIdInput
      : autoThisWeekPortion?.id || '';
  const classicPairId =
    CLASSIC_DOUBLE_PAIR_IDS[effectiveDraftPrimaryId] || '';
  const classicPairPortion = classicPairId
    ? portions.find((p) => p.id === classicPairId) || null
    : null;

  const handleSaveWeeklyScheduleForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setScheduleStatus({ saving: true, error: null, success: null });
    try {
      const nextPrimaryId =
        scheduleModeInput === 'manual'
          ? primaryIdInput || activePrimaryPortion?.id || ''
          : '';
      const nextSecondaryId = isDoubleInput ? secondaryIdInput : '';
      await onSaveWeeklySchedule({
        mode: scheduleModeInput,
        primaryPortionId: nextPrimaryId,
        isDoublePortion: isDoubleInput,
        secondaryPortionId: nextSecondaryId,
      });
      setScheduleStatus({
        saving: false,
        error: null,
        success: '이번 주 및 더블포션 기준이 저장되었습니다.',
      });
    } catch (error) {
      setScheduleStatus({
        saving: false,
        error:
          error instanceof Error
            ? error.message
            : '이번 주/더블포션 기준 저장 중 오류가 발생했습니다.',
        success: null,
      });
    }
  };

  const handleResetWeeklyScheduleForm = async () => {
    setScheduleStatus({ saving: true, error: null, success: null });
    try {
      await onResetWeeklySchedule();
      setScheduleStatus({
        saving: false,
        error: null,
        success: '달력 자동 계산 기본값으로 초기화되었습니다.',
      });
    } catch (error) {
      setScheduleStatus({
        saving: false,
        error:
          error instanceof Error
            ? error.message
            : '초기화 중 오류가 발생했습니다.',
        success: null,
      });
    }
  };

  const handleQuickSetThisWeek = async (portion: TorahPortion) => {
    setScheduleStatus({ saving: true, error: null, success: null });
    const isCurrentlyPinned =
      weeklySchedule.mode === 'manual' &&
      activePrimaryPortion?.id === portion.id;

    try {
      if (isCurrentlyPinned) {
        const autoPrimaryId = autoThisWeekPortion?.id || '';
        const keepDouble =
          weeklySchedule.isDoublePortion &&
          weeklySchedule.secondaryPortionId &&
          weeklySchedule.secondaryPortionId !== autoPrimaryId;
        await onSaveWeeklySchedule({
          mode: 'auto',
          primaryPortionId: '',
          isDoublePortion: Boolean(keepDouble),
          secondaryPortionId: keepDouble
            ? weeklySchedule.secondaryPortionId
            : '',
        });
        setScheduleStatus({
          saving: false,
          error: null,
          success: `'${portion.koreanName}' 수동 고정을 해제하고 달력 자동 계산으로 전환했습니다.`,
        });
      } else {
        const keepDouble =
          weeklySchedule.isDoublePortion &&
          weeklySchedule.secondaryPortionId &&
          weeklySchedule.secondaryPortionId !== portion.id;
        await onSaveWeeklySchedule({
          mode: 'manual',
          primaryPortionId: portion.id,
          isDoublePortion: Boolean(keepDouble),
          secondaryPortionId: keepDouble
            ? weeklySchedule.secondaryPortionId
            : '',
        });
        setScheduleStatus({
          saving: false,
          error: null,
          success: `'${portion.koreanName}'을(를) 이번 주 본문으로 지정했습니다.`,
        });
      }
    } catch (error) {
      setScheduleStatus({
        saving: false,
        error:
          error instanceof Error
            ? error.message
            : '이번 주 지정 중 오류가 발생했습니다.',
        success: null,
      });
    }
  };

  const handleQuickToggleDoublePortion = async (portion: TorahPortion) => {
    if (activePrimaryPortion?.id === portion.id) {
      setScheduleStatus({
        saving: false,
        error: `'${portion.koreanName}'은(는) 이미 이번 주 1번째 본문으로 선택되어 있습니다. 더블포션(2번째)에는 다른 포션이나 절기포션을 선택해 주세요.`,
        success: null,
      });
      return;
    }

    setScheduleStatus({ saving: true, error: null, success: null });
    const isCurrentlySecondary =
      weeklySchedule.isDoublePortion &&
      activeDoublePortion?.id === portion.id;

    try {
      await onSaveWeeklySchedule({
        mode: weeklySchedule.mode,
        primaryPortionId:
          weeklySchedule.mode === 'manual'
            ? weeklySchedule.primaryPortionId
            : '',
        isDoublePortion: !isCurrentlySecondary,
        secondaryPortionId: isCurrentlySecondary ? '' : portion.id,
      });
      setScheduleStatus({
        saving: false,
        error: null,
        success: isCurrentlySecondary
          ? '더블포션 지정을 해제했습니다.'
          : `'${portion.koreanName}'${
              portion.book === '특별절기' ? ' (특별절기)' : ''
            }을(를) 이번 주 더블포션(2번째)으로 선택했습니다.`,
      });
    } catch (error) {
      setScheduleStatus({
        saving: false,
        error:
          error instanceof Error
            ? error.message
            : '더블포션 선택 중 오류가 발생했습니다.',
        success: null,
      });
    }
  };

  const handleSelectAdminTab = (nextTab: AdminMenuTab) => {
    setActiveTab(nextTab);
    setSearchQuery('');
    if (nextTab === 'feasts') {
      if (portions[editingIndex]?.book !== '특별절기') {
        const firstFeastIdx = portions.findIndex((p) => p.book === '특별절기');
        if (firstFeastIdx !== -1) setEditingIndex(firstFeastIdx);
      }
    } else if (nextTab === 'portions') {
      if (portions[editingIndex]?.book === '특별절기') {
        setEditingIndex(thisWeekIndex);
      }
    }
  };

  const filteredPortions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const isFeastMode = activeTab === 'feasts';
    let groupPos = 0;

    return portions
      .map((portion, idx) => ({ portion, idx }))
      .filter(({ portion }) => {
        const isFeast = portion.book === '특별절기';
        return isFeastMode ? isFeast : !isFeast;
      })
      .map((entry) => {
        groupPos += 1;
        return { ...entry, displayPos: groupPos };
      })
      .filter(({ portion }) => {
        if (!isFeastMode && bookFilter !== '전체' && portion.book !== bookFilter) {
          return false;
        }
        if (!q) return true;
        return (
          portion.title.toLowerCase().includes(q) ||
          portion.koreanName.toLowerCase().includes(q) ||
          portion.weekLabel.toLowerCase().includes(q) ||
          portion.parashahReading.toLowerCase().includes(q) ||
          portion.meaning.toLowerCase().includes(q)
        );
      });
  }, [portions, activeTab, bookFilter, searchQuery]);

  const portionTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of portions) {
      map.set(p.id, `${p.title} (${p.weekLabel})`);
    }
    return map;
  }, [portions]);

  const currentKstMonth = useMemo(() => getKstDateKey().slice(0, 7), []);

  const donationSummary = useMemo(() => {
    let totalAmount = 0;
    let thisMonthAmount = 0;
    let thisMonthCount = 0;
    let missionAmount = 0;
    let operationAmount = 0;
    let sharedAmount = 0;
    let kakaopayCount = 0;
    let otherMethodCount = 0;
    const monthsSet = new Set<string>();

    for (const rec of donationRecords) {
      totalAmount += rec.amount;
      const monthKey = rec.donatedDate.slice(0, 7);
      if (monthKey) monthsSet.add(monthKey);
      if (monthKey === currentKstMonth) {
        thisMonthAmount += rec.amount;
        thisMonthCount += 1;
      }
      if (rec.category === 'mission') missionAmount += rec.amount;
      else if (rec.category === 'operation') operationAmount += rec.amount;
      else sharedAmount += rec.amount;

      if (rec.method === 'kakaopay') kakaopayCount += 1;
      else otherMethodCount += 1;
    }

    const availableMonths = Array.from(monthsSet).sort((a, b) =>
      b.localeCompare(a)
    );

    return {
      totalAmount,
      thisMonthAmount,
      thisMonthCount,
      missionAmount,
      operationAmount,
      sharedAmount,
      kakaopayCount,
      otherMethodCount,
      availableMonths,
    };
  }, [donationRecords, currentKstMonth]);

  const filteredDonationRecords = useMemo(() => {
    const q = donationSearchQuery.trim().toLowerCase();
    return donationRecords.filter((rec) => {
      if (
        donationMonthFilter !== 'all' &&
        !rec.donatedDate.startsWith(donationMonthFilter)
      ) {
        return false;
      }
      if (
        donationCategoryFilter !== 'all' &&
        rec.category !== donationCategoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        rec.donorLabel.toLowerCase().includes(q) ||
        rec.memo.toLowerCase().includes(q) ||
        rec.donatedDate.includes(q)
      );
    });
  }, [
    donationRecords,
    donationMonthFilter,
    donationCategoryFilter,
    donationSearchQuery,
  ]);

  const filteredDonationTotal = useMemo(
    () => filteredDonationRecords.reduce((sum, rec) => sum + rec.amount, 0),
    [filteredDonationRecords]
  );

  const resetDonationForm = () => {
    setEditingDonationId(null);
    setDonatedDateInput(getKstDateKey());
    setDonorLabelInput('');
    setDonationAmountInput('');
    setDonationCategoryInput('mission');
    setDonationMethodInput('kakaopay');
    setDonationMemoInput('');
  };

  const handleStartEditDonation = (record: DonationRecordItem) => {
    setEditingDonationId(record.recordId);
    setConfirmDeleteDonationId(null);
    setDonatedDateInput(record.donatedDate);
    setDonorLabelInput(record.donorLabel);
    setDonationAmountInput(String(record.amount));
    setDonationCategoryInput(record.category);
    setDonationMethodInput(record.method);
    setDonationMemoInput(record.memo);
    setDonationFormStatus({ saving: false, error: null, success: null });
  };

  const handleSaveDonationRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setDonationFormStatus({ saving: true, error: null, success: null });

    const payload = {
      donatedDate: donatedDateInput,
      donorLabel: donorLabelInput,
      amount: donationAmountInput,
      category: donationCategoryInput,
      method: donationMethodInput,
      memo: donationMemoInput,
    };

    try {
      if (editingDonationId) {
        await updateDonationRecord(editingDonationId, payload);
        resetDonationForm();
        setDonationFormStatus({
          saving: false,
          error: null,
          success: '후원내역이 수정되었습니다.',
        });
      } else {
        await createDonationRecord(payload);
        resetDonationForm();
        setDonationFormStatus({
          saving: false,
          error: null,
          success: '새 후원내역이 등록되었습니다.',
        });
      }
    } catch (error) {
      const rawMessage =
        error instanceof Error ? error.message : '후원내역 저장 중 오류가 발생했습니다.';
      const friendlyMessage = rawMessage.startsWith('{')
        ? '저장 권한 또는 입력 형식을 확인한 뒤 다시 시도해 주세요.'
        : rawMessage;
      setDonationFormStatus({
        saving: false,
        error: friendlyMessage,
        success: null,
      });
    }
  };

  const handleConfirmDeleteDonation = async (recordId: string) => {
    setDeletingDonationId(recordId);
    setDonationFormStatus((prev) => ({ ...prev, error: null, success: null }));
    try {
      await deleteDonationRecord(recordId);
      if (editingDonationId === recordId) {
        resetDonationForm();
      }
      setConfirmDeleteDonationId(null);
      setDonationFormStatus({
        saving: false,
        error: null,
        success: '후원내역이 삭제되었습니다.',
      });
    } catch (error) {
      const rawMessage =
        error instanceof Error ? error.message : '후원내역 삭제 중 오류가 발생했습니다.';
      const friendlyMessage = rawMessage.startsWith('{')
        ? '삭제 권한을 확인한 뒤 다시 시도해 주세요.'
        : rawMessage;
      setDonationFormStatus({
        saving: false,
        error: friendlyMessage,
        success: null,
      });
    } finally {
      setDeletingDonationId(null);
    }
  };

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveReading = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPortion) return;
    setReadingStatus({ saving: true, error: null, success: null });
    try {
      await onSaveReadingOverride(
        editingPortion.id,
        parashahInput,
        haftarahInput,
        britInput
      );
      setReadingStatus({
        saving: false,
        error: null,
        success: '주간 읽기 본문 범위가 저장되었습니다.',
      });
    } catch (error) {
      setReadingStatus({
        saving: false,
        error:
          error instanceof Error
            ? error.message
            : '본문 범위 저장 중 오류가 발생했습니다.',
        success: null,
      });
    }
  };

  const handleResetReading = async () => {
    if (!editingPortion || !basePortion) return;
    setReadingStatus({ saving: true, error: null, success: null });
    try {
      await onResetReadingOverride(editingPortion.id);
      setParashahInput(basePortion.parashahReading || '');
      setHaftarahInput(basePortion.haftarahReading || '');
      setBritInput(basePortion.britChadashahReading || '');
      setReadingStatus({
        saving: false,
        error: null,
        success: '기본 읽기 본문 범위로 복원되었습니다.',
      });
    } catch (error) {
      setReadingStatus({
        saving: false,
        error:
          error instanceof Error
            ? error.message
            : '기본값 복원 중 오류가 발생했습니다.',
        success: null,
      });
    }
  };

  const handleSaveLecture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPortion) return;
    setLectureStatus({ saving: true, error: null, success: null });
    try {
      await onSaveVideoOverride(
        editingPortion.id,
        lectureUrlInput,
        lectureTitleInput
      );
      setLectureStatus({
        saving: false,
        error: null,
        success: '해설 강의 유튜브 설정이 저장되었습니다.',
      });
    } catch (error) {
      setLectureStatus({
        saving: false,
        error:
          error instanceof Error
            ? error.message
            : '강의 링크 저장 중 오류가 발생했습니다.',
        success: null,
      });
    }
  };

  const handleResetLecture = async () => {
    if (!editingPortion || !basePortion) return;
    setLectureStatus({ saving: true, error: null, success: null });
    try {
      await onResetVideoOverride(editingPortion.id);
      setLectureUrlInput(basePortion.videoUrl || '');
      setLectureTitleInput(basePortion.videoTitle || '');
      setLectureStatus({
        saving: false,
        error: null,
        success: '기본 강의 영상으로 복원되었습니다.',
      });
    } catch (error) {
      setLectureStatus({
        saving: false,
        error:
          error instanceof Error
            ? error.message
            : '기본값 복원 중 오류가 발생했습니다.',
        success: null,
      });
    }
  };

  const handleSaveMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPortion) return;
    setMemoryStatus({ saving: true, error: null, success: null });
    try {
      await onSaveMemoryVerseVideo(
        editingPortion.id,
        memoryUrlInput,
        memoryTitleInput
      );
      setMemoryStatus({
        saving: false,
        error: null,
        success: '주간 암송 말씀 유튜브 링크가 저장되었습니다.',
      });
    } catch (error) {
      setMemoryStatus({
        saving: false,
        error:
          error instanceof Error
            ? error.message
            : '암송 말씀 링크 저장 중 오류가 발생했습니다.',
        success: null,
      });
    }
  };

  const handleResetMemory = async () => {
    if (!editingPortion) return;
    setMemoryStatus({ saving: true, error: null, success: null });
    try {
      await onResetMemoryVerseVideo(editingPortion.id);
      setMemoryUrlInput('');
      setMemoryTitleInput('');
      setMemoryStatus({
        saving: false,
        error: null,
        success: '암송 말씀 유튜브 링크가 삭제되었습니다.',
      });
    } catch (error) {
      setMemoryStatus({
        saving: false,
        error:
          error instanceof Error
            ? error.message
            : '삭제 중 오류가 발생했습니다.',
        success: null,
      });
    }
  };

  const handleSaveScripture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPortion) return;
    setScriptureStatus({ saving: true, error: null, success: null });
    try {
      await onSaveScriptureVideo(
        editingPortion.id,
        scriptureUrlInput,
        scriptureTitleInput
      );
      setScriptureStatus({
        saving: false,
        error: null,
        success: '성경 본문 읽기 유튜브 링크가 저장되었습니다.',
      });
    } catch (error) {
      setScriptureStatus({
        saving: false,
        error:
          error instanceof Error
            ? error.message
            : '성경 본문 링크 저장 중 오류가 발생했습니다.',
        success: null,
      });
    }
  };

  const handleResetScripture = async () => {
    if (!editingPortion) return;
    setScriptureStatus({ saving: true, error: null, success: null });
    try {
      await onResetScriptureVideo(editingPortion.id);
      setScriptureUrlInput('');
      setScriptureTitleInput('');
      setScriptureStatus({
        saving: false,
        error: null,
        success: '성경 본문 유튜브 링크가 삭제되었습니다.',
      });
    } catch (error) {
      setScriptureStatus({
        saving: false,
        error:
          error instanceof Error
            ? error.message
            : '삭제 중 오류가 발생했습니다.',
        success: null,
      });
    }
  };

  // --- Gate for unauthenticated or non-admin users ---
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#FBF9F5] text-stone-900 flex flex-col">
        <header className="bg-[#FBF9F5]/95 border-b border-stone-200">
          <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#1E3A8A]" aria-hidden="true" />
              <span className="font-serif-kr text-lg font-bold text-stone-900">
                주간 토라포션 관리자
              </span>
            </div>
            <button
              type="button"
              onClick={onExitAdminPage}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>리더로 돌아가기</span>
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-md bg-white border border-stone-200 rounded-lg shadow-sm overflow-hidden">
            <div className="px-6 py-5 border-b border-stone-200 bg-[#F7F4EE]">
              <h1 className="font-serif-kr text-xl font-bold text-stone-900">
                관리자 전용 페이지
              </h1>
              <p className="text-xs sm:text-sm text-stone-600 mt-1">
                토라포션 수정과 접속 통계는 인증된 관리자만 열람할 수 있습니다.
              </p>
            </div>

            <div className="p-6 space-y-4">
              {authError && (
                <div className="flex items-start gap-2 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}

              {!user ? (
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer min-h-[44px]"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>Google 계정으로 관리자 로그인</span>
                </button>
              ) : adminCheckLoading ? (
                <p className="text-sm text-stone-600 text-center py-4">
                  관리자 권한을 확인하고 있습니다...
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-md border border-amber-200 bg-amber-50/70 space-y-2">
                    <p className="text-xs font-semibold text-amber-900">
                      관리자 권한 없음 ({user.email || user.displayName})
                    </p>
                    <p className="text-xs text-amber-900/90 leading-relaxed">
                      현재 로그인된 계정은 관리자 목록에 등록되어 있지 않습니다. 권한이 필요한 경우 아래 UID를 주 관리자에게 전달해 주세요.
                    </p>
                    <div className="flex items-center gap-2">
                      <code className="flex-1 px-2.5 py-1.5 text-[11px] font-mono bg-white border border-amber-200 rounded text-stone-700 truncate">
                        {user.uid}
                      </code>
                      <button
                        type="button"
                        onClick={() => void handleCopyUid()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-amber-300 bg-white text-stone-800 hover:bg-amber-100/60 cursor-pointer shrink-0"
                      >
                        {copiedUid ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                            <span>복사됨</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>UID 복사</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={onExitAdminPage}
                      className="px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      리더로 돌아가기
                    </button>
                    <button
                      type="button"
                      onClick={() => void onLogout()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>다른 계정으로 로그인</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>
    );
  }

  const maxDailyCount = Math.max(
    1,
    ...summary.dailySeries.map((point) => point.count)
  );

  const hasReadingOverride = Boolean(
    editingPortion && readingOverridesMap[editingPortion.id]
  );
  const hasLectureOverride = Boolean(
    editingPortion && overridesMap[editingPortion.id]
  );
  const hasMemoryVideo = Boolean(
    editingPortion && memoryVerseVideosMap[editingPortion.id]
  );
  const hasScriptureVideo = Boolean(
    editingPortion && scriptureVideosMap[editingPortion.id]
  );

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-stone-900 flex flex-col">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-stone-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExitAdminPage}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer shrink-0 min-h-[38px]"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">리더로 돌아가기</span>
              <span className="sm:hidden">리더</span>
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-5 h-5 text-[#1E3A8A] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <h1 className="font-serif-kr text-base sm:text-lg font-bold text-stone-900 truncate">
                  토라포션 관리자 페이지
                </h1>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden lg:inline text-xs text-stone-500 mr-1">
              {user?.email} ({isBootstrappedAdmin ? '주 관리자' : '공동 관리자'})
            </span>
            <button
              type="button"
              onClick={onOpenDonationModal}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium rounded-md border border-[#78350F]/30 bg-[#78350F]/8 text-[#78350F] hover:bg-[#78350F]/14 transition-colors cursor-pointer min-h-[38px]"
            >
              <Heart className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">후원 설정</span>
            </button>
            <button
              type="button"
              onClick={onOpenAdminModal}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer min-h-[38px]"
            >
              <Users className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">권한 관리</span>
            </button>
            <button
              type="button"
              onClick={() => void onLogout()}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer min-h-[38px]"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">로그아웃</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-8 py-6 grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-6 items-start">
        {/* Left Navigation Menu */}
        <aside className="bg-white border border-stone-200 rounded-lg p-2.5 lg:sticky lg:top-22 space-y-1">
          <p className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-stone-400">
            관리 메뉴
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={() => handleSelectAdminTab('portions')}
              className={`w-full flex items-center justify-center lg:justify-start gap-2 px-3 py-2.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'portions'
                  ? 'bg-[#1E3A8A] text-white'
                  : 'text-stone-700 hover:bg-[#F7F4EE]'
              }`}
            >
              <Edit3 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>토라포션 수정</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectAdminTab('feasts')}
              className={`w-full flex items-center justify-center lg:justify-start gap-2 px-3 py-2.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'feasts'
                  ? 'bg-[#78350F] text-white'
                  : 'text-stone-700 hover:bg-[#F7F4EE]'
              }`}
            >
              <Calendar className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>특별절기 관리</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectAdminTab('donations')}
              className={`w-full flex items-center justify-center lg:justify-start gap-2 px-3 py-2.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'donations'
                  ? 'bg-[#1E3A8A] text-white'
                  : 'text-stone-700 hover:bg-[#F7F4EE]'
              }`}
            >
              <Wallet className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>후원내역 관리</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectAdminTab('analytics')}
              className={`w-full flex items-center justify-center lg:justify-start gap-2 px-3 py-2.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-[#1E3A8A] text-white'
                  : 'text-stone-700 hover:bg-[#F7F4EE]'
              }`}
            >
              <BarChart3 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>접속통계</span>
            </button>
          </div>

          <div className="hidden lg:block pt-3 mt-3 border-t border-stone-200 px-3 pb-1 space-y-1.5 text-xs text-stone-500">
            <p className="font-medium text-stone-700">전체 데이터 요약</p>
            <p>정규 토라포션: {regularPortionsCount}주</p>
            <p>특별절기 주간: {feastPortionsCount}주</p>
            <p>후원 기록: {donationRecords.length.toLocaleString()}건</p>
            <p>
              수정된 본문 범위: {Object.keys(readingOverridesMap).length}건
            </p>
            <p>수정된 강의 영상: {Object.keys(overridesMap).length}건</p>
            <p>암송/성경 영상: {Object.keys(memoryVerseVideosMap).length + Object.keys(scriptureVideosMap).length}건</p>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 space-y-5">
          {(activeTab === 'portions' || activeTab === 'feasts') && (
            <section
              aria-label="이번 주 및 더블포션 기준 설정"
              className="bg-white border border-stone-200 rounded-lg overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-stone-200 bg-[#F7F4EE] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
                  <h2 className="text-sm font-bold text-stone-900">
                    이번 주 · 더블포션 기준 설정
                  </h2>
                  <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-stone-200 text-stone-700">
                    {weeklySchedule.mode === 'manual' ? '수동 지정' : '달력 자동'}
                  </span>
                  {activeDoublePortion && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#78350F]/12 text-[#78350F]">
                      더블포션 2개 표시 중
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-stone-700">
                  <span className="font-semibold text-[#1E3A8A]">
                    1번째: {activePrimaryPortion?.koreanName}
                    {activePrimaryPortion?.book === '특별절기' ? ' (특별절기)' : ''}
                  </span>
                  {activeDoublePortion && (
                    <>
                      <span className="text-stone-400">+</span>
                      <span className="font-semibold text-[#78350F]">
                        2번째: {activeDoublePortion.koreanName}
                        {activeDoublePortion.book === '특별절기' ? ' (특별절기)' : ''}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <form onSubmit={handleSaveWeeklyScheduleForm} className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Primary This Week */}
                  <div className="p-3.5 rounded-md border border-stone-200 bg-[#FBF9F5] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-stone-900">
                        1번째 본문 (이번 주 기준)
                      </span>
                      <div className="inline-flex rounded-md border border-stone-200 bg-white p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setScheduleModeInput('auto')}
                          className={`px-2.5 py-1 rounded font-medium cursor-pointer transition-colors ${
                            scheduleModeInput === 'auto'
                              ? 'bg-[#1E3A8A] text-white'
                              : 'text-stone-600 hover:text-stone-900'
                          }`}
                        >
                          달력 자동
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setScheduleModeInput('manual');
                            if (!primaryIdInput && activePrimaryPortion) {
                              setPrimaryIdInput(activePrimaryPortion.id);
                            }
                          }}
                          className={`px-2.5 py-1 rounded font-medium cursor-pointer transition-colors ${
                            scheduleModeInput === 'manual'
                              ? 'bg-[#1E3A8A] text-white'
                              : 'text-stone-600 hover:text-stone-900'
                          }`}
                        >
                          수동 선택
                        </button>
                      </div>
                    </div>

                    {scheduleModeInput === 'auto' ? (
                      <p className="text-xs text-stone-600 leading-relaxed py-1">
                        이번 주 자동 계산 결과:{' '}
                        <strong className="text-stone-900">
                          {autoThisWeekPortion?.koreanName}
                        </strong>{' '}
                        <span className="text-stone-500">
                          ({autoThisWeekPortion?.book} · {autoThisWeekPortion?.weekLabel})
                        </span>
                      </p>
                    ) : (
                      <select
                        aria-label="이번 주 1번째 본문 선택"
                        value={primaryIdInput}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setPrimaryIdInput(nextId);
                          if (secondaryIdInput === nextId) {
                            setSecondaryIdInput('');
                          }
                        }}
                        className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                      >
                        <optgroup label={`정규 토라포션 (${regularPortionsCount}주)`}>
                          {regularPortionsList.map((p, idx) => (
                            <option key={p.id} value={p.id}>
                              {idx + 1}. {p.koreanName} ({p.book} · {p.parashahReading})
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label={`특별절기 (${feastPortionsCount}주)`}>
                          {feastPortionsList.map((p, idx) => (
                            <option key={p.id} value={p.id}>
                              절기 {idx + 1}. {p.koreanName} ({p.weekLabel})
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    )}
                  </div>

                  {/* Secondary Double Portion */}
                  <div className="p-3.5 rounded-md border border-stone-200 bg-[#FBF9F5] space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs font-bold text-stone-900 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isDoubleInput}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setIsDoubleInput(checked);
                            if (checked && !secondaryIdInput && classicPairPortion) {
                              setSecondaryIdInput(classicPairPortion.id);
                            }
                          }}
                          className="w-4 h-4 rounded border-stone-300 text-[#78350F] focus:ring-[#78350F] cursor-pointer"
                        />
                        <span>2번째 본문 (더블포션 함께 보기)</span>
                      </label>

                      {classicPairPortion && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsDoubleInput(true);
                            setSecondaryIdInput(classicPairPortion.id);
                          }}
                          className="text-[11px] font-medium px-2 py-0.5 rounded border border-[#78350F]/35 bg-[#78350F]/8 text-[#78350F] hover:bg-[#78350F]/15 transition-colors cursor-pointer"
                        >
                          전통 짝 추천: +{classicPairPortion.koreanName}
                        </button>
                      )}
                    </div>

                    {isDoubleInput ? (
                      <select
                        aria-label="더블포션 2번째 본문 선택"
                        value={secondaryIdInput}
                        onChange={(e) => setSecondaryIdInput(e.target.value)}
                        className="w-full px-3 py-2 text-xs sm:text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#78350F]"
                      >
                        <option value="">
                          2번째 본문 선택 (토라포션 또는 특별절기)...
                        </option>
                        <optgroup label={`정규 토라포션 (${regularPortionsCount}주)`}>
                          {regularPortionsList.map((p, idx) => (
                            <option
                              key={p.id}
                              value={p.id}
                              disabled={p.id === effectiveDraftPrimaryId}
                            >
                              {idx + 1}. {p.koreanName} ({p.book} · {p.parashahReading})
                              {p.id === effectiveDraftPrimaryId ? ' [이번 주 1번째]' : ''}
                            </option>
                          ))}
                        </optgroup>
                        <optgroup label={`특별절기 (${feastPortionsCount}주)`}>
                          {feastPortionsList.map((p, idx) => (
                            <option
                              key={p.id}
                              value={p.id}
                              disabled={p.id === effectiveDraftPrimaryId}
                            >
                              절기 {idx + 1}. {p.koreanName} ({p.weekLabel})
                              {p.id === effectiveDraftPrimaryId ? ' [이번 주 1번째]' : ''}
                            </option>
                          ))}
                        </optgroup>
                      </select>
                    ) : (
                      <p className="text-xs text-stone-500 leading-relaxed py-1">
                        체크하면 이번 주에 2개의 토라포션(또는 절기포션)을 한 화면에서 함께 보여줍니다. 아래 목록에서 <strong>더블포션으로 선택</strong> 버튼으로도 바로 지정할 수 있습니다.
                      </p>
                    )}
                  </div>
                </div>

                {scheduleStatus.error && (
                  <p className="text-xs font-medium text-red-700">
                    {scheduleStatus.error}
                  </p>
                )}
                {scheduleStatus.success && (
                  <p className="text-xs font-medium text-emerald-700">
                    {scheduleStatus.success}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-stone-500">
                    ※ 저장 즉시 모든 방문자의 ‘이번 주’ 화면에 반영됩니다.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {(weeklySchedule.mode === 'manual' ||
                      weeklySchedule.isDoublePortion) && (
                      <button
                        type="button"
                        disabled={scheduleStatus.saving}
                        onClick={() => void handleResetWeeklyScheduleForm()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>자동 기본값 복원</span>
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={scheduleStatus.saving}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer disabled:opacity-50"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {scheduleStatus.saving ? '저장 중...' : '이번 주 · 더블포션 기준 저장'}
                      </span>
                    </button>
                  </div>
                </div>
              </form>
            </section>
          )}

          {activeTab === 'portions' || activeTab === 'feasts' ? (
            <div className="grid grid-cols-1 xl:grid-cols-[320px_minmax(0,1fr)] gap-6 items-start">
              {/* Portion / Feast Picker */}
              <section className="bg-white border border-stone-200 rounded-lg overflow-hidden">
                <div className="p-3.5 border-b border-stone-200 bg-[#F7F4EE] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-stone-900">
                      {activeTab === 'feasts'
                        ? `특별절기 주간 선택 (${filteredPortions.length})`
                        : `주차 선택 (${filteredPortions.length})`}
                    </h2>
                    {activeTab === 'portions' && (
                      <button
                        type="button"
                        onClick={() => setEditingIndex(thisWeekIndex)}
                        className="text-xs font-medium text-[#1E3A8A] hover:underline cursor-pointer"
                      >
                        이번 주 바로선택
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Search
                      className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        activeTab === 'feasts'
                          ? '절기명, 본문 검색...'
                          : '포션 이름, 성경 본문 검색...'
                      }
                      aria-label={
                        activeTab === 'feasts' ? '특별절기 검색' : '토라포션 검색'
                      }
                      className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                    />
                  </div>
                  {activeTab === 'portions' && (
                    <div className="flex flex-wrap gap-1">
                      {REGULAR_BOOK_FILTERS.map((book) => (
                        <button
                          key={book}
                          type="button"
                          onClick={() => setBookFilter(book)}
                          className={`px-2 py-1 text-[11px] font-medium rounded transition-colors cursor-pointer ${
                            bookFilter === book
                              ? 'bg-stone-900 text-white'
                              : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
                          }`}
                        >
                          {book}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <ul className="divide-y divide-stone-100 max-h-[540px] overflow-y-auto">
                  {filteredPortions.map(({ portion, idx, displayPos }) => {
                    const isSelected = idx === editingIndex;
                    const isThisWeek = idx === thisWeekIndex;
                    const isDoubleItem = idx === doublePortionIndex;
                    const isFeast = portion.book === '특별절기';
                    const modifiedTags = [
                      readingOverridesMap[portion.id] ? '범위' : null,
                      memoryVerseVideosMap[portion.id] ? '암송' : null,
                      overridesMap[portion.id] ? '강의' : null,
                      scriptureVideosMap[portion.id] ? '본문' : null,
                    ].filter(Boolean) as string[];

                    return (
                      <li key={portion.id}>
                        <button
                          type="button"
                          onClick={() => setEditingIndex(idx)}
                          className={`w-full text-left px-3.5 py-2.5 transition-colors cursor-pointer ${
                            isSelected
                              ? isFeast
                                ? 'bg-[#78350F]/8 border-l-4 border-[#78350F]'
                                : 'bg-[#1E3A8A]/8 border-l-4 border-[#1E3A8A]'
                              : 'hover:bg-[#F7F4EE]/80'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-stone-900 truncate">
                              {displayPos}. {portion.title}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              {isThisWeek && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#1E3A8A] text-white">
                                  이번 주
                                </span>
                              )}
                              {isDoubleItem && (
                                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#78350F] text-white">
                                  더블포션
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <span className="text-[11px] text-stone-500 truncate">
                              {portion.weekLabel} · {portion.parashahReading}
                            </span>
                            {modifiedTags.length > 0 && (
                              <span className="text-[10px] font-medium text-[#78350F] shrink-0">
                                {modifiedTags.join('·')}
                              </span>
                            )}
                          </div>
                        </button>
                      </li>
                    );
                  })}
                  {filteredPortions.length === 0 && (
                    <li className="px-4 py-8 text-center text-xs text-stone-500">
                      {activeTab === 'feasts'
                        ? '검색 조건에 맞는 특별절기가 없습니다.'
                        : '검색 조건에 맞는 토라포션이 없습니다.'}
                    </li>
                  )}
                </ul>
              </section>

              {/* Unified Portion Editor */}
              {editingPortion && (
                <div className="space-y-5">
                  <div className="bg-white border border-stone-200 rounded-lg p-5 flex flex-col gap-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
                          <span>{editingPortion.book}</span>
                          <span>·</span>
                          <span>{editingPortion.weekLabel}</span>
                          {editingIndex === thisWeekIndex && (
                            <span className="px-2 py-0.5 rounded bg-[#1E3A8A]/10 text-[#1E3A8A] font-semibold">
                              이번 주 1번째 ({weeklySchedule.mode === 'manual' ? '수동' : '자동'})
                            </span>
                          )}
                          {editingIndex === doublePortionIndex && (
                            <span className="px-2 py-0.5 rounded bg-[#78350F]/10 text-[#78350F] font-semibold">
                              더블포션 2번째 지정됨
                            </span>
                          )}
                        </div>
                        <h2 className="font-serif-kr text-xl sm:text-2xl font-bold text-stone-900 mt-1">
                          {editingPortion.title}{' '}
                          <span className="text-base font-normal text-stone-500">
                            {editingPortion.hebrewName}
                          </span>
                        </h2>
                        <p className="text-xs text-stone-500 mt-1">
                          {editingPortion.meaning}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJumpToPortionInReader(editingIndex)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 bg-[#FBF9F5] text-stone-800 hover:bg-stone-100 transition-colors cursor-pointer shrink-0 self-start sm:self-center"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>리더에서 바로 보기</span>
                      </button>
                    </div>

                    {/* 1-Click Check Buttons for 이번 주 & 더블포션 */}
                    <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={scheduleStatus.saving}
                        onClick={() => void handleQuickSetThisWeek(editingPortion)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer disabled:opacity-50 ${
                          weeklySchedule.mode === 'manual' && editingIndex === thisWeekIndex
                            ? 'bg-[#1E3A8A] border-[#1E3A8A] text-white hover:bg-[#172E6E]'
                            : editingIndex === thisWeekIndex
                            ? 'bg-[#1E3A8A]/10 border-[#1E3A8A]/35 text-[#1E3A8A] hover:bg-[#1E3A8A]/15'
                            : 'bg-white border-stone-300 text-stone-700 hover:bg-stone-50'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {weeklySchedule.mode === 'manual' && editingIndex === thisWeekIndex
                            ? '이번 주 수동 지정됨 (해제)'
                            : editingIndex === thisWeekIndex
                            ? '이번 주 자동 적용 중 (수동 고정 가능)'
                            : '이번 주로 지정'}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={
                          scheduleStatus.saving || editingIndex === thisWeekIndex
                        }
                        onClick={() =>
                          void handleQuickToggleDoublePortion(editingPortion)
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer disabled:opacity-50 ${
                          editingIndex === doublePortionIndex
                            ? 'bg-[#78350F] border-[#78350F] text-white hover:bg-[#5F290B]'
                            : 'bg-white border-[#78350F]/35 text-[#78350F] hover:bg-[#78350F]/8'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {editingIndex === doublePortionIndex
                            ? '더블포션(2번째) 선택됨 · 해제'
                            : editingPortion.book === '특별절기'
                            ? '더블포션(2번째 절기)으로 선택'
                            : '더블포션(2번째)으로 선택'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* 1. Weekly Scripture Reading Ranges */}
                  <section className="bg-white border border-stone-200 rounded-lg overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-stone-200 bg-[#F7F4EE] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
                        <h3 className="text-sm font-bold text-stone-900">
                          1. 주간 읽기 본문 범위
                        </h3>
                      </div>
                      {hasReadingOverride && (
                        <span className="text-[11px] font-medium text-[#78350F]">
                          관리자 수정됨
                        </span>
                      )}
                    </div>
                    <form onSubmit={handleSaveReading} className="p-5 space-y-3.5">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-stone-600 mb-1">
                            토라 (Parashah)
                          </label>
                          <input
                            type="text"
                            value={parashahInput}
                            onChange={(e) => setParashahInput(e.target.value)}
                            maxLength={READING_RANGE_MAX_LENGTH}
                            placeholder="예: 창세기 1:1 - 6:8"
                            className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-stone-600 mb-1">
                            선지서 (Haftarah)
                          </label>
                          <input
                            type="text"
                            value={haftarahInput}
                            onChange={(e) => setHaftarahInput(e.target.value)}
                            maxLength={READING_RANGE_MAX_LENGTH}
                            placeholder="예: 이사야 42:5 - 43:10"
                            className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-stone-600 mb-1">
                            신약 (Brit Chadashah)
                          </label>
                          <input
                            type="text"
                            value={britInput}
                            onChange={(e) => setBritInput(e.target.value)}
                            maxLength={READING_RANGE_MAX_LENGTH}
                            placeholder="예: 요한복음 1:1 - 1:18"
                            className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </div>
                      </div>
                      {readingStatus.error && (
                        <p className="text-xs text-red-700">{readingStatus.error}</p>
                      )}
                      {readingStatus.success && (
                        <p className="text-xs text-emerald-700">
                          {readingStatus.success}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {hasReadingOverride && (
                          <button
                            type="button"
                            disabled={readingStatus.saving}
                            onClick={() => void handleResetReading()}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>기본값 복원</span>
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={readingStatus.saving}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {readingStatus.saving ? '저장 중...' : '읽기 범위 저장'}
                          </span>
                        </button>
                      </div>
                    </form>
                  </section>

                  {/* 2. Lecture Video */}
                  <section className="bg-white border border-stone-200 rounded-lg overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-stone-200 bg-[#F7F4EE] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Video className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
                        <h3 className="text-sm font-bold text-stone-900">
                          2. 해설 강의 유튜브 링크 및 제목
                        </h3>
                      </div>
                      {hasLectureOverride && (
                        <span className="text-[11px] font-medium text-[#78350F]">
                          관리자 수정됨
                        </span>
                      )}
                    </div>
                    <form onSubmit={handleSaveLecture} className="p-5 space-y-3.5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-stone-600 mb-1">
                            유튜브 강의 URL
                          </label>
                          <input
                            type="url"
                            value={lectureUrlInput}
                            onChange={(e) => setLectureUrlInput(e.target.value)}
                            maxLength={VIDEO_URL_MAX_LENGTH}
                            placeholder="https://www.youtube.com/watch?v=..."
                            className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-stone-600 mb-1">
                            강의 제목
                          </label>
                          <input
                            type="text"
                            value={lectureTitleInput}
                            onChange={(e) => setLectureTitleInput(e.target.value)}
                            maxLength={VIDEO_TITLE_MAX_LENGTH}
                            placeholder="예: 브레쉬트 (태초에) 해설 강의"
                            className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </div>
                      </div>
                      {lectureStatus.error && (
                        <p className="text-xs text-red-700">{lectureStatus.error}</p>
                      )}
                      {lectureStatus.success && (
                        <p className="text-xs text-emerald-700">
                          {lectureStatus.success}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center justify-end gap-2">
                        {hasLectureOverride && (
                          <button
                            type="button"
                            disabled={lectureStatus.saving}
                            onClick={() => void handleResetLecture()}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>기본값 복원</span>
                          </button>
                        )}
                        <button
                          type="submit"
                          disabled={lectureStatus.saving}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {lectureStatus.saving ? '저장 중...' : '강의 영상 저장'}
                          </span>
                        </button>
                      </div>
                    </form>
                  </section>

                  {/* 3. Memory Verse Video & 4. Scripture Reading Video */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <section className="bg-white border border-stone-200 rounded-lg overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-stone-200 bg-[#F7F4EE] flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-stone-900">
                          3. 주간 암송 말씀 유튜브
                        </h3>
                        {hasMemoryVideo && (
                          <span className="text-[11px] font-medium text-[#78350F]">
                            연결됨
                          </span>
                        )}
                      </div>
                      <form onSubmit={handleSaveMemory} className="p-5 space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-stone-600 mb-1">
                            유튜브 URL
                          </label>
                          <input
                            type="url"
                            value={memoryUrlInput}
                            onChange={(e) => setMemoryUrlInput(e.target.value)}
                            maxLength={VIDEO_URL_MAX_LENGTH}
                            placeholder="https://youtu.be/..."
                            className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-stone-600 mb-1">
                            영상 제목 (선택)
                          </label>
                          <input
                            type="text"
                            value={memoryTitleInput}
                            onChange={(e) => setMemoryTitleInput(e.target.value)}
                            maxLength={VIDEO_TITLE_MAX_LENGTH}
                            placeholder="예: 이번 주 암송 말씀"
                            className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </div>
                        {memoryStatus.error && (
                          <p className="text-xs text-red-700">{memoryStatus.error}</p>
                        )}
                        {memoryStatus.success && (
                          <p className="text-xs text-emerald-700">
                            {memoryStatus.success}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          {hasMemoryVideo && (
                            <button
                              type="button"
                              disabled={memoryStatus.saving}
                              onClick={() => void handleResetMemory()}
                              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>삭제</span>
                            </button>
                          )}
                          <button
                            type="submit"
                            disabled={memoryStatus.saving}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer disabled:opacity-50"
                          >
                            <Save className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {memoryStatus.saving ? '저장 중...' : '암송 링크 저장'}
                            </span>
                          </button>
                        </div>
                      </form>
                    </section>

                    <section className="bg-white border border-stone-200 rounded-lg overflow-hidden">
                      <div className="px-5 py-3.5 border-b border-stone-200 bg-[#F7F4EE] flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-stone-900">
                          4. 성경 본문 읽기 유튜브
                        </h3>
                        {hasScriptureVideo && (
                          <span className="text-[11px] font-medium text-[#78350F]">
                            연결됨
                          </span>
                        )}
                      </div>
                      <form onSubmit={handleSaveScripture} className="p-5 space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-stone-600 mb-1">
                            유튜브 URL
                          </label>
                          <input
                            type="url"
                            value={scriptureUrlInput}
                            onChange={(e) => setScriptureUrlInput(e.target.value)}
                            maxLength={VIDEO_URL_MAX_LENGTH}
                            placeholder="https://youtu.be/..."
                            className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-stone-600 mb-1">
                            영상 제목 (선택)
                          </label>
                          <input
                            type="text"
                            value={scriptureTitleInput}
                            onChange={(e) => setScriptureTitleInput(e.target.value)}
                            maxLength={VIDEO_TITLE_MAX_LENGTH}
                            placeholder="예: 성경 본문 낭독"
                            className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                          />
                        </div>
                        {scriptureStatus.error && (
                          <p className="text-xs text-red-700">{scriptureStatus.error}</p>
                        )}
                        {scriptureStatus.success && (
                          <p className="text-xs text-emerald-700">
                            {scriptureStatus.success}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          {hasScriptureVideo && (
                            <button
                              type="button"
                              disabled={scriptureStatus.saving}
                              onClick={() => void handleResetScripture()}
                              className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>삭제</span>
                            </button>
                          )}
                          <button
                            type="submit"
                            disabled={scriptureStatus.saving}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] cursor-pointer disabled:opacity-50"
                          >
                            <Save className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {scriptureStatus.saving ? '저장 중...' : '본문 링크 저장'}
                            </span>
                          </button>
                        </div>
                      </form>
                    </section>
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'donations' ? (
            /* Tab 3: 후원내역 관리 (Admin-Only Ledger) */
            <div className="space-y-6">
              <div className="bg-white border border-stone-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif-kr text-xl font-bold text-stone-900">
                    후원내역 관리
                  </h2>
                  <p className="text-xs text-stone-500 mt-1">
                    카카오페이·계좌이체 등으로 접수된 후원 입금 내역을 기록하고 월별·용도별 합계를 관리합니다.
                    {donationsLastFetchedAt && (
                      <span className="ml-2">
                        · 최근 조회 {formatKstDateTime(donationsLastFetchedAt.getTime())}
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onOpenDonationModal}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#78350F]/30 bg-[#78350F]/8 text-[#78350F] hover:bg-[#78350F]/14 transition-colors cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>후원 송금 설정</span>
                  </button>
                  <button
                    type="button"
                    disabled={donationsLoading}
                    onClick={() => void refreshDonationRecords()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 bg-[#FBF9F5] text-stone-800 hover:bg-stone-100 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${donationsLoading ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{donationsLoading ? '불러오는 중...' : '새로고침'}</span>
                  </button>
                </div>
              </div>

              {donationsError && (
                <div className="flex items-start gap-2 p-4 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{donationsError}</span>
                </div>
              )}

              {/* Donation KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <p className="text-xs font-medium text-stone-500">누적 후원 총액</p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-bold text-stone-900 tabular-nums">
                    {donationSummary.totalAmount.toLocaleString()}
                    <span className="text-xs font-normal text-stone-500 ml-1">원</span>
                  </p>
                  <p className="text-[11px] text-stone-400 mt-1">
                    총 {donationRecords.length.toLocaleString()}건 기록
                  </p>
                </div>
                <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <p className="text-xs font-medium text-stone-500">이번 달 후원 합계</p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-bold text-[#1E3A8A] tabular-nums">
                    {donationSummary.thisMonthAmount.toLocaleString()}
                    <span className="text-xs font-normal text-stone-500 ml-1">원</span>
                  </p>
                  <p className="text-[11px] text-stone-400 mt-1">
                    {currentKstMonth} ({donationSummary.thisMonthCount}건)
                  </p>
                </div>
                <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <p className="text-xs font-medium text-stone-500">선교지원비 합계</p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-bold text-[#78350F] tabular-nums">
                    {donationSummary.missionAmount.toLocaleString()}
                    <span className="text-xs font-normal text-stone-500 ml-1">원</span>
                  </p>
                  <p className="text-[11px] text-stone-400 mt-1">
                    공동 배분 {donationSummary.sharedAmount.toLocaleString()}원
                  </p>
                </div>
                <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <p className="text-xs font-medium text-stone-500">운영비 합계</p>
                  <p className="mt-1.5 text-xl sm:text-2xl font-bold text-stone-900 tabular-nums">
                    {donationSummary.operationAmount.toLocaleString()}
                    <span className="text-xs font-normal text-stone-500 ml-1">원</span>
                  </p>
                  <p className="text-[11px] text-stone-400 mt-1">
                    카카오페이 {donationSummary.kakaopayCount}건 · 이체/기타 {donationSummary.otherMethodCount}건
                  </p>
                </div>
              </div>

              {/* Create / Edit Donation Form */}
              <section className="bg-white border border-stone-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-stone-200 bg-[#F7F4EE] flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Plus className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-stone-900">
                      {editingDonationId ? '후원내역 수정' : '새 후원내역 등록'}
                    </h3>
                  </div>
                  {editingDonationId && (
                    <button
                      type="button"
                      onClick={() => {
                        resetDonationForm();
                        setDonationFormStatus({ saving: false, error: null, success: null });
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-stone-900 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>수정 취소</span>
                    </button>
                  )}
                </div>

                <form onSubmit={handleSaveDonationRecord} className="p-5 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-stone-600 mb-1">
                        입금일
                      </label>
                      <input
                        type="date"
                        required
                        value={donatedDateInput}
                        onChange={(e) => setDonatedDateInput(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 mb-1">
                        후원자 표기명
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={DONATION_DONOR_MAX_LENGTH}
                        value={donorLabelInput}
                        onChange={(e) => setDonorLabelInput(e.target.value)}
                        placeholder="예: 김*수 / 익명"
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-medium text-stone-600">
                          금액 (원)
                        </label>
                        {Number(donationAmountInput) >= DONATION_AMOUNT_MIN && (
                          <span className="text-[11px] font-medium text-[#1E3A8A] tabular-nums">
                            {Number(donationAmountInput).toLocaleString()}원
                          </span>
                        )}
                      </div>
                      <input
                        type="number"
                        required
                        min={DONATION_AMOUNT_MIN}
                        max={DONATION_AMOUNT_MAX}
                        step={100}
                        value={donationAmountInput}
                        onChange={(e) => setDonationAmountInput(e.target.value)}
                        placeholder="예: 50000"
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 mb-1">
                        사용 구분
                      </label>
                      <select
                        value={donationCategoryInput}
                        onChange={(e) =>
                          setDonationCategoryInput(e.target.value as DonationCategory)
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                      >
                        <option value="mission">{DONATION_CATEGORY_LABELS.mission}</option>
                        <option value="operation">{DONATION_CATEGORY_LABELS.operation}</option>
                        <option value="shared">{DONATION_CATEGORY_LABELS.shared}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-stone-600 mb-1">
                        송금 수단
                      </label>
                      <select
                        value={donationMethodInput}
                        onChange={(e) =>
                          setDonationMethodInput(e.target.value as DonationMethod)
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 focus:outline-none focus:border-[#1E3A8A]"
                      >
                        <option value="kakaopay">{DONATION_METHOD_LABELS.kakaopay}</option>
                        <option value="transfer">{DONATION_METHOD_LABELS.transfer}</option>
                        <option value="cash">{DONATION_METHOD_LABELS.cash}</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-end gap-3">
                    <div className="flex-1">
                      <label className="block text-xs font-medium text-stone-600 mb-1">
                        메모 (선택)
                      </label>
                      <input
                        type="text"
                        maxLength={DONATION_MEMO_MAX_LENGTH}
                        value={donationMemoInput}
                        onChange={(e) => setDonationMemoInput(e.target.value)}
                        placeholder="예: 선교지 후원 지정, 감사 메시지 등 (계좌번호·연락처 입력 금지)"
                        className="w-full px-3 py-2 text-sm bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={donationFormStatus.saving}
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-xs font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer disabled:opacity-50 shrink-0 min-h-[38px]"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {donationFormStatus.saving
                          ? '저장 중...'
                          : editingDonationId
                            ? '수정 저장'
                            : '후원내역 등록'}
                      </span>
                    </button>
                  </div>

                  {donationFormStatus.error && (
                    <p className="text-xs text-red-700">{donationFormStatus.error}</p>
                  )}
                  {donationFormStatus.success && (
                    <p className="text-xs text-emerald-700">
                      {donationFormStatus.success}
                    </p>
                  )}
                </form>
              </section>

              {/* Filters & Ledger Table */}
              <section className="bg-white border border-stone-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-stone-200 bg-[#F7F4EE] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="월별 필터"
                      value={donationMonthFilter}
                      onChange={(e) => setDonationMonthFilter(e.target.value)}
                      className="px-2.5 py-1.5 text-xs bg-white border border-stone-300 rounded-md text-stone-800 focus:outline-none focus:border-[#1E3A8A]"
                    >
                      <option value="all">전체 기간</option>
                      {donationSummary.availableMonths.map((monthKey) => (
                        <option key={monthKey} value={monthKey}>
                          {monthKey}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="사용 구분 필터"
                      value={donationCategoryFilter}
                      onChange={(e) =>
                        setDonationCategoryFilter(
                          e.target.value as 'all' | DonationCategory
                        )
                      }
                      className="px-2.5 py-1.5 text-xs bg-white border border-stone-300 rounded-md text-stone-800 focus:outline-none focus:border-[#1E3A8A]"
                    >
                      <option value="all">전체 구분</option>
                      <option value="mission">{DONATION_CATEGORY_LABELS.mission}</option>
                      <option value="operation">{DONATION_CATEGORY_LABELS.operation}</option>
                      <option value="shared">{DONATION_CATEGORY_LABELS.shared}</option>
                    </select>
                    <div className="relative">
                      <Search
                        className="w-3.5 h-3.5 text-stone-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        type="text"
                        value={donationSearchQuery}
                        onChange={(e) => setDonationSearchQuery(e.target.value)}
                        placeholder="후원자명, 메모 검색..."
                        aria-label="후원내역 검색"
                        className="pl-8 pr-3 py-1.5 text-xs bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A] w-48 sm:w-56"
                      />
                    </div>
                  </div>
                  <div className="text-xs text-stone-700 font-medium tabular-nums">
                    조회 결과 {filteredDonationRecords.length.toLocaleString()}건 · 합계{' '}
                    <span className="font-bold text-[#1E3A8A]">
                      {filteredDonationTotal.toLocaleString()}원
                    </span>
                  </div>
                </div>

                {donationsLoading && donationRecords.length === 0 ? (
                  <p className="p-8 text-center text-xs text-stone-500">
                    후원내역을 불러오는 중입니다...
                  </p>
                ) : filteredDonationRecords.length === 0 ? (
                  <p className="p-8 text-center text-xs text-stone-500">
                    {donationRecords.length === 0
                      ? '아직 등록된 후원내역이 없습니다. 위 양식에서 첫 후원내역을 등록해 보세요.'
                      : '검색 또는 필터 조건에 일치하는 후원내역이 없습니다.'}
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-stone-200 bg-[#FBF9F5] text-stone-500">
                          <th className="py-2.5 px-4 font-medium whitespace-nowrap">입금일</th>
                          <th className="py-2.5 px-4 font-medium whitespace-nowrap">후원자 표기명</th>
                          <th className="py-2.5 px-4 font-medium whitespace-nowrap">사용 구분</th>
                          <th className="py-2.5 px-4 font-medium whitespace-nowrap">송금 수단</th>
                          <th className="py-2.5 px-4 font-medium text-right whitespace-nowrap">금액</th>
                          <th className="py-2.5 px-4 font-medium">메모</th>
                          <th className="py-2.5 px-4 font-medium text-right whitespace-nowrap">관리</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {filteredDonationRecords.map((rec) => {
                          const isEditingRow = editingDonationId === rec.recordId;
                          const isConfirmingDelete = confirmDeleteDonationId === rec.recordId;
                          const isDeletingRow = deletingDonationId === rec.recordId;

                          return (
                            <tr
                              key={rec.recordId}
                              className={
                                isEditingRow
                                  ? 'bg-[#1E3A8A]/6'
                                  : 'hover:bg-[#FBF9F5]'
                              }
                            >
                              <td className="py-3 px-4 text-stone-600 whitespace-nowrap tabular-nums">
                                {rec.donatedDate}
                              </td>
                              <td className="py-3 px-4 font-semibold text-stone-900 whitespace-nowrap">
                                {rec.donorLabel}
                              </td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded text-[11px] font-medium ${
                                    rec.category === 'mission'
                                      ? 'bg-[#78350F]/10 text-[#78350F]'
                                      : rec.category === 'operation'
                                        ? 'bg-[#1E3A8A]/10 text-[#1E3A8A]'
                                        : 'bg-stone-100 text-stone-700'
                                  }`}
                                >
                                  {DONATION_CATEGORY_LABELS[rec.category]}
                                </span>
                              </td>
                              <td className="py-3 px-4 text-stone-600 whitespace-nowrap">
                                {DONATION_METHOD_LABELS[rec.method]}
                              </td>
                              <td className="py-3 px-4 text-right font-bold text-stone-900 whitespace-nowrap tabular-nums">
                                {rec.amount.toLocaleString()}원
                              </td>
                              <td className="py-3 px-4 text-stone-600 max-w-[240px] truncate">
                                {rec.memo || '-'}
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                {isConfirmingDelete ? (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={isDeletingRow}
                                      onClick={() => void handleConfirmDeleteDonation(rec.recordId)}
                                      className="px-2 py-1 text-[11px] font-medium rounded bg-red-600 text-white hover:bg-red-700 cursor-pointer disabled:opacity-50"
                                    >
                                      {isDeletingRow ? '삭제 중' : '삭제 확인'}
                                    </button>
                                    <button
                                      type="button"
                                      disabled={isDeletingRow}
                                      onClick={() => setConfirmDeleteDonationId(null)}
                                      className="px-2 py-1 text-[11px] font-medium rounded border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer"
                                    >
                                      취소
                                    </button>
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleStartEditDonation(rec)}
                                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 cursor-pointer"
                                    >
                                      <Edit3 className="w-3 h-3" aria-hidden="true" />
                                      <span>수정</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteDonationId(rec.recordId)}
                                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-stone-300 bg-white text-red-700 hover:bg-red-50 cursor-pointer"
                                    >
                                      <Trash2 className="w-3 h-3" aria-hidden="true" />
                                      <span>삭제</span>
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="px-5 py-3 border-t border-stone-100 bg-[#FBF9F5] text-[11px] text-stone-500">
                  * 카카오페이 개인 송금 링크는 외부 결제 웹훅이 제공되지 않으므로 관리자 확인 후 직접 내역을 기록해 주세요. 계좌번호·연락처 등 민감한 개인정보 대신 마스킹 표기명(예: 김*수, 익명) 사용을 권장합니다.
                </div>
              </section>
            </div>
          ) : (
            /* Tab 4: 접속통계 & 유입경로 */
            <div className="space-y-6">
              <div className="bg-white border border-stone-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif-kr text-xl font-bold text-stone-900">
                    접속통계 및 유입경로
                  </h2>
                  <p className="text-xs text-stone-500 mt-1">
                    개인정보(IP·이메일·이름)를 저장하지 않는 세션 단위 익명 접속 통계입니다.
                    {lastFetchedAt && (
                      <span className="ml-2">
                        · 최근 조회 {formatKstDateTime(lastFetchedAt.getTime())}
                      </span>
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={analyticsLoading}
                  onClick={() => void refreshAnalytics()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 bg-[#FBF9F5] text-stone-800 hover:bg-stone-100 transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${analyticsLoading ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{analyticsLoading ? '불러오는 중...' : '새로고침'}</span>
                </button>
              </div>

              {analyticsError && (
                <div className="flex items-start gap-2 p-4 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{analyticsError}</span>
                </div>
              )}

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <p className="text-xs font-medium text-stone-500">오늘 방문</p>
                  <p className="mt-1.5 text-2xl font-bold text-stone-900 tabular-nums">
                    {summary.todayCount.toLocaleString()}
                    <span className="text-xs font-normal text-stone-500 ml-1">회</span>
                  </p>
                </div>
                <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <p className="text-xs font-medium text-stone-500">최근 7일 방문</p>
                  <p className="mt-1.5 text-2xl font-bold text-[#1E3A8A] tabular-nums">
                    {summary.last7DaysCount.toLocaleString()}
                    <span className="text-xs font-normal text-stone-500 ml-1">회</span>
                  </p>
                </div>
                <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <p className="text-xs font-medium text-stone-500">최근 30일 방문</p>
                  <p className="mt-1.5 text-2xl font-bold text-stone-900 tabular-nums">
                    {summary.last30DaysCount.toLocaleString()}
                    <span className="text-xs font-normal text-stone-500 ml-1">회</span>
                  </p>
                </div>
                <div className="bg-white border border-stone-200 rounded-lg p-4">
                  <p className="text-xs font-medium text-stone-500">누적 전체 방문</p>
                  <p className="mt-1.5 text-2xl font-bold text-[#78350F] tabular-nums">
                    {summary.totalVisitCount.toLocaleString()}
                    <span className="text-xs font-normal text-stone-500 ml-1">회</span>
                  </p>
                </div>
              </div>

              {/* PWA App Install & Standalone Launch Metrics */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="bg-white border border-stone-200 rounded-lg p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Download className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
                        <h3 className="text-sm font-bold text-stone-900">
                          앱(PWA) 설치 완료 현황
                        </h3>
                      </div>
                      <p className="text-[11px] text-stone-500 mt-1">
                        Android · PC 브라우저의 설치 완료 이벤트 기준
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-bold text-[#1E3A8A] tabular-nums">
                        {summary.totalInstallCount.toLocaleString()}
                        <span className="text-xs font-normal text-stone-500 ml-0.5">건</span>
                      </p>
                      <p className="text-[11px] text-stone-500 tabular-nums">
                        최근 30일 {summary.last30DaysInstallCount.toLocaleString()}건
                      </p>
                    </div>
                  </div>

                  {summary.platformOsStats.length === 0 ? (
                    <p className="text-xs text-stone-500 py-3 text-center bg-[#FBF9F5] rounded border border-stone-100">
                      아직 수집된 앱 설치 완료 기록이 없습니다.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {summary.platformOsStats.map((item) => (
                        <div key={item.platformOs} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-stone-800">
                              {item.label}
                            </span>
                            <span className="text-stone-600 tabular-nums">
                              {item.count.toLocaleString()}건 ({item.percentage}%)
                            </span>
                          </div>
                          <div className="h-2 w-full bg-stone-100 rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#1E3A8A]"
                              style={{ width: `${Math.max(4, item.percentage)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {summary.recentInstallEvents.length > 0 && (
                    <div className="pt-2 border-t border-stone-100">
                      <p className="text-[11px] font-medium text-stone-500 mb-1.5">
                        최근 설치 기록
                      </p>
                      <ul className="space-y-1">
                        {summary.recentInstallEvents.slice(0, 5).map((evt) => (
                          <li
                            key={evt.eventId}
                            className="flex items-center justify-between text-[11px] text-stone-600"
                          >
                            <span>
                              {PLATFORM_OS_LABELS[evt.platformOs]} · {DEVICE_TYPE_LABELS[evt.deviceType]}
                            </span>
                            <span className="tabular-nums text-stone-500">
                              {formatKstDateTime(evt.createdAtMs)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="text-[11px] text-stone-400 leading-relaxed">
                    * iPhone·iPad Safari의 &lsquo;홈 화면에 추가&rsquo;는 OS 정책상 설치 즉시 이벤트가 전송되지 않으며, 오른쪽 &lsquo;설치된 앱 실행 비율&rsquo;에서 실제 사용 현황을 확인할 수 있습니다.
                  </p>
                </section>

                <section className="bg-white border border-stone-200 rounded-lg p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Smartphone className="w-4 h-4 text-[#78350F]" aria-hidden="true" />
                        <h3 className="text-sm font-bold text-stone-900">
                          실행 형태 (설치된 앱 vs 웹 브라우저)
                        </h3>
                      </div>
                      <p className="text-[11px] text-stone-500 mt-1">
                        홈 화면 앱 아이콘 실행(iOS 포함)과 일반 웹 접속 비교
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-bold text-[#78350F] tabular-nums">
                        {summary.standalonePercentage}%
                      </p>
                      <p className="text-[11px] text-stone-500 tabular-nums">
                        앱 실행 {summary.standaloneCount.toLocaleString()}회
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-1">
                    {summary.displayModeStats.map((mode) => (
                      <div key={mode.displayMode} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-stone-800">
                            {mode.label}
                          </span>
                          <span className="text-stone-600 tabular-nums">
                            {mode.count.toLocaleString()}회 ({mode.percentage}%)
                          </span>
                        </div>
                        <div className="h-2.5 w-full bg-stone-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              mode.displayMode === 'standalone'
                                ? 'bg-[#78350F]'
                                : 'bg-stone-500'
                            }`}
                            style={{
                              width: `${mode.count > 0 ? Math.max(4, mode.percentage) : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* 14-Day Daily Trend Chart */}
              <section className="bg-white border border-stone-200 rounded-lg p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-stone-900">
                      최근 14일 일별 방문 추이
                    </h3>
                  </div>
                  <span className="text-xs text-stone-500">
                    최근 {summary.sampledCount}건 기준
                  </span>
                </div>
                <div className="h-44 flex items-end gap-1.5 sm:gap-2.5 pt-6 border-b border-stone-200 pb-2">
                  {summary.dailySeries.map((point) => {
                    const heightPct =
                      point.count === 0
                        ? 4
                        : Math.max(10, Math.round((point.count / maxDailyCount) * 100));
                    return (
                      <div
                        key={point.dateKey}
                        className="flex-1 flex flex-col items-center justify-end h-full min-w-0"
                        title={`${point.dateKey}: ${point.count}회`}
                      >
                        <span className="text-[10px] font-medium text-stone-500 mb-1 tabular-nums">
                          {point.count > 0 ? point.count : ''}
                        </span>
                        <div
                          className={`w-full max-w-[30px] rounded-t transition-all ${
                            point.count > 0 ? 'bg-[#1E3A8A]' : 'bg-stone-200'
                          }`}
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2.5">
                  {summary.dailySeries.map((point, idx) => (
                    <span
                      key={point.dateKey}
                      className={`flex-1 text-center text-[10px] text-stone-500 truncate ${
                        idx % 2 === 1 ? 'hidden sm:block' : ''
                      }`}
                    >
                      {point.label}
                    </span>
                  ))}
                </div>
              </section>

              {/* Referrer / Acquisition Channels */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="bg-white border border-stone-200 rounded-lg p-5 space-y-4">
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
                    <h3 className="text-sm font-bold text-stone-900">
                      유입경로 (채널별)
                    </h3>
                  </div>

                  {summary.sourceStats.length === 0 ? (
                    <p className="text-xs text-stone-500 py-6 text-center">
                      아직 수집된 유입경로 데이터가 없습니다.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {summary.sourceStats.map((item) => (
                        <div key={item.category} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-medium text-stone-800">
                              {item.label}
                            </span>
                            <span className="text-stone-600 tabular-nums">
                              {item.count.toLocaleString()}회 ({item.percentage}%)
                            </span>
                          </div>
                          <div className="h-2 w-full bg-stone-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                SOURCE_BAR_COLORS[item.category]
                              }`}
                              style={{ width: `${Math.max(4, item.percentage)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="bg-white border border-stone-200 rounded-lg p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-stone-900">
                      세부 유입 도메인 · UTM
                    </h3>
                    <span className="text-[11px] text-stone-500">상위 12개</span>
                  </div>

                  {summary.sourceDetailStats.length === 0 ? (
                    <p className="text-xs text-stone-500 py-6 text-center">
                      아직 수집된 유입 도메인 데이터가 없습니다.
                    </p>
                  ) : (
                    <ul className="divide-y divide-stone-100">
                      {summary.sourceDetailStats.map((item) => (
                        <li
                          key={`${item.category}-${item.detail}`}
                          className="py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-1.5 py-0.5 text-[10px] font-medium rounded bg-[#F7F4EE] border border-stone-200 text-stone-700 shrink-0">
                              {SOURCE_CATEGORY_LABELS[item.category].split(' ')[0]}
                            </span>
                            <span className="text-stone-800 font-medium truncate">
                              {item.detail}
                            </span>
                          </div>
                          <span className="text-stone-600 tabular-nums shrink-0">
                            {item.count.toLocaleString()}회 ({item.percentage}%)
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              {/* Device Distribution & Top Landing Portions */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <section className="bg-white border border-stone-200 rounded-lg p-5 space-y-4">
                  <h3 className="text-sm font-bold text-stone-900">
                    접속 기기 비율
                  </h3>
                  <div className="space-y-3">
                    {summary.deviceStats.map((device) => (
                      <div key={device.deviceType} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-stone-800">
                            {device.deviceType === 'mobile' ? (
                              <Smartphone className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                            ) : device.deviceType === 'tablet' ? (
                              <Tablet className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                            ) : (
                              <Monitor className="w-3.5 h-3.5 text-stone-500" aria-hidden="true" />
                            )}
                            <span>{device.label}</span>
                          </span>
                          <span className="text-stone-600 tabular-nums">
                            {device.count.toLocaleString()}회 ({device.percentage}%)
                          </span>
                        </div>
                        <div className="h-2 w-full bg-stone-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-stone-700"
                            style={{
                              width: `${device.count > 0 ? Math.max(4, device.percentage) : 0}%`,
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="bg-white border border-stone-200 rounded-lg p-5 space-y-4">
                  <h3 className="text-sm font-bold text-stone-900">
                    첫 방문 토라포션 상위
                  </h3>
                  {summary.topPortions.length === 0 ? (
                    <p className="text-xs text-stone-500 py-4 text-center">
                      아직 방문 기록이 없습니다.
                    </p>
                  ) : (
                    <ul className="divide-y divide-stone-100">
                      {summary.topPortions.map((item) => (
                        <li
                          key={item.portionId}
                          className="py-2 flex items-center justify-between gap-3 text-xs"
                        >
                          <span className="font-medium text-stone-800 truncate">
                            {portionTitleMap.get(item.portionId) ||
                              (item.portionId === 'home'
                                ? '기본 홈'
                                : item.portionId)}
                          </span>
                          <span className="text-stone-600 tabular-nums shrink-0">
                            {item.count.toLocaleString()}회 ({item.percentage}%)
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              {/* Recent Non-PII Visit Logs */}
              <section className="bg-white border border-stone-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3.5 border-b border-stone-200 bg-[#F7F4EE] flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-stone-900">
                    최근 접속 기록 (최근 25건)
                  </h3>
                  <span className="text-[11px] text-stone-500">
                    한국 표준시 (KST)
                  </span>
                </div>
                {summary.recentLogs.length === 0 ? (
                  <p className="p-6 text-center text-xs text-stone-500">
                    아직 기록된 접속 로그가 없습니다.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-stone-200 bg-[#FBF9F5] text-stone-500">
                          <th className="py-2.5 px-4 font-medium">방문 일시</th>
                          <th className="py-2.5 px-4 font-medium">유입경로</th>
                          <th className="py-2.5 px-4 font-medium">세부 출처</th>
                          <th className="py-2.5 px-4 font-medium">기기</th>
                          <th className="py-2.5 px-4 font-medium">실행 형태</th>
                          <th className="py-2.5 px-4 font-medium">방문 포션</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {summary.recentLogs.map((log) => (
                          <tr key={log.visitId} className="hover:bg-[#FBF9F5]">
                            <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap tabular-nums">
                              {formatKstDateTime(log.createdAtMs)}
                            </td>
                            <td className="py-2.5 px-4 font-medium text-stone-800 whitespace-nowrap">
                              {SOURCE_CATEGORY_LABELS[log.sourceCategory]}
                            </td>
                            <td className="py-2.5 px-4 text-stone-600 max-w-[220px] truncate">
                              {log.sourceDetail}
                            </td>
                            <td className="py-2.5 px-4 text-stone-600 whitespace-nowrap">
                              {DEVICE_TYPE_LABELS[log.deviceType]}
                            </td>
                            <td className="py-2.5 px-4 whitespace-nowrap">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[11px] font-medium ${
                                  log.displayMode === 'standalone'
                                    ? 'bg-[#78350F]/10 text-[#78350F]'
                                    : 'bg-stone-100 text-stone-600'
                                }`}
                              >
                                {DISPLAY_MODE_LABELS[log.displayMode]}
                              </span>
                            </td>
                            <td className="py-2.5 px-4 text-stone-700 max-w-[220px] truncate">
                              {portionTitleMap.get(log.portionId) ||
                                (log.portionId === 'home'
                                  ? '기본 홈'
                                  : log.portionId)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
