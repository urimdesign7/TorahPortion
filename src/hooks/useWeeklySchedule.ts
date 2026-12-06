import { useState, useEffect, useCallback } from 'react';
import {
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError } from '../firebase';
import {
  WeeklyScheduleMode,
  validateWeeklyScheduleInput,
} from '../utils/videoValidation';

export interface WeeklyScheduleConfig {
  mode: WeeklyScheduleMode;
  primaryPortionId: string;
  isDoublePortion: boolean;
  secondaryPortionId: string;
}

const DEFAULT_WEEKLY_SCHEDULE: WeeklyScheduleConfig = {
  mode: 'auto',
  primaryPortionId: '',
  isDoublePortion: false,
  secondaryPortionId: '',
};

const WEEKLY_SCHEDULE_CACHE_KEY = 'torah_weekly_schedule_cache_v1';

export function useWeeklySchedule(isAdmin: boolean) {
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklyScheduleConfig>(
    () => {
      try {
        const cached = localStorage.getItem(WEEKLY_SCHEDULE_CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached) as Partial<WeeklyScheduleConfig>;
          return {
            mode: parsed.mode === 'manual' ? 'manual' : 'auto',
            primaryPortionId:
              typeof parsed.primaryPortionId === 'string'
                ? parsed.primaryPortionId
                : '',
            isDoublePortion: Boolean(parsed.isDoublePortion),
            secondaryPortionId:
              typeof parsed.secondaryPortionId === 'string'
                ? parsed.secondaryPortionId
                : '',
          };
        }
      } catch {
        // ignore storage errors
      }
      return DEFAULT_WEEKLY_SCHEDULE;
    }
  );

  useEffect(() => {
    const docRef = doc(db, 'weekly_schedule', 'current');
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (!docSnap.exists()) {
          setWeeklySchedule(DEFAULT_WEEKLY_SCHEDULE);
          try {
            localStorage.removeItem(WEEKLY_SCHEDULE_CACHE_KEY);
          } catch {
            // ignore storage errors
          }
          return;
        }

        const data = docSnap.data();
        const nextConfig: WeeklyScheduleConfig = {
          mode: data.mode === 'manual' ? 'manual' : 'auto',
          primaryPortionId:
            typeof data.primaryPortionId === 'string'
              ? data.primaryPortionId
              : '',
          isDoublePortion: Boolean(data.isDoublePortion),
          secondaryPortionId:
            typeof data.secondaryPortionId === 'string'
              ? data.secondaryPortionId
              : '',
        };

        setWeeklySchedule(nextConfig);
        try {
          localStorage.setItem(
            WEEKLY_SCHEDULE_CACHE_KEY,
            JSON.stringify(nextConfig)
          );
        } catch {
          // ignore storage errors
        }
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.GET,
          'weekly_schedule/current'
        );
      }
    );

    return () => unsubscribe();
  }, []);

  const saveWeeklySchedule = useCallback(
    async (
      input: WeeklyScheduleConfig,
      resolvedPrimaryPortionId: string
    ): Promise<void> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error(
          '관리자 권한이 있는 계정만 이번 주 및 더블포션 기준을 설정할 수 있습니다.'
        );
      }

      const validated = validateWeeklyScheduleInput({
        mode: input.mode,
        primaryPortionId: input.primaryPortionId,
        isDoublePortion: input.isDoublePortion,
        secondaryPortionId: input.secondaryPortionId,
        resolvedPrimaryPortionId,
      });

      if (!validated.ok) {
        throw new Error(validated.message);
      }

      const docPath = 'weekly_schedule/current';
      const docRef = doc(db, 'weekly_schedule', 'current');

      try {
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) {
          await updateDoc(docRef, {
            mode: validated.data.mode,
            primaryPortionId: validated.data.primaryPortionId,
            isDoublePortion: validated.data.isDoublePortion,
            secondaryPortionId: validated.data.secondaryPortionId,
            updatedByUid: currentUser.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            scheduleId: 'current',
            mode: validated.data.mode,
            primaryPortionId: validated.data.primaryPortionId,
            isDoublePortion: validated.data.isDoublePortion,
            secondaryPortionId: validated.data.secondaryPortionId,
            isPublished: true,
            updatedByUid: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, docPath);
      }
    },
    [isAdmin]
  );

  const resetWeeklySchedule = useCallback(async (): Promise<void> => {
    const currentUser = auth.currentUser;
    if (!currentUser || !isAdmin) {
      throw new Error(
        '관리자 권한이 있는 계정만 이번 주 설정을 초기화할 수 있습니다.'
      );
    }

    try {
      await deleteDoc(doc(db, 'weekly_schedule', 'current'));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        'weekly_schedule/current'
      );
    }
  }, [isAdmin]);

  return {
    weeklySchedule,
    saveWeeklySchedule,
    resetWeeklySchedule,
  };
}
