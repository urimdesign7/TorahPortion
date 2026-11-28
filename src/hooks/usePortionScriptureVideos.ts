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

export interface ScriptureVideoRecord {
  portionId: string;
  scriptureVideoUrl: string;
  scriptureVideoTitle: string;
}

const SCRIPTURE_VIDEOS_CACHE_KEY = 'torah_scripture_videos_cache_v1';

export function usePortionScriptureVideos(isAdmin: boolean) {
  const [scriptureVideosMap, setScriptureVideosMap] = useState<
    Record<string, ScriptureVideoRecord>
  >(() => {
    try {
      const cached = localStorage.getItem(SCRIPTURE_VIDEOS_CACHE_KEY);
      if (cached) {
        return JSON.parse(cached) as Record<string, ScriptureVideoRecord>;
      }
    } catch {
      // ignore storage errors
    }
    return {};
  });

  useEffect(() => {
    const q = query(
      collection(db, 'portion_scripture_videos'),
      where('isPublished', '==', true)
    );

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const nextMap: Record<string, ScriptureVideoRecord> = {};
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (
            typeof data.portionId === 'string' &&
            typeof data.scriptureVideoUrl === 'string'
          ) {
            nextMap[data.portionId] = {
              portionId: data.portionId,
              scriptureVideoUrl: data.scriptureVideoUrl,
              scriptureVideoTitle:
                typeof data.scriptureVideoTitle === 'string'
                  ? data.scriptureVideoTitle
                  : '',
            };
          }
        });
        setScriptureVideosMap(nextMap);
        try {
          localStorage.setItem(
            SCRIPTURE_VIDEOS_CACHE_KEY,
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
          'portion_scripture_videos'
        );
      }
    );

    return () => unsubscribe();
  }, []);

  const saveScriptureVideo = useCallback(
    async (
      portionId: string,
      rawVideoUrl: string,
      rawVideoTitle: string
    ) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error(
          '관리자 권한이 있는 계정만 성경 본문 유튜브 링크를 수정할 수 있습니다.'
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
        videoUrl: scriptureVideoUrl,
        videoTitle: scriptureVideoTitle,
      } = validated.data;
      const docPath = `portion_scripture_videos/${safeId}`;
      const docRef = doc(db, 'portion_scripture_videos', safeId);

      try {
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) {
          await updateDoc(docRef, {
            scriptureVideoUrl,
            scriptureVideoTitle,
            updatedByUid: currentUser.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(docRef, {
            portionId: safeId,
            scriptureVideoUrl,
            scriptureVideoTitle,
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

  const resetScriptureVideo = useCallback(
    async (portionId: string) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error(
          '관리자 권한이 있는 계정만 성경 본문 유튜브 링크를 삭제할 수 있습니다.'
        );
      }

      const docPath = `portion_scripture_videos/${portionId}`;
      try {
        await deleteDoc(doc(db, 'portion_scripture_videos', portionId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      }
    },
    [isAdmin]
  );

  return {
    scriptureVideosMap,
    saveScriptureVideo,
    resetScriptureVideo,
  };
}
