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
import { validateVideoOverrideInput } from '../utils/videoValidation';

export interface VideoOverride {
  portionId: string;
  videoUrl: string;
  videoTitle: string;
}

const OVERRIDES_CACHE_KEY = 'torah_video_overrides_cache_v1';

export function usePortionVideoOverrides(isAdmin: boolean) {
  const [overridesMap, setOverridesMap] = useState<Record<string, VideoOverride>>(() => {
    try {
      const cached = localStorage.getItem(OVERRIDES_CACHE_KEY);
      if (cached) {
        return JSON.parse(cached) as Record<string, VideoOverride>;
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });

  useEffect(() => {
    const q = query(
      collection(db, 'portion_overrides'),
      where('isPublished', '==', true)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const nextMap: Record<string, VideoOverride> = {};
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (
            typeof data.portionId === 'string' &&
            typeof data.videoUrl === 'string'
          ) {
            nextMap[data.portionId] = {
              portionId: data.portionId,
              videoUrl: data.videoUrl,
              videoTitle:
                typeof data.videoTitle === 'string' ? data.videoTitle : '',
            };
          }
        });
        setOverridesMap(nextMap);
        try {
          localStorage.setItem(OVERRIDES_CACHE_KEY, JSON.stringify(nextMap));
        } catch {
          // ignore storage errors
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'portion_overrides');
      }
    );

    return () => unsubscribe();
  }, []);

  const saveVideoOverride = useCallback(
    async (portionId: string, rawVideoUrl: string, rawVideoTitle: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error('관리자 권한이 있는 계정만 강의 영상 링크를 수정할 수 있습니다.');
      }

      const validated = validateVideoOverrideInput(
        portionId,
        rawVideoUrl,
        rawVideoTitle
      );
      if (!validated.ok) {
        throw new Error(validated.message);
      }

      const { portionId: safeId, videoUrl, videoTitle } = validated.data;
      const docPath = `portion_overrides/${safeId}`;
      const docRef = doc(db, 'portion_overrides', safeId);

      try {
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) {
          await updateDoc(docRef, {
            videoUrl,
            videoTitle,
            updatedByUid: currentUser.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            portionId: safeId,
            videoUrl,
            videoTitle,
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

  const resetVideoOverride = useCallback(
    async (portionId: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error('관리자 권한이 있는 계정만 기본값으로 복원할 수 있습니다.');
      }

      const docPath = `portion_overrides/${portionId}`;
      try {
        await deleteDoc(doc(db, 'portion_overrides', portionId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      }
    },
    [isAdmin]
  );

  return {
    overridesMap,
    saveVideoOverride,
    resetVideoOverride,
  };
}
