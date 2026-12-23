export function getAuthErrorMessage(error, fallback = "We could not complete your request. Please try again.") {
  const message = error instanceof Error ? error.message : "";
  if (!message) return fallback;
  if (message.startsWith("Cannot reach ") || message.includes("Failed to fetch")) {
    return "We are unable to connect right now. Please try again shortly.";
  }
  if (message.includes("Email verification delivery") || message.includes("could not send the verification email")) {
    return "Email verification is temporarily unavailable. Please try again later.";
  }
  if (message.includes("Email or password is incorrect.")) {
    return "The email address or password is incorrect.";
  }
  if (message.includes("Password reset") && error.status >= 500) {
    return "Password reset is temporarily unavailable. Please try again later.";
  }
  return message;
}
