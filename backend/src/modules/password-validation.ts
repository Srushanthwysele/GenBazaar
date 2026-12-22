export function isStrongPassword(password: string): boolean {
  return password.length >= 8
    && password.length <= 128
    && /[a-z]/.test(password)
    && /[A-Z]/.test(password)
    && /\d/.test(password)
    && /[^A-Za-z0-9]/.test(password);
}

export function getRegistrationPasswordError(password: string, confirmation: string): string {
  if (password !== confirmation) return 'Passwords do not match.';
  if (!isStrongPassword(password)) return 'Please choose a stronger password.';
  return '';
}
