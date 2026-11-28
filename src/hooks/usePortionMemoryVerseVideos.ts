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

export interface MemoryVerseVideoRecord {
  portionId: string;
  memoryVerseVideoUrl: string;
  memoryVerseVideoTitle: string;
}

const MEMORY_VERSE_VIDEOS_CACHE_KEY = 'torah_memory_verse_videos_cache_v1';

export function usePortionMemoryVerseVideos(isAdmin: boolean) {
  const [memoryVerseVideosMap, setMemoryVerseVideosMap] = useState<
    Record<string, MemoryVerseVideoRecord>
  >(() => {
    try {
      const cached = localStorage.getItem(MEMORY_VERSE_VIDEOS_CACHE_KEY);
      if (cached) {
        return JSON.parse(cached) as Record<string, MemoryVerseVideoRecord>;
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });

  useEffect(() => {
    const q = query(
      collection(db, 'portion_memory_verse_videos'),
      where('isPublished', '==', true)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const nextMap: Record<string, MemoryVerseVideoRecord> = {};
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (
            typeof data.portionId === 'string' &&
            typeof data.memoryVerseVideoUrl === 'string'
          ) {
            nextMap[data.portionId] = {
              portionId: data.portionId,
              memoryVerseVideoUrl: data.memoryVerseVideoUrl,
              memoryVerseVideoTitle:
                typeof data.memoryVerseVideoTitle === 'string'
                  ? data.memoryVerseVideoTitle
                  : '',
            };
          }
        });
        setMemoryVerseVideosMap(nextMap);
        try {
          localStorage.setItem(
            MEMORY_VERSE_VIDEOS_CACHE_KEY,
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
          'portion_memory_verse_videos'
        );
      }
    );

    return () => unsubscribe();
  }, []);

  const saveMemoryVerseVideo = useCallback(
    async (
      portionId: string,
      rawVideoUrl: string,
      rawVideoTitle: string
    ) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error(
          '관리자 권한이 있는 계정만 주간 암송 말씀 유튜브 링크를 수정할 수 있습니다.'
        );
      }

      const validated = validateVideoOverrideInput(
        portionId,
        rawVideoUrl,
        rawVideoTitle
      );
      if (!validated.ok) {
        throw new Error(validated.message);
      }

      const {
        portionId: safeId,
        videoUrl: memoryVerseVideoUrl,
        videoTitle: memoryVerseVideoTitle,
      } = validated.data;
      const docPath = `portion_memory_verse_videos/${safeId}`;
      const docRef = doc(db, 'portion_memory_verse_videos', safeId);

      try {
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) {
          await updateDoc(docRef, {
            memoryVerseVideoUrl,
            memoryVerseVideoTitle,
            updatedByUid: currentUser.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            portionId: safeId,
            memoryVerseVideoUrl,
            memoryVerseVideoTitle,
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

  const resetMemoryVerseVideo = useCallback(
    async (portionId: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error(
          '관리자 권한이 있는 계정만 주간 암송 말씀 유튜브 링크를 삭제할 수 있습니다.'
        );
      }

      const docPath = `portion_memory_verse_videos/${portionId}`;
      try {
        await deleteDoc(doc(db, 'portion_memory_verse_videos', portionId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      }
    },
    [isAdmin]
  );

  return {
    memoryVerseVideosMap,
    saveMemoryVerseVideo,
    resetMemoryVerseVideo,
  };
}
