export function isStrongPassword(password) {
  return password.length >= 8
    && password.length <= 128
    && /[a-z]/.test(password)
    && /[A-Z]/.test(password)
    && /\d/.test(password)
    && /[^A-Za-z0-9]/.test(password);
}

export function getPasswordStrengthError(password) {
  if (!password || isStrongPassword(password)) return "";
  return "Use 8 to 128 characters with an uppercase letter, a lowercase letter, a number, and a symbol.";
}

export function getPasswordMatchMessage(password, confirmation) {
  if (!confirmation) return "";
  return password === confirmation ? "Passwords match" : "Passwords do not match";
}

export function validatePasswordChange({ currentPassword, newPassword, confirmPassword }) {
  if (!currentPassword) return "Enter your current password.";
  if (newPassword !== confirmPassword) {
    return "New password and confirmation do not match.";
  }
  if (!isStrongPassword(newPassword)) {
    return "Please choose a stronger password.";
  }
  return "";
}
