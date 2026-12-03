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
import { validateRemittanceSettingsInput } from '../utils/videoValidation';

export interface DonationSettingsRecord {
  settingId: string;
  recipientLabel: string;
  remittanceUrl: string;
  noticeMessage: string;
}

const LEGACY_CACHE_KEYS = [
  'torah_donation_settings_cache_v1',
  'torah_remittance_settings_cache_v1',
  'torah_remittance_settings_cache_v2',
  'torah_remittance_settings_cache_v3',
];
const REMITTANCE_SETTINGS_CACHE_KEY = 'torah_remittance_settings_cache_v4';
const SETTING_ID = 'default';
const DOC_PATH = `remittance_settings/${SETTING_ID}`;

export function useDonationSettings(isAdmin: boolean) {
  const [donationSettings, setDonationSettings] =
    useState<DonationSettingsRecord | null>(() => {
      try {
        LEGACY_CACHE_KEYS.forEach((key) => localStorage.removeItem(key));
        const cached = localStorage.getItem(REMITTANCE_SETTINGS_CACHE_KEY);
        if (cached) {
          return JSON.parse(cached) as DonationSettingsRecord | null;
        }
      } catch {
        // ignore storage errors
      }
      return null;
    });

  useEffect(() => {
    const docRef = doc(db, 'remittance_settings', SETTING_ID);
    const unsubscribe = onSnapshot(
      docRef,
      (docSnap) => {
        if (!docSnap.exists()) {
          setDonationSettings(null);
          try {
            localStorage.removeItem(REMITTANCE_SETTINGS_CACHE_KEY);
          } catch {
            // ignore storage errors
          }
          return;
        }

        const data = docSnap.data();
        if (
          typeof data.recipientLabel === 'string' &&
          typeof data.remittanceUrl === 'string' &&
          data.remittanceUrl
        ) {
          const record: DonationSettingsRecord = {
            settingId: SETTING_ID,
            recipientLabel: data.recipientLabel,
            remittanceUrl: data.remittanceUrl,
            noticeMessage:
              typeof data.noticeMessage === 'string' ? data.noticeMessage : '',
          };
          setDonationSettings(record);
          try {
            localStorage.setItem(
              REMITTANCE_SETTINGS_CACHE_KEY,
              JSON.stringify(record)
            );
          } catch {
            // ignore storage errors
          }
        } else {
          setDonationSettings(null);
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, DOC_PATH);
      }
    );

    return () => unsubscribe();
  }, []);

  const saveDonationSettings = useCallback(
    async (input: {
      recipientLabel: string;
      remittanceUrl: string;
      noticeMessage: string;
    }) => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error(
          '관리자 권한이 있는 계정만 자동 송금 링크 설정을 수정할 수 있습니다.'
        );
      }

      const validated = validateRemittanceSettingsInput(input);
      if (!validated.ok) {
        throw new Error(validated.message);
      }

      const docRef = doc(db, 'remittance_settings', SETTING_ID);
      try {
        const existingSnap = await getDoc(docRef);
        if (existingSnap.exists()) {
          const existingData = existingSnap.data();
          const hasLegacyAccountFields =
            'bankName' in existingData || 'accountNumber' in existingData;

          if (hasLegacyAccountFields) {
            await deleteDoc(docRef);
            await setDoc(docRef, {
              settingId: SETTING_ID,
              ...validated.data,
              isPublished: true,
              updatedByUid: currentUser.uid,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            await updateDoc(docRef, {
              ...validated.data,
              updatedByUid: currentUser.uid,
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          await setDoc(docRef, {
            settingId: SETTING_ID,
            ...validated.data,
            isPublished: true,
            updatedByUid: currentUser.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, DOC_PATH);
      }
    },
    [isAdmin]
  );

  const resetDonationSettings = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || !isAdmin) {
      throw new Error(
        '관리자 권한이 있는 계정만 자동 송금 링크 설정을 삭제할 수 있습니다.'
      );
    }

    try {
      await deleteDoc(doc(db, 'remittance_settings', SETTING_ID));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, DOC_PATH);
    }
  }, [isAdmin]);

  return {
    donationSettings,
    saveDonationSettings,
    resetDonationSettings,
  };
}
