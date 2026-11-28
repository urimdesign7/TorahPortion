import { useState, useEffect, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  BOOTSTRAPPED_ADMIN_EMAILS,
  OperationType,
  handleFirestoreError,
} from '../firebase';
import {
  PORTION_ID_MAX_LENGTH,
  PORTION_ID_REGEX,
  validateAdminMemberInput,
} from '../utils/videoValidation';

export interface AdminMemberRecord {
  uid: string;
  role: 'admin';
  label: string;
  grantedByUid: string;
}

export function useAuthAdmin() {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isBootstrappedAdmin, setIsBootstrappedAdmin] = useState(false);
  const [adminCheckLoading, setAdminCheckLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [adminMembers, setAdminMembers] = useState<AdminMemberRecord[]>([]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);

      if (!firebaseUser) {
        setIsAdmin(false);
        setIsBootstrappedAdmin(false);
        setAdminCheckLoading(false);
        setIsAuthReady(true);
        return;
      }

      const normalizedEmail = (firebaseUser.email || '').toLowerCase();
      const verifiedBootstrapped =
        Boolean(firebaseUser.emailVerified) &&
        (BOOTSTRAPPED_ADMIN_EMAILS as readonly string[]).includes(
          normalizedEmail
        );

      setIsBootstrappedAdmin(verifiedBootstrapped);

      if (verifiedBootstrapped) {
        setIsAdmin(true);
        setAdminCheckLoading(false);
        setIsAuthReady(true);
        return;
      }

      if (!firebaseUser.emailVerified) {
        setIsAdmin(false);
        setAdminCheckLoading(false);
        setIsAuthReady(true);
        return;
      }

      if (
        firebaseUser.uid.length > PORTION_ID_MAX_LENGTH ||
        !PORTION_ID_REGEX.test(firebaseUser.uid)
      ) {
        setIsAdmin(false);
        setAdminCheckLoading(false);
        setIsAuthReady(true);
        return;
      }

      setAdminCheckLoading(true);
      const adminDocPath = `admins/${firebaseUser.uid}`;
      try {
        const snap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        setIsAdmin(snap.exists() && snap.data()?.role === 'admin');
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.GET, adminDocPath);
        } catch (wrappedError) {
          setAuthError(
            wrappedError instanceof Error
              ? wrappedError.message
              : '관리자 권한을 확인하는 중 오류가 발생했습니다.'
          );
          setIsAdmin(false);
        }
      } finally {
        setAdminCheckLoading(false);
        setIsAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isAuthReady || !isBootstrappedAdmin) {
      setAdminMembers([]);
      return;
    }

    const adminsQuery = query(
      collection(db, 'admins'),
      where('role', '==', 'admin')
    );

    const unsubscribe = onSnapshot(
      adminsQuery,
      (snapshot) => {
        const list: AdminMemberRecord[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          if (typeof data.uid === 'string' && typeof data.label === 'string') {
            list.push({
              uid: data.uid,
              role: 'admin',
              label: data.label,
              grantedByUid:
                typeof data.grantedByUid === 'string' ? data.grantedByUid : '',
            });
          }
        });
        setAdminMembers(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'admins');
      }
    );

    return () => unsubscribe();
  }, [isAuthReady, isBootstrappedAdmin]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        return;
      }
      if (code === 'auth/popup-blocked') {
        setAuthError(
          '브라우저에서 로그인 팝업이 차단되었습니다. 팝업 허용 후 다시 시도해 주세요.'
        );
        return;
      }
      setAuthError('Google 로그인 중 오류가 발생했습니다. 다시 시도해 주세요.');
    }
  }, []);

  const logout = useCallback(async () => {
    setAuthError(null);
    try {
      await signOut(auth);
    } catch {
      setAuthError('로그아웃 처리 중 오류가 발생했습니다.');
    }
  }, []);

  const grantAdminAccess = useCallback(
    async (rawUid: string, rawLabel: string) => {
      if (!user || !isBootstrappedAdmin) {
        throw new Error('주 관리자만 공동 관리자를 추가할 수 있습니다.');
      }
      const validated = validateAdminMemberInput(rawUid, rawLabel);
      if (!validated.ok) {
        throw new Error(validated.message);
      }

      const { uid, label } = validated.data;
      const path = `admins/${uid}`;
      try {
        await setDoc(doc(db, 'admins', uid), {
          uid,
          role: 'admin',
          label,
          grantedByUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    },
    [user, isBootstrappedAdmin]
  );

  const revokeAdminAccess = useCallback(
    async (uid: string) => {
      if (!user || !isBootstrappedAdmin) {
        throw new Error('주 관리자만 공동 관리자 권한을 해제할 수 있습니다.');
      }
      const path = `admins/${uid}`;
      try {
        await deleteDoc(doc(db, 'admins', uid));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, path);
      }
    },
    [user, isBootstrappedAdmin]
  );

  return {
    user,
    isAuthReady,
    isAdmin,
    isBootstrappedAdmin,
    adminCheckLoading,
    authError,
    adminMembers,
    signInWithGoogle,
    logout,
    grantAdminAccess,
    revokeAdminAccess,
  };
}
