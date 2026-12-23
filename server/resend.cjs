/* eslint-env node */

class MailDeliveryError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

async function sendResendCode({ key, from, email, code }) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000),
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from, to: [email], subject: 'EveSense verification code',
      text: 'Your EveSense code is ' + code + '. It expires in 10 minutes. Enter it only in the EveSense app.',
    }),
  });
  if (response.ok) {
    await response.body?.cancel();
    return;
  }
  const error = await response.json().catch(() => null);
  if (response.status === 403 && typeof error?.message === 'string' &&
      /only send testing emails to your own email address/i.test(error.message)) {
    throw new MailDeliveryError('testSenderRestricted');
  }
  if (response.status === 403 && typeof error?.message === 'string' && /domain is not verified/i.test(error.message)) {
    throw new MailDeliveryError('senderDomainUnverified');
  }
  throw new MailDeliveryError('emailUnavailable');
}

module.exports = { MailDeliveryError, sendResendCode };
