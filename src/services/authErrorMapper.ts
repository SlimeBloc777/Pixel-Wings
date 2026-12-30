import type { TranslationStrings } from '../game/i18n';

export function mapAuthError(err: unknown, t: TranslationStrings, fallback?: string): string {
  const code =
    err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code || '') : '';
  switch (code) {
    case 'auth/invalid-email':
      return t.authErrInvalidEmail;
    case 'auth/weak-password':
      return t.authErrWeakPassword;
    case 'auth/email-already-in-use':
      return t.authErrEmailInUse;
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return t.authErrInvalidCreds;
    case 'auth/too-many-requests':
      return t.authErrTooManyRequests;
    case 'auth/operation-not-allowed':
      return t.authErrEmailDisabled;
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return t.authErrGoogleCancelled;
    case 'auth/popup-blocked':
    case 'auth/operation-not-supported-in-this-environment':
      return t.authErrPopupBlocked;
    default:
      return fallback || t.authErrGeneric;
  }
}
