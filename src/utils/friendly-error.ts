const messages: Record<string, string> = {
  invalid_credentials: "That email and password don't match. Please try again.",
  email_not_confirmed: 'Please confirm your email first. The link is in your inbox.',
  user_already_exists: 'An account with this email already exists. Try logging in.',
  email_exists: 'An account with this email already exists. Try logging in.',
  weak_password: 'Please choose a stronger password.',
  same_password: 'Please choose a password you have not used here before.',
  over_email_send_rate_limit: 'Too many emails were requested. Please wait a few minutes and try again.',
  over_request_rate_limit: 'Too many attempts. Please wait a few minutes and try again.',
  signup_disabled: 'New accounts are not open right now.',
  otp_expired: 'This link has expired. Please request a new one.',
  flow_state_expired: 'This link has expired. Please request a new one.',
  flow_state_not_found: 'This link has already been used or has expired. Please request a new one.',
  bad_code_verifier: 'This link was already used, or was requested on another phone. Please request a new one.',
  pkce_code_verifier_not_found: 'This link was already used, or was requested on another phone. Please request a new one.',
  PGRST202: "PRAYR's database needs its latest update before this will work.",
  PGRST204: "PRAYR's database needs its latest update before this will work.",
  PGRST116: "We couldn't find this. It may have been deleted.",
  photo_unreadable: "That photo couldn't be opened. Please try another one.",
  '22023': "That timezone isn't recognised. Please choose another.",
};

/** True when a genuine link was opened somewhere other than where it was requested. */
export function isOpenedElsewhere(error: unknown): boolean {
  const { code, name } = (error ?? {}) as { code?: string; name?: string };
  return (
    name === 'AuthPKCECodeVerifierMissingError' ||
    code === 'pkce_code_verifier_not_found' ||
    code === 'bad_code_verifier'
  );
}

/** True when the server was never reached. Each platform words this differently. */
export function isConnectionError(error: unknown): boolean {
  const { name, message } = (error ?? {}) as { name?: string; message?: string };
  return (
    name === 'AuthRetryableFetchError' ||
    /fetch failed|failed to fetch|network request failed|load failed/i.test(message ?? '')
  );
}

/** Turns a service error into something calm and useful, without exposing internals. */
export function friendlyError(error: unknown): string {
  const { code, name, message } = (error ?? {}) as { code?: string; name?: string; message?: string };
  if (code && messages[code]) return messages[code];
  if (message === 'Bucket not found') return messages.PGRST202;
  if (name === 'AuthPKCECodeVerifierMissingError') return messages.pkce_code_verifier_not_found;
  if (isConnectionError(error)) {
    return "We couldn't reach PRAYR. Check your connection and try again.";
  }
  return 'Something went wrong. Please try again.';
}
