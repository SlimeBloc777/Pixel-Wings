import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  KeyRound,
  LogIn,
  LogOut,
  Mail,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { DISPLAY_NAME_MAX_LENGTH } from '../game/constants';
import type { TranslationStrings } from '../game/i18n';
import type { AuthFormMode, AuthStage, LeaderboardEntry, UserProfile } from '../game/types';
import { MedalBadge } from './MedalBadge';
import { PixelBirdPreview } from './PixelBirdPreview';

interface LeaderboardPanelProps {
  t: TranslationStrings;
  entries: LeaderboardEntry[];
  loading: boolean;
  error: string | null;
  currentUid: string | null;
  currentEmail: string | null;
  userProfile: UserProfile | null;
  localBestScore: number;
  authStage: AuthStage;
  authLoading: boolean;
  authError: string | null;
  authNotice: string | null;
  resendCooldown: number;
  onRefresh: () => void;
  onSignInGoogle: () => void;
  onEmailLogin: (email: string, password: string) => Promise<boolean>;
  onEmailRegister: (email: string, password: string, confirmPassword: string) => Promise<boolean>;
  onPasswordReset: (email: string) => Promise<boolean>;
  onCheckEmailVerified: () => Promise<void>;
  onResendVerification: () => Promise<void>;
  onCompleteDisplayName: (displayName: string) => Promise<void>;
  onClearAuthMessages: () => void;
  onSignOut: () => void;
  onUpdateDisplayName: (newName: string) => Promise<void>;
  onCloseMobile?: () => void;
  cloudSyncError?: string | null;
  cloudSyncBusy?: boolean;
  onRetryCloudSync?: () => void;
}

