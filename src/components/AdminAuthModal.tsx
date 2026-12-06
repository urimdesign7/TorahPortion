import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  ShieldCheck,
  LogIn,
  LogOut,
  X,
  Copy,
  Check,
  UserPlus,
  Trash2,
  AlertCircle,
  LayoutDashboard,
} from 'lucide-react';
import { AdminMemberRecord } from '../hooks/useAuthAdmin';
import { ADMIN_LABEL_MAX_LENGTH, PORTION_ID_MAX_LENGTH } from '../utils/videoValidation';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  isAdmin: boolean;
  isBootstrappedAdmin: boolean;
  adminCheckLoading: boolean;
  authError: string | null;
  adminMembers: AdminMemberRecord[];
  onSignIn: () => Promise<void>;
  onLogout: () => Promise<void>;
  onGrantAdmin: (uid: string, label: string) => Promise<void>;
  onRevokeAdmin: (uid: string) => Promise<void>;
  onOpenAdminPage?: () => void;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  user,
  isAdmin,
  isBootstrappedAdmin,
  adminCheckLoading,
  authError,
  adminMembers,
  onSignIn,
  onLogout,
  onGrantAdmin,
  onRevokeAdmin,
  onOpenAdminPage,
}) => {
  const [copiedUid, setCopiedUid] = useState(false);
  const [newUid, setNewUid] = useState('');
  const [newLabel, setNewLabel] = useState('');
  const [manageError, setManageError] = useState<string | null>(null);
  const [manageSuccess, setManageSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setManageError(null);
    setManageSuccess(null);
    setSubmitting(true);
    try {
      await onGrantAdmin(newUid, newLabel);
      setNewUid('');
      setNewLabel('');
      setManageSuccess('공동 관리자가 등록되었습니다.');
    } catch (error) {
      setManageError(
        error instanceof Error
          ? error.message
          : '공동 관리자 등록에 실패했습니다.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveAdmin = async (uid: string) => {
    setManageError(null);
    setManageSuccess(null);
    try {
      await onRevokeAdmin(uid);
      setManageSuccess('관리자 권한이 해제되었습니다.');
    } catch (error) {
      setManageError(
        error instanceof Error
          ? error.message
          : '관리자 권한 해제에 실패했습니다.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-stone-950/45 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div className="w-full max-w-md bg-white border border-stone-200 rounded-lg shadow-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-stone-200 bg-[#F7F4EE] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#1E3A8A]" aria-hidden="true" />
            <h2 id="admin-modal-title" className="text-base font-bold text-stone-900">
              관리자 계정 설정
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 text-stone-500 hover:text-stone-900 rounded-md hover:bg-stone-200/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          {authError && (
            <div className="flex items-start gap-2 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="break-words">{authError}</span>
            </div>
          )}

          {!user ? (
            <div className="space-y-4">
              <p className="text-sm text-stone-600 leading-relaxed">
                관리자 Google 계정으로 로그인하면 각 주간 토라포션의 강의 영상 링크와 제목을 직접 수정할 수 있습니다.
              </p>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer min-h-[44px]"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>Google 계정으로 관리자 로그인</span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3.5 rounded-md border border-stone-200 bg-[#FBF9F5] space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-stone-500">
                    로그인 계정
                  </span>
                  {adminCheckLoading ? (
                    <span className="text-xs font-medium text-stone-500">
                      권한 확인 중...
                    </span>
                  ) : isAdmin ? (
                    <span className="text-xs font-semibold text-[#1E3A8A]">
                      {isBootstrappedAdmin ? '주 관리자 확인됨' : '공동 관리자 확인됨'}
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-amber-800">
                      관리자 권한 없음
                    </span>
                  )}
                </div>
                <p className="text-sm font-semibold text-stone-900 break-all">
                  {user.email || user.displayName || '인증된 사용자'}
                </p>
                {!user.emailVerified && (
                  <p className="text-xs text-red-700">
                    이메일 인증이 완료된 계정만 관리자 기능을 사용할 수 있습니다.
                  </p>
                )}
              </div>

              {isAdmin ? (
                <div className="space-y-3">
                  <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                    이제 각 토라포션 본문의 <strong className="text-stone-900">주간 읽기 본문 범위</strong>, <strong className="text-stone-900">주간 암송 말씀</strong>, <strong className="text-stone-900">해설 강의 및 원문 링크</strong>, <strong className="text-stone-900">성경 본문 읽기</strong> 및 상단 <strong className="text-stone-900">자동 송금 후원</strong> 설정을 수정할 수 있습니다.
                  </p>
                  {onOpenAdminPage && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAdminPage();
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#1E3A8A] text-white hover:bg-[#172E6E] transition-colors cursor-pointer min-h-[44px]"
                    >
                      <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
                      <span>관리자 페이지 (포션 수정 · 후원 · 접속통계)</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2 p-3.5 rounded-md border border-amber-200 bg-amber-50/70">
                  <p className="text-xs text-amber-900 leading-relaxed">
                    이 계정은 현재 관리자 목록에 등록되어 있지 않습니다. 강의 영상 링크 수정 권한이 필요한 경우 아래 사용자 UID를 주 관리자에게 전달해 주세요.
                  </p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 px-2.5 py-1.5 text-[11px] font-mono bg-white border border-amber-200 rounded text-stone-700 truncate">
                      {user.uid}
                    </code>
                    <button
                      type="button"
                      onClick={() => void handleCopyUid()}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-amber-300 bg-white text-stone-800 hover:bg-amber-100/60 transition-colors cursor-pointer shrink-0"
                    >
                      {copiedUid ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                          <span>복사됨</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>UID 복사</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

              {isBootstrappedAdmin && (
                <div className="pt-3 border-t border-stone-200 space-y-3">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                      공동 관리자 등록 및 관리
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      다른 사용자에게 영상 수정 권한을 부여하려면 상대방의 UID를 입력하세요.
                    </p>
                  </div>

                  <form onSubmit={handleAddAdmin} className="space-y-2">
                    <input
                      type="text"
                      value={newUid}
                      onChange={(e) => setNewUid(e.target.value)}
                      maxLength={PORTION_ID_MAX_LENGTH}
                      placeholder="사용자 Firebase UID 입력"
                      aria-label="추가할 관리자 UID"
                      className="w-full px-3 py-2 text-xs bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newLabel}
                        onChange={(e) => setNewLabel(e.target.value)}
                        maxLength={ADMIN_LABEL_MAX_LENGTH}
                        placeholder="이름 또는 직분 (예: 미디어 팀장)"
                        aria-label="추가할 관리자 이름 또는 직분"
                        className="flex-1 px-3 py-2 text-xs bg-white border border-stone-300 rounded-md text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-[#1E3A8A]"
                      />
                      <button
                        type="submit"
                        disabled={submitting}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md bg-stone-900 text-white hover:bg-stone-800 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                      >
                        <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>등록</span>
                      </button>
                    </div>
                  </form>

                  {manageError && (
                    <p className="text-xs text-red-700">{manageError}</p>
                  )}
                  {manageSuccess && (
                    <p className="text-xs text-emerald-700">{manageSuccess}</p>
                  )}

                  {adminMembers.length > 0 && (
                    <ul className="divide-y divide-stone-100 border border-stone-200 rounded-md bg-[#FBF9F5]">
                      {adminMembers.map((member) => (
                        <li
                          key={member.uid}
                          className="px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-stone-800 truncate">
                              {member.label}
                            </p>
                            <p className="text-[11px] font-mono text-stone-500 truncate">
                              {member.uid}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleRemoveAdmin(member.uid)}
                            aria-label={`${member.label} 권한 해제`}
                            className="p-1.5 text-stone-400 hover:text-red-700 rounded hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="pt-2 border-t border-stone-200 flex justify-end">
                <button
                  type="button"
                  onClick={() => void onLogout()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>로그아웃</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
