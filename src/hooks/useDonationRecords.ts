import { useState, useEffect, useCallback } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, OperationType, handleFirestoreError } from '../firebase';
import {
  DonationCategory,
  DonationMethod,
  PORTION_ID_REGEX,
  validateDonationRecordInput,
} from '../utils/videoValidation';

export interface DonationRecordItem {
  recordId: string;
  donatedDate: string;
  donorLabel: string;
  amount: number;
  category: DonationCategory;
  method: DonationMethod;
  memo: string;
  createdByUid: string;
  updatedByUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface DonationRecordFormInput {
  donatedDate: string;
  donorLabel: string;
  amount: number | string;
  category: string;
  method: string;
  memo: string;
}

function sortDonationRecords(items: DonationRecordItem[]): DonationRecordItem[] {
  return [...items].sort((a, b) => {
    if (a.donatedDate !== b.donatedDate) {
      return b.donatedDate.localeCompare(a.donatedDate);
    }
    return b.updatedAtMs - a.updatedAtMs;
  });
}

function generateDonationRecordId(): string {
  const randomSuffix = Math.random().toString(36).slice(2, 8);
  return `don_${Date.now()}_${randomSuffix}`;
}

export function useDonationRecords(isAdmin: boolean) {
  const [records, setRecords] = useState<DonationRecordItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);

  const fetchRecords = useCallback(async () => {
    if (!isAdmin) {
      setRecords([]);
      setError(null);
      setLastFetchedAt(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const recordsQuery = query(
        collection(db, 'donation_records'),
        orderBy('donatedDate', 'desc'),
        limit(500)
      );
      const snapshot = await getDocs(recordsQuery);

      const parsed: DonationRecordItem[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data();
        if (
          typeof data.recordId === 'string' &&
          typeof data.donatedDate === 'string' &&
          typeof data.donorLabel === 'string' &&
          typeof data.amount === 'number' &&
          (data.category === 'operation' ||
            data.category === 'mission' ||
            data.category === 'shared') &&
          (data.method === 'kakaopay' ||
            data.method === 'transfer' ||
            data.method === 'cash')
        ) {
          parsed.push({
            recordId: data.recordId,
            donatedDate: data.donatedDate,
            donorLabel: data.donorLabel,
            amount: data.amount,
            category: data.category,
            method: data.method,
            memo: typeof data.memo === 'string' ? data.memo : '',
            createdByUid:
              typeof data.createdByUid === 'string' ? data.createdByUid : '',
            updatedByUid:
              typeof data.updatedByUid === 'string' ? data.updatedByUid : '',
            createdAtMs:
              data.createdAt instanceof Timestamp
                ? data.createdAt.toMillis()
                : Date.now(),
            updatedAtMs:
              data.updatedAt instanceof Timestamp
                ? data.updatedAt.toMillis()
                : Date.now(),
          });
        }
      });

      setRecords(sortDonationRecords(parsed));
      setLastFetchedAt(new Date());
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.LIST, 'donation_records');
      } catch {
        setError(
          '후원내역을 불러오는 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.'
        );
      }
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void fetchRecords();
  }, [fetchRecords]);

  const createDonationRecord = useCallback(
    async (input: DonationRecordFormInput): Promise<DonationRecordItem> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error('관리자 권한이 있는 계정만 후원내역을 등록할 수 있습니다.');
      }

      const validated = validateDonationRecordInput(input);
      if (!validated.ok) {
        throw new Error(validated.message);
      }

      const recordId = generateDonationRecordId();
      const docPath = `donation_records/${recordId}`;
      const docRef = doc(db, 'donation_records', recordId);

      try {
        await setDoc(docRef, {
          recordId,
          donatedDate: validated.data.donatedDate,
          donorLabel: validated.data.donorLabel,
          amount: validated.data.amount,
          category: validated.data.category,
          method: validated.data.method,
          memo: validated.data.memo,
          createdByUid: currentUser.uid,
          updatedByUid: currentUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      }

      const nowMs = Date.now();
      const createdItem: DonationRecordItem = {
        recordId,
        donatedDate: validated.data.donatedDate,
        donorLabel: validated.data.donorLabel,
        amount: validated.data.amount,
        category: validated.data.category,
        method: validated.data.method,
        memo: validated.data.memo,
        createdByUid: currentUser.uid,
        updatedByUid: currentUser.uid,
        createdAtMs: nowMs,
        updatedAtMs: nowMs,
      };

      setRecords((prev) => sortDonationRecords([createdItem, ...prev]));
      setLastFetchedAt(new Date());
      return createdItem;
    },
    [isAdmin]
  );

  const updateDonationRecord = useCallback(
    async (
      recordId: string,
      input: DonationRecordFormInput
    ): Promise<void> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error('관리자 권한이 있는 계정만 후원내역을 수정할 수 있습니다.');
      }

      const safeId = recordId.trim();
      if (!safeId || !PORTION_ID_REGEX.test(safeId)) {
        throw new Error('유효하지 않은 후원내역 식별자입니다.');
      }

      const validated = validateDonationRecordInput(input);
      if (!validated.ok) {
        throw new Error(validated.message);
      }

      const docPath = `donation_records/${safeId}`;
      const docRef = doc(db, 'donation_records', safeId);

      try {
        await updateDoc(docRef, {
          donatedDate: validated.data.donatedDate,
          donorLabel: validated.data.donorLabel,
          amount: validated.data.amount,
          category: validated.data.category,
          method: validated.data.method,
          memo: validated.data.memo,
          updatedByUid: currentUser.uid,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, docPath);
      }

      const nowMs = Date.now();
      setRecords((prev) =>
        sortDonationRecords(
          prev.map((item) =>
            item.recordId === safeId
              ? {
                  ...item,
                  donatedDate: validated.data.donatedDate,
                  donorLabel: validated.data.donorLabel,
                  amount: validated.data.amount,
                  category: validated.data.category,
                  method: validated.data.method,
                  memo: validated.data.memo,
                  updatedByUid: currentUser.uid,
                  updatedAtMs: nowMs,
                }
              : item
          )
        )
      );
      setLastFetchedAt(new Date());
    },
    [isAdmin]
  );

  const deleteDonationRecord = useCallback(
    async (recordId: string): Promise<void> => {
      const currentUser = auth.currentUser;
      if (!currentUser || !isAdmin) {
        throw new Error('관리자 권한이 있는 계정만 후원내역을 삭제할 수 있습니다.');
      }

      const safeId = recordId.trim();
      if (!safeId || !PORTION_ID_REGEX.test(safeId)) {
        throw new Error('유효하지 않은 후원내역 식별자입니다.');
      }

      const docPath = `donation_records/${safeId}`;
      try {
        await deleteDoc(doc(db, 'donation_records', safeId));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, docPath);
      }

      setRecords((prev) => prev.filter((item) => item.recordId !== safeId));
      setLastFetchedAt(new Date());
    },
    [isAdmin]
  );

  return {
    records,
    loading,
    error,
    lastFetchedAt,
    refreshRecords: fetchRecords,
    createDonationRecord,
    updateDonationRecord,
    deleteDonationRecord,
  };
}
