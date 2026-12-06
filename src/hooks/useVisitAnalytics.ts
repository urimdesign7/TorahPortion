import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  collection,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  Timestamp,
} from 'firebase/firestore';
import { db, OperationType, handleFirestoreError } from '../firebase';
import {
  DEVICE_TYPE_LABELS,
  DeviceType,
  DISPLAY_MODE_LABELS,
  DisplayMode,
  getKstDateKey,
  PLATFORM_OS_LABELS,
  PlatformOs,
  SOURCE_CATEGORY_LABELS,
  SourceCategory,
} from '../utils/trafficTracker';

export interface VisitLogRecord {
  visitId: string;
  dateKey: string;
  sourceCategory: SourceCategory;
  sourceDetail: string;
  deviceType: DeviceType;
  displayMode: DisplayMode;
  portionId: string;
  createdAtMs: number;
}

export interface AppInstallEventRecord {
  eventId: string;
  dateKey: string;
  deviceType: DeviceType;
  platformOs: PlatformOs;
  sourceCategory: SourceCategory;
  createdAtMs: number;
}

export interface DailyVisitPoint {
  dateKey: string;
  label: string;
  count: number;
}

export interface SourceStatItem {
  category: SourceCategory;
  label: string;
  count: number;
  percentage: number;
}

export interface SourceDetailStatItem {
  detail: string;
  category: SourceCategory;
  count: number;
  percentage: number;
}

export interface DeviceStatItem {
  deviceType: DeviceType;
  label: string;
  count: number;
  percentage: number;
}

export interface DisplayModeStatItem {
  displayMode: DisplayMode;
  label: string;
  count: number;
  percentage: number;
}

export interface PlatformOsStatItem {
  platformOs: PlatformOs;
  label: string;
  count: number;
  percentage: number;
}

export interface PortionVisitStat {
  portionId: string;
  count: number;
  percentage: number;
}

const VALID_CATEGORIES = new Set<SourceCategory>([
  'direct',
  'kakaotalk',
  'naver',
  'google',
  'youtube',
  'social',
  'external',
]);

const VALID_DEVICES = new Set<DeviceType>(['mobile', 'tablet', 'desktop']);
const VALID_PLATFORMS = new Set<PlatformOs>([
  'android',
  'windows',
  'macos',
  'linux',
  'ios',
  'other',
]);

function shiftKstDateKey(daysAgo: number): string {
  const now = new Date();
  const target = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  return getKstDateKey(target);
}

