import { getRegistrationPasswordError, isStrongPassword } from './password-validation';

describe('registration password validation', () => {
  it('accepts passwords that satisfy all strength rules', () => {
    expect(isStrongPassword('StrongPassword123!')).toBe(true);
    expect(getRegistrationPasswordError('StrongPassword123!', 'StrongPassword123!')).toBe('');
  });

  it('rejects weak passwords and mismatched confirmations', () => {
    expect(isStrongPassword('weak')).toBe(false);
    expect(getRegistrationPasswordError('StrongPassword123!', 'DifferentPassword123!')).toBe('Passwords do not match.');
    expect(getRegistrationPasswordError('weak', 'weak')).toBe('Please choose a stronger password.');
  });

  it('rejects passwords longer than 128 characters', () => {
    const password = `A1!${'a'.repeat(126)}`;
    expect(isStrongPassword(password)).toBe(false);
  });
});