export function LeaderboardPanel({
  t,
  entries,
  loading,
  error,
  currentUid,
  currentEmail,
  userProfile,
  localBestScore,
  authStage,
  authLoading,
  authError,
  authNotice,
  resendCooldown,
  onRefresh,
  onSignInGoogle,
  onEmailLogin,
  onEmailRegister,
  onPasswordReset,
  onCheckEmailVerified,
  onResendVerification,
  onCompleteDisplayName,
  onClearAuthMessages,
  onSignOut,
  onUpdateDisplayName,
  onCloseMobile,
  cloudSyncError = null,
  cloudSyncBusy = false,
  onRetryCloudSync,
}: LeaderboardPanelProps) {
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [savingName, setSavingName] = useState(false);

  const [formMode, setFormMode] = useState<AuthFormMode>('menu');
  const [emailInput, setEmailInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [onboardingName, setOnboardingName] = useState('');

  useEffect(() => {
    if (authStage !== 'guest') {
      setFormMode('menu');
      setPasswordInput('');
      setConfirmInput('');
    }
  }, [authStage]);

  const switchMode = (next: AuthFormMode) => {
    setFormMode(next);
    onClearAuthMessages();
  };

  const startEdit = () => {
    setNameDraft(userProfile?.displayName ?? '');
    setEditingName(true);
  };

  const cancelEdit = () => {
    setEditingName(false);
    setNameDraft('');
  };

  const submitName = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nameDraft.trim().slice(0, DISPLAY_NAME_MAX_LENGTH);
    if (!cleaned || savingName) return;
    setSavingName(true);
    try {
      await onUpdateDisplayName(cleaned);
      setEditingName(false);
    } finally {
      setSavingName(false);
    }
  };

  const submitEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onEmailLogin(emailInput.trim(), passwordInput);
    if (ok) setPasswordInput('');
  };

  const submitEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onEmailRegister(emailInput.trim(), passwordInput, confirmInput);
    if (ok) {
      setPasswordInput('');
      setConfirmInput('');
    }
  };

  const submitReset = async (e: React.FormEvent) => {
    e.preventDefault();
    await onPasswordReset(emailInput.trim());
  };

  const submitOnboardingName = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = onboardingName.trim().slice(0, DISPLAY_NAME_MAX_LENGTH);
    if (!cleaned || authLoading) return;
    await onCompleteDisplayName(cleaned);
    setOnboardingName('');
  };

  const currentRankIndex =
    currentUid && authStage === 'signed_in'
      ? entries.findIndex((entry) => entry.uid === currentUid)
      : -1;

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#263854]">
        <div className="flex items-center gap-2 min-w-0">
          <Trophy className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-100 truncate">{t.leaderboardTitle}</h2>
          <span className="text-xs text-slate-400 shrink-0">· Top 25</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            aria-label={t.refreshAria}
            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-[#1a2a42] transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label={t.closeAria}
              className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-100 hover:bg-[#1a2a42] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Account section */}
      <div className="py-3 border-b border-[#263854]">
        {authStage === 'signed_in' && userProfile && currentUid ? (
          <div className="space-y-2">
            {editingName ? (
              <form onSubmit={submitName} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  maxLength={DISPLAY_NAME_MAX_LENGTH}
                  placeholder={t.aliasPlaceholder}
                  autoFocus
                  className="flex-1 min-w-0 bg-[#0b1220] border border-[#2f4566] rounded-lg px-2.5 py-1.5 text-sm text-slate-100 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={savingName || !nameDraft.trim()}
                  aria-label={t.saveAliasAria}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-amber-400 text-slate-950 hover:bg-amber-300 disabled:opacity-50 shrink-0"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={cancelEdit}
                  aria-label={t.cancelAria}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg bg-[#1a2a42] text-slate-300 hover:text-white shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </form>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <PixelBirdPreview skinId={userProfile.selectedSkin} scale={2} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-sm font-semibold text-slate-100 truncate">
                        {userProfile.displayName}
                      </span>
                      <button
                        type="button"
                        onClick={startEdit}
                        aria-label={t.editAliasAria}
                        className="text-slate-400 hover:text-amber-300 transition-colors shrink-0"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="text-xs text-slate-400 font-mono-tabular">
                      {currentRankIndex >= 0
                        ? t.rankPos(currentRankIndex + 1)
                        : `${t.record} ${userProfile.bestScore}`}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-[#1a2a42] transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  {t.signOut}
                </button>
              </div>
            )}
          </div>
        ) : authStage === 'verify_email' ? (
          <div className="space-y-2.5 bg-[#0b1220]/70 border border-sky-400/30 rounded-xl p-3">
            <div className="flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-slate-100">{t.authVerifyTitle}</p>
                <p className="text-[11px] text-slate-300 leading-relaxed mt-0.5">
                  {t.authVerifyHint(currentEmail || '')}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onCheckEmailVerified}
                disabled={authLoading}
                className="flex-1 min-w-[140px] py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors disabled:opacity-60"
              >
                {t.authVerifyCheckBtn}
              </button>
              <button
                type="button"
                onClick={onResendVerification}
                disabled={authLoading || resendCooldown > 0}
                className="py-2 px-3 rounded-lg bg-[#17253b] hover:bg-[#203350] text-slate-200 font-medium text-xs transition-colors disabled:opacity-50"
              >
                {resendCooldown > 0 ? t.authVerifyResendWait(resendCooldown) : t.authVerifyResendBtn}
              </button>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="text-[11px] text-slate-400 hover:text-slate-200 inline-flex items-center gap-1 transition-colors"
            >
              <LogOut className="w-3 h-3" />
              {t.signOut}
            </button>
          </div>
        ) : authStage === 'choose_name' ? (
          <form
            onSubmit={submitOnboardingName}
            className="space-y-2.5 bg-[#0b1220]/70 border border-amber-400/35 rounded-xl p-3"
          >
            <div className="flex items-start gap-2">
              <UserCheck className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-100">{t.authChooseNameTitle}</p>
                <p className="text-[11px] text-slate-300 leading-relaxed mt-0.5">
                  {t.authChooseNameHint}
                </p>
              </div>
            </div>
            <input
              type="text"
              value={onboardingName}
              onChange={(e) => setOnboardingName(e.target.value)}
              maxLength={DISPLAY_NAME_MAX_LENGTH}
              placeholder={t.aliasPlaceholder}
              autoFocus
              required
              className="w-full bg-[#0b1220] border border-[#2f4566] rounded-lg px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-amber-400"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={authLoading || !onboardingName.trim()}
                className="flex-1 py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors disabled:opacity-60"
              >
                {t.authChooseNameBtn}
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="py-2 px-2.5 rounded-lg bg-[#17253b] hover:bg-[#203350] text-slate-300 text-xs transition-colors"
                aria-label={t.signOut}
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        ) : formMode === 'menu' ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-200">{t.guestMode}</p>
                <p className="text-xs text-slate-400 font-mono-tabular">
                  {t.localBest(localBestScore)}
                </p>
              </div>
              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={authLoading}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" />
                {authLoading ? t.signingIn : t.signInGoogle}
              </button>
            </div>
            <button
              type="button"
              onClick={() => switchMode('login')}
              disabled={authLoading}
              className="w-full py-2 px-3 rounded-lg bg-[#17253b] hover:bg-[#203350] border border-[#2f4566] text-slate-200 font-medium text-xs transition-colors inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              <Mail className="w-3.5 h-3.5 text-sky-300" />
              {t.authOrEmail}
            </button>
          </div>
        ) : (
          <div className="space-y-2.5 bg-[#0b1220]/70 border border-[#263854] rounded-xl p-3">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => switchMode('menu')}
                className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-100 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {t.authBackToOptions}
              </button>
              {formMode !== 'reset' && (
                <div className="flex items-center gap-1 bg-[#111c2d] p-0.5 rounded-lg border border-[#263854]">
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                      formMode === 'login'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {t.authTabLogin}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode('register')}
                    className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                      formMode === 'register'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {t.authTabRegister}
                  </button>
                </div>
              )}
            </div>

            {formMode === 'login' && (
              <form onSubmit={submitEmailLogin} className="space-y-2">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder={t.authEmailPlaceholder}
                  aria-label={t.authEmailLabel}
                  autoComplete="email"
                  required
                  className="w-full bg-[#0b1220] border border-[#2f4566] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                />
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder={t.authPasswordLabel}
                  aria-label={t.authPasswordLabel}
                  autoComplete="current-password"
                  required
                  className="w-full bg-[#0b1220] border border-[#2f4566] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors disabled:opacity-60"
                >
                  {authLoading ? t.signingIn : t.authLoginBtn}
                </button>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => switchMode('reset')}
                    className="text-[11px] text-sky-300 hover:text-sky-200 transition-colors"
                  >
                    {t.authForgotPassword}
                  </button>
                </div>
              </form>
            )}

            {formMode === 'register' && (
              <form onSubmit={submitEmailRegister} className="space-y-2">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder={t.authEmailPlaceholder}
                  aria-label={t.authEmailLabel}
                  autoComplete="email"
                  required
                  className="w-full bg-[#0b1220] border border-[#2f4566] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                />
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder={t.authPasswordLabel}
                  aria-label={t.authPasswordLabel}
                  autoComplete="new-password"
                  minLength={6}
                  required
                  className="w-full bg-[#0b1220] border border-[#2f4566] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                />
                <input
                  type="password"
                  value={confirmInput}
                  onChange={(e) => setConfirmInput(e.target.value)}
                  placeholder={t.authConfirmPasswordLabel}
                  aria-label={t.authConfirmPasswordLabel}
                  autoComplete="new-password"
                  minLength={6}
                  required
                  className="w-full bg-[#0b1220] border border-[#2f4566] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs transition-colors disabled:opacity-60"
                >
                  {authLoading ? t.signingIn : t.authRegisterBtn}
                </button>
              </form>
            )}

            {formMode === 'reset' && (
              <form onSubmit={submitReset} className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-100">
                  <KeyRound className="w-3.5 h-3.5 text-sky-300" />
                  <span>{t.authResetTitle}</span>
                </div>
                <p className="text-[11px] text-slate-400">{t.authResetHint}</p>
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder={t.authEmailPlaceholder}
                  aria-label={t.authEmailLabel}
                  autoComplete="email"
                  required
                  className="w-full bg-[#0b1220] border border-[#2f4566] rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2 px-3 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-xs transition-colors disabled:opacity-60"
                >
                  {t.authResetBtn}
                </button>
              </form>
            )}
          </div>
        )}

        {authNotice && (
          <p className="mt-2 text-xs text-emerald-300 leading-snug">{authNotice}</p>
        )}
        {cloudSyncError && authStage === 'signed_in' && (
          <div className="mt-2 rounded-lg border border-rose-400/35 bg-rose-500/10 px-2.5 py-2 flex items-start justify-between gap-2">
            <p className="text-[11px] text-rose-200 leading-snug break-words min-w-0">{cloudSyncError}</p>
            {onRetryCloudSync && (
              <button
                type="button"
                onClick={onRetryCloudSync}
                disabled={cloudSyncBusy}
                className="shrink-0 px-2 py-1 rounded-md border border-rose-400/40 bg-rose-400/15 hover:bg-rose-400/25 text-[11px] font-medium text-rose-100 transition-colors disabled:opacity-50 inline-flex items-center gap-1"
              >
                <RefreshCw className={`w-3 h-3 ${cloudSyncBusy ? 'animate-spin' : ''}`} />
                <span>{t.cloudRetrySync}</span>
              </button>
            )}
          </div>
        )}
        {authError && (
          <p className="mt-2 text-xs text-rose-300 leading-snug">{authError}</p>
        )}
      </div>

      {/* Leaderboard list */}
      <div className="flex-1 min-h-0 overflow-y-auto pt-2 pr-1">
        {loading && entries.length === 0 ? (
          <div className="space-y-2 py-2">
            {[0, 1, 2, 3, 4].map((idx) => (
              <div
                key={idx}
                className="h-11 rounded-lg bg-[#17253b]/60 animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="py-8 text-center space-y-3">
            <p className="text-sm text-rose-300">{error}</p>
            <button
              type="button"
              onClick={onRefresh}
              className="px-4 py-2 rounded-lg bg-[#17253b] hover:bg-[#203350] text-xs font-medium text-slate-200 transition-colors"
            >
              {t.retry}
            </button>
          </div>
        ) : entries.length === 0 ? (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-200">
              {t.lbEmptyTitle}
            </p>
            <p className="text-xs text-slate-400 leading-relaxed max-w-[240px] mx-auto">
              {t.lbEmptyHint}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#1d2d45]">
            {entries.map((entry, idx) => {
              const rank = idx + 1;
              const isMe =
                authStage === 'signed_in' && currentUid !== null && entry.uid === currentUid;
              const rankColor =
                rank === 1
                  ? 'text-amber-300'
                  : rank === 2
                    ? 'text-slate-200'
                    : rank === 3
                      ? 'text-orange-300'
                      : 'text-slate-400';

              return (
                <div
                  key={entry.uid}
                  className={`flex items-center gap-2.5 py-2.5 px-2 rounded-lg transition-colors ${
                    isMe ? 'bg-amber-400/10' : ''
                  }`}
                >
                  <span
                    className={`w-6 text-right text-xs font-bold font-mono-tabular shrink-0 ${rankColor}`}
                  >
                    {rank}
                  </span>
                  <PixelBirdPreview skinId={entry.skinId} scale={1} className="w-6 h-4" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-sm truncate ${
                          isMe ? 'font-bold text-amber-200' : 'font-medium text-slate-100'
                        }`}
                      >
                        {entry.displayName}
                      </span>
                      {isMe && (
                        <span className="text-[11px] text-amber-300/90 shrink-0">{t.youTag}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-mono-tabular">
                      <Coins className="w-3 h-3 text-amber-400/80" aria-hidden="true" />
                      <span>{entry.bestCoins}</span>
                    </div>
                  </div>
                  <MedalBadge medal={entry.medal} size="sm" />
                  <span className="font-mono-tabular text-sm font-bold text-slate-100 w-12 text-right shrink-0">
                    {entry.bestScore}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
