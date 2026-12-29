// Router compatibility does not forward navigation state. Keep only the email,
// in memory for the current tab, and discard it on the first reset-page mount.
let pending = '';
export function rememberRecoveryEmail(email: string) {
  pending = email.trim();
}
export function takeRecoveryEmail() {
  const email = pending;
  pending = '';
  return email;
}
