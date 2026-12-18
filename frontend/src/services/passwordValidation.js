export function validatePasswordChange({ currentPassword, newPassword, confirmPassword }) {
  if (!currentPassword) return "Enter your current password.";
  if (newPassword !== confirmPassword) {
    return "New password and confirmation do not match.";
  }
  if (
    newPassword.length < 8
    || newPassword.length > 128
    || !/[a-z]/.test(newPassword)
    || !/[A-Z]/.test(newPassword)
    || !/\d/.test(newPassword)
    || !/[^A-Za-z0-9]/.test(newPassword)
  ) {
    return "Please choose a stronger password.";
  }
  return "";
}