export function useVisitAnalytics(isAdmin: boolean) {
  const [logs, setLogs] = useState<VisitLogRecord[]>([]);
  const [installEvents, setInstallEvents] = useState<AppInstallEventRecord[]>([]);
  const [totalVisitCount, setTotalVisitCount] = useState<number>(0);
  const [totalInstallCount, setTotalInstallCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);

  const fetchAnalytics = useCallback(async () => {
    if (!isAdmin) {
      setLogs([]);
      setInstallEvents([]);
      setTotalVisitCount(0);
      setTotalInstallCount(0);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const logsCollection = collection(db, 'visit_logs');
      const logsQuery = query(
        logsCollection,
        orderBy('createdAt', 'desc'),
        limit(500)
      );

      let visitSnap;
      let visitCountSnap;
      try {
        [visitSnap, visitCountSnap] = await Promise.all([
          getDocs(logsQuery),
          getCountFromServer(logsCollection),
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'visit_logs');
      }

      const parsedVisits: VisitLogRecord[] = [];
      visitSnap.forEach((docSnap) => {
        const data = docSnap.data();
        const category: SourceCategory = VALID_CATEGORIES.has(
          data.sourceCategory as SourceCategory
        )
          ? (data.sourceCategory as SourceCategory)
          : 'external';
        const deviceType: DeviceType = VALID_DEVICES.has(
          data.deviceType as DeviceType
        )
          ? (data.deviceType as DeviceType)
          : 'desktop';
        const displayMode: DisplayMode =
          data.displayMode === 'standalone' ? 'standalone' : 'browser';
        const createdAtMs =
          data.createdAt instanceof Timestamp
            ? data.createdAt.toMillis()
            : Date.now();

        if (
          typeof data.visitId === 'string' &&
          typeof data.dateKey === 'string' &&
          typeof data.sourceDetail === 'string' &&
          typeof data.portionId === 'string'
        ) {
          parsedVisits.push({
            visitId: data.visitId,
            dateKey: data.dateKey,
            sourceCategory: category,
            sourceDetail: data.sourceDetail,
            deviceType,
            displayMode,
            portionId: data.portionId,
            createdAtMs,
          });
        }
      });

      const installsCollection = collection(db, 'app_install_events');
      const installsQuery = query(
        installsCollection,
        orderBy('createdAt', 'desc'),
        limit(200)
      );

      let installSnap;
      let installCountSnap;
      try {
        [installSnap, installCountSnap] = await Promise.all([
          getDocs(installsQuery),
          getCountFromServer(installsCollection),
        ]);
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, 'app_install_events');
      }

      const parsedInstalls: AppInstallEventRecord[] = [];
      installSnap.forEach((docSnap) => {
        const data = docSnap.data();
        const category: SourceCategory = VALID_CATEGORIES.has(
          data.sourceCategory as SourceCategory
        )
          ? (data.sourceCategory as SourceCategory)
          : 'direct';
        const deviceType: DeviceType = VALID_DEVICES.has(
          data.deviceType as DeviceType
        )
          ? (data.deviceType as DeviceType)
          : 'mobile';
        const platformOs: PlatformOs = VALID_PLATFORMS.has(
          data.platformOs as PlatformOs
        )
          ? (data.platformOs as PlatformOs)
          : 'other';
        const createdAtMs =
          data.createdAt instanceof Timestamp
            ? data.createdAt.toMillis()
            : Date.now();

        if (
          typeof data.eventId === 'string' &&
          typeof data.dateKey === 'string'
        ) {
          parsedInstalls.push({
            eventId: data.eventId,
            dateKey: data.dateKey,
            deviceType,
            platformOs,
            sourceCategory: category,
            createdAtMs,
          });
        }
      });

      setLogs(parsedVisits);
      setTotalVisitCount(visitCountSnap.data().count ?? parsedVisits.length);
      setInstallEvents(parsedInstalls);
      setTotalInstallCount(
        installCountSnap.data().count ?? parsedInstalls.length
      );
      setLastFetchedAt(new Date());
    } catch {
      setError(
        '접속 통계를 불러오는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'
      );
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void fetchAnalytics();
  }, [fetchAnalytics]);

  const summary = useMemo(() => {
    const todayKey = shiftKstDateKey(0);
    const sevenDaysKeys = new Set(
      Array.from({ length: 7 }, (_, i) => shiftKstDateKey(i))
    );
    const thirtyDaysKeys = new Set(
      Array.from({ length: 30 }, (_, i) => shiftKstDateKey(i))
    );

    let todayCount = 0;
    let last7DaysCount = 0;
    let last30DaysCount = 0;
    let standaloneCount = 0;
    let browserCount = 0;

    const dailyMap = new Map<string, number>();
    const categoryMap = new Map<SourceCategory, number>();
    const detailMap = new Map<
      string,
      { detail: string; category: SourceCategory; count: number }
    >();
    const deviceMap = new Map<DeviceType, number>();
    const portionMap = new Map<string, number>();

    for (const log of logs) {
      if (log.dateKey === todayKey) todayCount += 1;
      if (sevenDaysKeys.has(log.dateKey)) last7DaysCount += 1;
      if (thirtyDaysKeys.has(log.dateKey)) last30DaysCount += 1;

      if (log.displayMode === 'standalone') standaloneCount += 1;
      else browserCount += 1;

      dailyMap.set(log.dateKey, (dailyMap.get(log.dateKey) || 0) + 1);
      categoryMap.set(
        log.sourceCategory,
        (categoryMap.get(log.sourceCategory) || 0) + 1
      );

      const detailKey = `${log.sourceCategory}::${log.sourceDetail}`;
      const existingDetail = detailMap.get(detailKey);
      if (existingDetail) {
        existingDetail.count += 1;
      } else {
        detailMap.set(detailKey, {
          detail: log.sourceDetail,
          category: log.sourceCategory,
          count: 1,
        });
      }

      deviceMap.set(log.deviceType, (deviceMap.get(log.deviceType) || 0) + 1);
      portionMap.set(log.portionId, (portionMap.get(log.portionId) || 0) + 1);
    }

    let last30DaysInstallCount = 0;
    const platformMap = new Map<PlatformOs, number>();
    for (const evt of installEvents) {
      if (thirtyDaysKeys.has(evt.dateKey)) last30DaysInstallCount += 1;
      platformMap.set(
        evt.platformOs,
        (platformMap.get(evt.platformOs) || 0) + 1
      );
    }

    const dailySeries: DailyVisitPoint[] = [];
    for (let i = 13; i >= 0; i -= 1) {
      const dateKey = shiftKstDateKey(i);
      const [, month, day] = dateKey.split('-');
      dailySeries.push({
        dateKey,
        label: `${Number(month)}/${Number(day)}`,
        count: dailyMap.get(dateKey) || 0,
      });
    }

    const sampleTotal = logs.length || 1;
    const installSampleTotal = installEvents.length || 1;

    const sourceStats: SourceStatItem[] = Array.from(categoryMap.entries())
      .map(([category, count]) => ({
        category,
        label: SOURCE_CATEGORY_LABELS[category],
        count,
        percentage: Math.round((count / sampleTotal) * 1000) / 10,
      }))
      .sort((a, b) => b.count - a.count);

    const sourceDetailStats: SourceDetailStatItem[] = Array.from(
      detailMap.values()
    )
      .map((item) => ({
        ...item,
        percentage: Math.round((item.count / sampleTotal) * 1000) / 10,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 12);

    const deviceStats: DeviceStatItem[] = (
      ['mobile', 'desktop', 'tablet'] as DeviceType[]
    )
      .map((deviceType) => {
        const count = deviceMap.get(deviceType) || 0;
        return {
          deviceType,
          label: DEVICE_TYPE_LABELS[deviceType],
          count,
          percentage: logs.length
            ? Math.round((count / sampleTotal) * 1000) / 10
            : 0,
        };
      })
      .filter((d) => d.count > 0 || logs.length === 0);

    const displayModeStats: DisplayModeStatItem[] = (
      ['standalone', 'browser'] as DisplayMode[]
    ).map((mode) => {
      const count = mode === 'standalone' ? standaloneCount : browserCount;
      return {
        displayMode: mode,
        label: DISPLAY_MODE_LABELS[mode],
        count,
        percentage: logs.length
          ? Math.round((count / sampleTotal) * 1000) / 10
          : 0,
      };
    });

    const platformOsStats: PlatformOsStatItem[] = Array.from(
      platformMap.entries()
    )
      .map(([platformOs, count]) => ({
        platformOs,
        label: PLATFORM_OS_LABELS[platformOs],
        count,
        percentage: installEvents.length
          ? Math.round((count / installSampleTotal) * 1000) / 10
          : 0,
      }))
      .sort((a, b) => b.count - a.count);

    const topPortions: PortionVisitStat[] = Array.from(portionMap.entries())
      .map(([portionId, count]) => ({
        portionId,
        count,
        percentage: Math.round((count / sampleTotal) * 1000) / 10,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    return {
      sampledCount: logs.length,
      totalVisitCount,
      todayCount,
      last7DaysCount,
      last30DaysCount,
      totalInstallCount,
      last30DaysInstallCount,
      standaloneCount,
      standalonePercentage: logs.length
        ? Math.round((standaloneCount / sampleTotal) * 1000) / 10
        : 0,
      dailySeries,
      sourceStats,
      sourceDetailStats,
      deviceStats,
      displayModeStats,
      platformOsStats,
      recentInstallEvents: installEvents.slice(0, 10),
      topPortions,
      recentLogs: logs.slice(0, 25),
    };
  }, [logs, installEvents, totalVisitCount, totalInstallCount]);

  return {
    loading,
    error,
    lastFetchedAt,
    summary,
    refreshAnalytics: fetchAnalytics,
  };
}
