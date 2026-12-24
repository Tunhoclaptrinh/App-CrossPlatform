type FirebaseAction = 'signUp' | 'signInWithPassword' | 'sendOobCode';

const knownErrors: Record<string, string> = {
  EMAIL_EXISTS: 'emailExists', INVALID_LOGIN_CREDENTIALS: 'invalidCredentials',
  INVALID_PASSWORD: 'invalidCredentials', EMAIL_NOT_FOUND: 'invalidCredentials',
  USER_DISABLED: 'invalidCredentials', TOO_MANY_ATTEMPTS_TRY_LATER: 'rateLimited',
  WEAK_PASSWORD: 'weakPassword', PASSWORD_DOES_NOT_MEET_REQUIREMENTS: 'weakPassword',
};

export class EmailAuthError extends Error {}

async function firebase(apiKey: string, action: FirebaseAction, body: object) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const url = `https://identitytoolkit.googleapis.com/v1/accounts:${action}?key=${encodeURIComponent(apiKey)}`;
    const response = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body), credentials: 'omit', signal: controller.signal });
    if (response.url && response.url !== url) throw new EmailAuthError('emailUnavailable');
    const data = await response.json();
    if (!response.ok) {
      const code = typeof data?.error?.message === 'string' ? data.error.message.split(/\s*:/)[0] : '';
      if (action === 'sendOobCode' && 'email' in body && code === 'EMAIL_NOT_FOUND') return;
      throw new EmailAuthError(knownErrors[code] ?? 'emailUnavailable');
    }
    return data;
  } finally {
    clearTimeout(timeout);
  }
}

export async function passwordAccount(apiKey: string, email: string, password: string, registering: boolean): Promise<string> {
  const data = await firebase(apiKey, registering ? 'signUp' : 'signInWithPassword', { email, password, returnSecureToken: true });
  if (typeof data?.idToken !== 'string') throw new EmailAuthError('emailUnavailable');
  return data.idToken;
}

export async function sendVerification(apiKey: string, idToken: string) {
  await firebase(apiKey, 'sendOobCode', { requestType: 'VERIFY_EMAIL', idToken });
}

export async function sendPasswordReset(apiKey: string, email: string) {
  await firebase(apiKey, 'sendOobCode', { requestType: 'PASSWORD_RESET', email });
}
