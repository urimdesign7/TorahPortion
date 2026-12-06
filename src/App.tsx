/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import torahData from './data/torahPortions.json';
import { FontScale, TorahPortion } from './types/torah';
import { findThisWeekIndex } from './utils/weekMatcher';
import { Header } from './components/Header';
import { WeekNavigator } from './components/WeekNavigator';
import { PortionReader } from './components/PortionReader';
import { PortionIndexRail } from './components/PortionIndexRail';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AdminAuthModal } from './components/AdminAuthModal';
import { DonationModal } from './components/DonationModal';
import { AdminPage } from './components/AdminPage';
import {
  trackAppInstallIfNeeded,
  trackVisitIfNeeded,
} from './utils/trafficTracker';
import { useAuthAdmin } from './hooks/useAuthAdmin';
import { usePortionVideoOverrides } from './hooks/usePortionVideoOverrides';
import { usePortionReadingOverrides } from './hooks/usePortionReadingOverrides';
import { usePortionScriptureVideos } from './hooks/usePortionScriptureVideos';
import { usePortionMemoryVerseVideos } from './hooks/usePortionMemoryVerseVideos';
import { useDonationSettings } from './hooks/useDonationSettings';
import {
  useWeeklySchedule,
  WeeklyScheduleConfig,
} from './hooks/useWeeklySchedule';

const COMPLETED_STORAGE_KEY = 'torah_completed_ids_v1';
const FONT_SCALE_STORAGE_KEY = 'torah_font_scale_v1';

const portions: TorahPortion[] = torahData as TorahPortion[];

function isAdminRouteActive(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.hash.startsWith('#/admin')) return true;
  try {
    return new URLSearchParams(window.location.search).get('page') === 'admin';
  } catch {
    return false;
  }
}

