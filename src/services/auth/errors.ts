/** Translation key mapping, independent of Firebase imports or the UI framework. */
export function authErrorKey(error: unknown): string {
  const code =
    error && typeof error === 'object' && 'code' in error ? error.code : '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'messaging.auth.errors.invalidCredential';
    case 'auth/email-already-in-use':
      return 'messaging.auth.errors.emailUsed';
    case 'auth/weak-password':
      return 'messaging.auth.errors.weakPassword';
    case 'auth/network-request-failed':
      return 'messaging.auth.errors.network';
    case 'auth/too-many-requests':
      return 'messaging.auth.errors.tooMany';
    default:
      return 'messaging.auth.errors.unknown';
  }
}
