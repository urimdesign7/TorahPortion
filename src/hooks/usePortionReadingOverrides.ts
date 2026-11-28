import { useState, useEffect, useCallback } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError } from '../firebase';
import { validateReadingOverrideInput } from '../utils/videoValidation';

export interface ReadingOverride {
  portionId: string;
  parashahReading: string;
  haftarahReading: string;
  britChadashahReading: string;
}

const READING_OVERRIDES_CACHE_KEY = 'torah_reading_overrides_cache_v1';

export function usePortionReadingOverrides(isAdmin: boolean) {
  const [readingOverridesMap, setReadingOverridesMap] = useState<
    Record<string, ReadingOverride>
  >(() => {
    try {
      const cached = localStorage.getItem(READING_OVERRIDES_CACHE_KEY);
      if (cached) {
        return JSON.parse(cached) as Record<string, ReadingOverride>;
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });

  useEffect(() => {
    const q = query(
      collection(db, 'portion_reading_overrides'),
      where('isPublished', '==', true)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const nextMap: Record<string, ReadingOverride> = {};
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (typeof data.portionId === 'string') {
            nextMap[data.portionId] = {
              portionId: data.portionId,
              parashahReading:
                typeof data.parashahReading === 'string'
                  ? data.parashahReading
                  : '',
              haftarahReading:
                typeof data.haftarahReading === 'string'
                  ? data.haftarahReading
                  : '',
              britChadashahReading:
                typeof data.britChadashahReading === 'string'
                  ? data.britChadashahReading
                  : '',
            };
          }
        });
        setReadingOverridesMap(nextMap);
        try {
          localStorage.setItem(
            READING_OVERRIDES_CACHE_KEY,
            JSON.stringify(nextMap)
          );
        } catch {
          // ignore storage errors
        }
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.LIST,
          'portion_reading_overrides'
        );
      }
    );

    return () => unsubscribe();
  }, []);

  const saveReadingOverride = useCallback(
    async (
      portionId: string,
      rawParashahReading: string,
      rawHaftarahReading: string,
      rawBritChadashahReading: string
    ) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error(
          '관리자 권한이 있는 계정만 주간 읽기 본문 범위를 수정할 수 있습니다.'
        );
      }

      const validated = validateReadingOverrideInput(
        portionId,
        rawParashahReading,
        rawHaftarahReading,
        rawBritChadashahReading
      );
      if (!validated.ok) {
        throw new Error(validated.message);
      }

      const {
        portionId: safeId,
        parashahReading,
        haftarahReading,
        britChadashahReading,
      } = validated.data;
      const docPath = `portion_reading_overrides/${safeId}`;
      const docRef = doc(db, 'portion_reading_overrides', safeId);

      try {
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) {
          await updateDoc(docRef, {
            parashahReading,
            haftarahReading,
            britChadashahReading,
            updatedByUid: currentUser.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            portionId: safeId,
            parashahReading,
            haftarahReading,
            britChadashahReading,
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

  const resetReadingOverride = useCallback(
    async (portionId: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error(
          '관리자 권한이 있는 계정만 기본값으로 복원할 수 있습니다.'
        );
      }

      const docPath = `portion_reading_overrides/${portionId}`;
      try {
        await deleteDoc(doc(db, 'portion_reading_overrides', portionId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      }
    },
    [isAdmin]
  );

  return {
    readingOverridesMap,
    saveReadingOverride,
    resetReadingOverride,
  };
}