export default function App() {
  const today = useMemo(() => new Date(), []);
  const autoThisWeekIndex = useMemo(
    () => findThisWeekIndex(portions, today),
    [today]
  );

  const {
    user,
    isAdmin,
    isBootstrappedAdmin,
    adminCheckLoading,
    authError,
    adminMembers,
    signInWithGoogle,
    logout,
    grantAdminAccess,
    revokeAdminAccess,
  } = useAuthAdmin();

  const { weeklySchedule, saveWeeklySchedule, resetWeeklySchedule } =
    useWeeklySchedule(isAdmin);

  const thisWeekIndex = useMemo(() => {
    if (weeklySchedule.mode === 'manual' && weeklySchedule.primaryPortionId) {
      const idx = portions.findIndex(
        (p) => p.id === weeklySchedule.primaryPortionId
      );
      if (idx !== -1) return idx;
    }
    return autoThisWeekIndex;
  }, [weeklySchedule.mode, weeklySchedule.primaryPortionId, autoThisWeekIndex]);

  const doublePortionIndex = useMemo(() => {
    if (
      !weeklySchedule.isDoublePortion ||
      !weeklySchedule.secondaryPortionId
    ) {
      return null;
    }
    const idx = portions.findIndex(
      (p) => p.id === weeklySchedule.secondaryPortionId
    );
    if (idx === -1 || idx === thisWeekIndex) return null;
    return idx;
  }, [
    weeklySchedule.isDoublePortion,
    weeklySchedule.secondaryPortionId,
    thisWeekIndex,
  ]);

  const [currentView, setCurrentView] = useState<'reader' | 'admin'>(() =>
    isAdminRouteActive() ? 'admin' : 'reader'
  );
  const [selectedIndex, setSelectedIndex] = useState<number>(thisWeekIndex);
  const hasNavigatedManuallyRef = useRef<boolean>(false);
  const [isMobileIndexOpen, setIsMobileIndexOpen] = useState<boolean>(false);
  const [showVideoPlayer, setShowVideoPlayer] = useState<boolean>(false);
  const [showSecondaryVideoPlayer, setShowSecondaryVideoPlayer] =
    useState<boolean>(false);
  const [isAdminModalOpen, setIsAdminModalOpen] = useState<boolean>(false);
  const [isDonationModalOpen, setIsDonationModalOpen] = useState<boolean>(false);

  useEffect(() => {
    if (!hasNavigatedManuallyRef.current) {
      setSelectedIndex(thisWeekIndex);
    }
  }, [thisWeekIndex]);

  const handleSaveWeeklySchedule = useCallback(
    async (config: WeeklyScheduleConfig) => {
      const resolvedPrimaryId =
        config.mode === 'manual'
          ? config.primaryPortionId
          : portions[autoThisWeekIndex]?.id || '';
      await saveWeeklySchedule(config, resolvedPrimaryId);
    },
    [saveWeeklySchedule, autoThisWeekIndex]
  );

  const { overridesMap, saveVideoOverride, resetVideoOverride } =
    usePortionVideoOverrides(isAdmin);
  const { readingOverridesMap, saveReadingOverride, resetReadingOverride } =
    usePortionReadingOverrides(isAdmin);
  const { scriptureVideosMap, saveScriptureVideo, resetScriptureVideo } =
    usePortionScriptureVideos(isAdmin);
  const {
    memoryVerseVideosMap,
    saveMemoryVerseVideo,
    resetMemoryVerseVideo,
  } = usePortionMemoryVerseVideos(isAdmin);
  const { donationSettings, saveDonationSettings, resetDonationSettings } =
    useDonationSettings(isAdmin);

  const [completedIds, setCompletedIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(COMPLETED_STORAGE_KEY);
      if (saved) {
        return new Set(JSON.parse(saved) as string[]);
      }
    } catch {
      // ignore storage errors
    }
    return new Set();
  });

  const [fontScale, setFontScale] = useState<FontScale>(() => {
    try {
      const saved = localStorage.getItem(FONT_SCALE_STORAGE_KEY);
      if (saved === 'sm' || saved === 'md' || saved === 'lg') {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'md';
  });

  const mergedPortions = useMemo(() => {
    return portions.map((p) => {
      const videoOverride = overridesMap[p.id];
      const readingOverride = readingOverridesMap[p.id];
      const scriptureVideo = scriptureVideosMap[p.id];
      const memoryVerseVideo = memoryVerseVideosMap[p.id];
      if (
        !videoOverride &&
        !readingOverride &&
        !scriptureVideo &&
        !memoryVerseVideo
      ) {
        return p;
      }
      return {
        ...p,
        ...(videoOverride
          ? {
              videoUrl: videoOverride.videoUrl,
              videoTitle: videoOverride.videoTitle,
            }
          : {}),
        ...(readingOverride
          ? {
              parashahReading: readingOverride.parashahReading,
              haftarahReading: readingOverride.haftarahReading,
              britChadashahReading: readingOverride.britChadashahReading,
            }
          : {}),
        ...(scriptureVideo
          ? {
              scriptureVideoUrl: scriptureVideo.scriptureVideoUrl,
              scriptureVideoTitle: scriptureVideo.scriptureVideoTitle,
            }
          : {}),
        ...(memoryVerseVideo
          ? {
              memoryVerseVideoUrl: memoryVerseVideo.memoryVerseVideoUrl,
              memoryVerseVideoTitle: memoryVerseVideo.memoryVerseVideoTitle,
            }
          : {}),
      };
    });
  }, [
    overridesMap,
    readingOverridesMap,
    scriptureVideosMap,
    memoryVerseVideosMap,
  ]);

  const regularPortions = useMemo(
    () => mergedPortions.filter((p) => p.book !== '특별절기'),
    [mergedPortions]
  );
  const feastPortions = useMemo(
    () => mergedPortions.filter((p) => p.book === '특별절기'),
    [mergedPortions]
  );

  const currentPortion = mergedPortions[selectedIndex] || mergedPortions[0];
  const currentVideoOverride = currentPortion
    ? overridesMap[currentPortion.id]
    : undefined;
  const currentReadingOverride = currentPortion
    ? readingOverridesMap[currentPortion.id]
    : undefined;
  const currentScriptureVideo = currentPortion
    ? scriptureVideosMap[currentPortion.id]
    : undefined;
  const currentMemoryVerseVideo = currentPortion
    ? memoryVerseVideosMap[currentPortion.id]
    : undefined;

  const isCurrentFeast = currentPortion?.book === '특별절기';
  const activeGroup = isCurrentFeast ? feastPortions : regularPortions;
  const activeGroupPos = activeGroup.findIndex(
    (p) => p.id === currentPortion?.id
  );
  const prevPortion =
    activeGroupPos > 0 ? activeGroup[activeGroupPos - 1] : null;
  const nextPortion =
    activeGroupPos >= 0 && activeGroupPos < activeGroup.length - 1
      ? activeGroup[activeGroupPos + 1]
      : null;
  const isCurrentWeek = selectedIndex === thisWeekIndex;
  const doublePortion =
    doublePortionIndex !== null
      ? mergedPortions[doublePortionIndex] || null
      : null;
  const isShowingDoublePortionPair = Boolean(isCurrentWeek && doublePortion);

  const doubleVideoOverride = doublePortion
    ? overridesMap[doublePortion.id]
    : undefined;
  const doubleReadingOverride = doublePortion
    ? readingOverridesMap[doublePortion.id]
    : undefined;
  const doubleScriptureVideo = doublePortion
    ? scriptureVideosMap[doublePortion.id]
    : undefined;
  const doubleMemoryVerseVideo = doublePortion
    ? memoryVerseVideosMap[doublePortion.id]
    : undefined;
  const isDoubleFeast = doublePortion?.book === '특별절기';
  const doubleActiveGroup = isDoubleFeast ? feastPortions : regularPortions;
  const doubleActiveGroupPos = doublePortion
    ? doubleActiveGroup.findIndex((p) => p.id === doublePortion.id)
    : -1;

  const handlePrev = useCallback(() => {
    if (!prevPortion) return;
    hasNavigatedManuallyRef.current = true;
    setShowVideoPlayer(false);
    setShowSecondaryVideoPlayer(false);
    setSelectedIndex(prevPortion.index);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [prevPortion]);

  const handleNext = useCallback(() => {
    if (!nextPortion) return;
    hasNavigatedManuallyRef.current = true;
    setShowVideoPlayer(false);
    setShowSecondaryVideoPlayer(false);
    setSelectedIndex(nextPortion.index);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [nextPortion]);

  const handleThisWeek = useCallback(() => {
    hasNavigatedManuallyRef.current = true;
    setShowVideoPlayer(false);
    setShowSecondaryVideoPlayer(false);
    setSelectedIndex(thisWeekIndex);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [thisWeekIndex]);

  const handleOpenThisWeekVideo = useCallback(() => {
    hasNavigatedManuallyRef.current = true;
    setSelectedIndex(thisWeekIndex);
    setShowVideoPlayer(true);
    setTimeout(() => {
      document.getElementById('teaching')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }, 60);
  }, [thisWeekIndex]);

  const handleSelectIndex = useCallback((idx: number) => {
    hasNavigatedManuallyRef.current = true;
    setShowVideoPlayer(false);
    setShowSecondaryVideoPlayer(false);
    setSelectedIndex(idx);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleCompleted = useCallback((id: string) => {
    setCompletedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      try {
        localStorage.setItem(
          COMPLETED_STORAGE_KEY,
          JSON.stringify(Array.from(next))
        );
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const handleChangeFontScale = useCallback((scale: FontScale) => {
    setFontScale(scale);
    try {
      localStorage.setItem(FONT_SCALE_STORAGE_KEY, scale);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Sync hash routing (#/admin) and track anonymous session visit on initial reader load
  useEffect(() => {
    const handleHashChange = () => {
      setCurrentView(isAdminRouteActive() ? 'admin' : 'reader');
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (currentView !== 'admin') {
      void trackVisitIfNeeded(portions[thisWeekIndex]?.id);
    }
  }, [currentView, thisWeekIndex]);

  useEffect(() => {
    const handleAppInstalled = () => {
      void trackAppInstallIfNeeded();
    };
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleOpenAdminPage = useCallback(() => {
    setCurrentView('admin');
    if (window.location.hash !== '#/admin') {
      window.location.hash = '#/admin';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleExitAdminPage = useCallback(() => {
    setCurrentView('reader');
    if (window.location.hash.startsWith('#/admin')) {
      window.history.replaceState(
        null,
        '',
        window.location.pathname + window.location.search
      );
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToPortionFromAdmin = useCallback(
    (idx: number) => {
      hasNavigatedManuallyRef.current = true;
      setShowVideoPlayer(false);
      setShowSecondaryVideoPlayer(false);
      setSelectedIndex(idx);
      handleExitAdminPage();
    },
    [handleExitAdminPage]
  );

  // Keyboard navigation: ArrowLeft = 이전, ArrowRight = 다음, Home = 이번 주
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (currentView === 'admin') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'Home') {
        e.preventDefault();
        handleThisWeek();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentView, handlePrev, handleNext, handleThisWeek]);

  if (!currentPortion) {
    return (
      <div className="min-h-screen flex items-center justify-center p-8 text-stone-600">
        토라포션 데이터를 불러올 수 없습니다.
      </div>
    );
  }

  return (
    <>
      {currentView === 'admin' ? (
        <AdminPage
          portions={mergedPortions}
          basePortions={portions}
          thisWeekIndex={thisWeekIndex}
          autoThisWeekIndex={autoThisWeekIndex}
          doublePortionIndex={doublePortionIndex}
          weeklySchedule={weeklySchedule}
          selectedIndex={selectedIndex}
          user={user}
          isAdmin={isAdmin}
          isBootstrappedAdmin={isBootstrappedAdmin}
          adminCheckLoading={adminCheckLoading}
          authError={authError}
          overridesMap={overridesMap}
          readingOverridesMap={readingOverridesMap}
          scriptureVideosMap={scriptureVideosMap}
          memoryVerseVideosMap={memoryVerseVideosMap}
          onSignIn={signInWithGoogle}
          onLogout={logout}
          onExitAdminPage={handleExitAdminPage}
          onJumpToPortionInReader={handleJumpToPortionFromAdmin}
          onOpenAdminModal={() => setIsAdminModalOpen(true)}
          onOpenDonationModal={() => setIsDonationModalOpen(true)}
          onSaveWeeklySchedule={handleSaveWeeklySchedule}
          onResetWeeklySchedule={resetWeeklySchedule}
          onSaveVideoOverride={saveVideoOverride}
          onResetVideoOverride={resetVideoOverride}
          onSaveReadingOverride={saveReadingOverride}
          onResetReadingOverride={resetReadingOverride}
          onSaveScriptureVideo={saveScriptureVideo}
          onResetScriptureVideo={resetScriptureVideo}
          onSaveMemoryVerseVideo={saveMemoryVerseVideo}
          onResetMemoryVerseVideo={resetMemoryVerseVideo}
        />
      ) : (
        <div id="top" className="min-h-screen bg-[#FBF9F5] text-stone-900 flex flex-col">
          <Header
            isCurrentWeek={isCurrentWeek}
            isSignedIn={Boolean(user)}
            isAdmin={isAdmin}
            onJumpToThisWeek={handleThisWeek}
            onOpenThisWeekVideo={handleOpenThisWeekVideo}
            onOpenMobileIndex={() => setIsMobileIndexOpen(true)}
            onOpenAdminModal={() => setIsAdminModalOpen(true)}
            onOpenAdminPage={handleOpenAdminPage}
            onOpenDonationModal={() => setIsDonationModalOpen(true)}
          />

          <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-8 py-6 sm:py-8">
            {/* Top Week Navigation Key Strip: 이전 · 이번 주 · 다음 */}
            <div className="mb-6 space-y-3">
              <div className="flex justify-end empty:hidden">
                <PWAInstallButton />
              </div>
              <WeekNavigator
                currentPortion={currentPortion}
                doublePortion={isShowingDoublePortionPair ? doublePortion : null}
                prevPortion={prevPortion}
                nextPortion={nextPortion}
                isCurrentWeek={isCurrentWeek}
                onPrev={handlePrev}
                onNext={handleNext}
                onThisWeek={handleThisWeek}
              />
            </div>

            {/* Asymmetric 2-Column Editorial Layout: 70% Reader / 30% Index Rail */}
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 lg:gap-8 items-start">
              <div className="space-y-6 min-w-0">
                {isShowingDoublePortionPair && doublePortion && (
                  <section
                    aria-label="이번 주 더블포션 안내"
                    className="bg-[#78350F]/8 border border-[#78350F]/25 rounded-lg px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-[#78350F]">
                        이번 주는 더블포션 주간입니다 (2개 본문 함께 읽기)
                      </p>
                      <p className="text-xs text-stone-700">
                        {currentPortion.koreanName} + {doublePortion.koreanName}
                        {doublePortion.book === '특별절기' ? ' (특별절기)' : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          document
                            .getElementById('portion-primary-top')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }
                        className="px-2.5 py-1 rounded border border-[#1E3A8A]/30 bg-white text-[#1E3A8A] font-medium hover:bg-[#1E3A8A]/5 cursor-pointer"
                      >
                        1. {currentPortion.koreanName}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          document
                            .getElementById('double-portion-secondary')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }
                        className="px-2.5 py-1 rounded border border-[#78350F]/30 bg-white text-[#78350F] font-medium hover:bg-[#78350F]/8 cursor-pointer"
                      >
                        2. {doublePortion.koreanName} 바로가기 ↓
                      </button>
                    </div>
                  </section>
                )}

                <PortionReader
                  portion={currentPortion}
                  isCurrentWeek={isCurrentWeek}
                  doublePortionRole={
                    isShowingDoublePortionPair ? 'primary' : undefined
                  }
                  isDoublePortionMember={
                    !isShowingDoublePortionPair &&
                    doublePortionIndex !== null &&
                    selectedIndex === doublePortionIndex
                  }
                  onViewCombinedDoublePortion={handleThisWeek}
                  isCompleted={completedIds.has(currentPortion.id)}
                  totalCount={activeGroup.length}
                  displayNumber={activeGroupPos >= 0 ? activeGroupPos + 1 : 1}
                  fontScale={fontScale}
                  showVideoPlayer={showVideoPlayer}
                  isAdmin={isAdmin}
                  hasVideoOverride={Boolean(currentVideoOverride)}
                  hasReadingOverride={Boolean(currentReadingOverride)}
                  hasScriptureVideo={Boolean(currentScriptureVideo)}
                  hasMemoryVerseVideo={Boolean(currentMemoryVerseVideo)}
                  onToggleVideoPlayer={() => setShowVideoPlayer((prev) => !prev)}
                  onChangeFontScale={handleChangeFontScale}
                  onToggleCompleted={handleToggleCompleted}
                  onSaveVideoOverride={saveVideoOverride}
                  onResetVideoOverride={resetVideoOverride}
                  onSaveReadingOverride={saveReadingOverride}
                  onResetReadingOverride={resetReadingOverride}
                  onSaveScriptureVideo={saveScriptureVideo}
                  onResetScriptureVideo={resetScriptureVideo}
                  onSaveMemoryVerseVideo={saveMemoryVerseVideo}
                  onResetMemoryVerseVideo={resetMemoryVerseVideo}
                />

                {isShowingDoublePortionPair && doublePortion && (
                  <PortionReader
                    key={`double-${doublePortion.id}`}
                    portion={doublePortion}
                    isCurrentWeek={true}
                    doublePortionRole="secondary"
                    isCompleted={completedIds.has(doublePortion.id)}
                    totalCount={doubleActiveGroup.length}
                    displayNumber={
                      doubleActiveGroupPos >= 0 ? doubleActiveGroupPos + 1 : 1
                    }
                    fontScale={fontScale}
                    showVideoPlayer={showSecondaryVideoPlayer}
                    isAdmin={isAdmin}
                    hasVideoOverride={Boolean(doubleVideoOverride)}
                    hasReadingOverride={Boolean(doubleReadingOverride)}
                    hasScriptureVideo={Boolean(doubleScriptureVideo)}
                    hasMemoryVerseVideo={Boolean(doubleMemoryVerseVideo)}
                    onToggleVideoPlayer={() =>
                      setShowSecondaryVideoPlayer((prev) => !prev)
                    }
                    onChangeFontScale={handleChangeFontScale}
                    onToggleCompleted={handleToggleCompleted}
                    onSaveVideoOverride={saveVideoOverride}
                    onResetVideoOverride={resetVideoOverride}
                    onSaveReadingOverride={saveReadingOverride}
                    onResetReadingOverride={resetReadingOverride}
                    onSaveScriptureVideo={saveScriptureVideo}
                    onResetScriptureVideo={resetScriptureVideo}
                    onSaveMemoryVerseVideo={saveMemoryVerseVideo}
                    onResetMemoryVerseVideo={resetMemoryVerseVideo}
                  />
                )}

                {/* Bottom Week Navigation Mirror */}
                <WeekNavigator
                  currentPortion={currentPortion}
                  doublePortion={isShowingDoublePortionPair ? doublePortion : null}
                  prevPortion={prevPortion}
                  nextPortion={nextPortion}
                  isCurrentWeek={isCurrentWeek}
                  onPrev={handlePrev}
                  onNext={handleNext}
                  onThisWeek={handleThisWeek}
                />
              </div>

              <PortionIndexRail
                portions={mergedPortions}
                selectedIndex={selectedIndex}
                thisWeekIndex={thisWeekIndex}
                doublePortionIndex={doublePortionIndex}
                completedIds={completedIds}
                onSelect={handleSelectIndex}
                isMobileOpen={isMobileIndexOpen}
                onCloseMobile={() => setIsMobileIndexOpen(false)}
              />
            </div>
          </main>

          <footer className="border-t border-stone-200 bg-[#F7F4EE]/60 mt-12">
            <div className="max-w-[1360px] mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
              <span>
                정규 토라포션 {regularPortions.length}주 · 특별절기{' '}
                {feastPortions.length}주 묵상 리더
              </span>
              <div className="flex flex-wrap items-center justify-center gap-4">
                <span>키보드 단축키: ← 이전 · Home 이번 주 · → 다음</span>
                <button
                  type="button"
                  onClick={() => setIsDonationModalOpen(true)}
                  className="text-[#78350F] hover:text-stone-900 font-medium underline underline-offset-4 cursor-pointer"
                >
                  후원하기 (자동 송금)
                </button>
                <button
                  type="button"
                  onClick={isAdmin ? handleOpenAdminPage : () => setIsAdminModalOpen(true)}
                  className="text-stone-600 hover:text-stone-900 underline underline-offset-4 cursor-pointer"
                >
                  {isAdmin ? '관리자' : '관리자 로그인'}
                </button>
                <a
                  href="https://noisy-zephyr-e51.notion.site/166f5a055c9d8027b90fcdf4dacfd617"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-stone-700 hover:text-stone-900 underline underline-offset-4"
                >
                  노션 전체 페이지
                </a>
              </div>
            </div>
          </footer>
        </div>
      )}

      <AdminAuthModal
        isOpen={isAdminModalOpen}
        onClose={() => setIsAdminModalOpen(false)}
        user={user}
        isAdmin={isAdmin}
        isBootstrappedAdmin={isBootstrappedAdmin}
        adminCheckLoading={adminCheckLoading}
        authError={authError}
        adminMembers={adminMembers}
        onSignIn={signInWithGoogle}
        onLogout={logout}
        onGrantAdmin={grantAdminAccess}
        onRevokeAdmin={revokeAdminAccess}
        onOpenAdminPage={handleOpenAdminPage}
      />

      <DonationModal
        isOpen={isDonationModalOpen}
        onClose={() => setIsDonationModalOpen(false)}
        donationSettings={donationSettings}
        isAdmin={isAdmin}
        onSaveDonationSettings={saveDonationSettings}
        onResetDonationSettings={resetDonationSettings}
        onOpenAdminLogin={() => setIsAdminModalOpen(true)}
      />

      <OfflineIndicator />
    </>
  );
}
