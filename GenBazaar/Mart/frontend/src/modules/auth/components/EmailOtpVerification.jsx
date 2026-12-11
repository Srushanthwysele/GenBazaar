import { useEffect, useState } from "react";
import { Button, Input } from "../../../components/Ui";
import { requestEmailOtp, verifyEmailOtp } from "../../../services/authService";

function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${String(remainder).padStart(2, "0")}`;
}

export default function EmailOtpVerification({ email, verifiedEmail, onVerified }) {
  const normalizedEmail = email.trim().toLowerCase();
  const [challenge, setChallenge] = useState(null);
  const [testCode, setTestCode] = useState("");
  const [code, setCode] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!challenge || verifiedEmail === normalizedEmail) return undefined;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [challenge, normalizedEmail, verifiedEmail]);

  const isVerified = Boolean(normalizedEmail && verifiedEmail === normalizedEmail);
  const cooldown = challenge ? Math.max(0, Math.ceil((challenge.resendAt - now) / 1000)) : 0;
  const expiry = challenge ? Math.max(0, Math.ceil((challenge.expiresAt - now) / 1000)) : 0;

  async function sendOtp() {
    setError("");
    setFeedback("");
    setBusy(true);
    try {
      const result = await requestEmailOtp(normalizedEmail);
      setChallenge(result);
      setTestCode(result.testCode || "");
      setCode("");
      setNow(Date.now());
      onVerified("");
      setFeedback(result.delivery === "mock"
        ? "UI test only: no email was sent. Use the mock OTP shown below."
        : "Email OTP requested.");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not request an email OTP.");
    } finally {
      setBusy(false);
    }
  }

  async function verifyOtp() {
    setError("");
    setFeedback("");
    setBusy(true);
    try {
      const result = await verifyEmailOtp(normalizedEmail, code);
      setTestCode("");
      onVerified(result.email);
      setFeedback("Email verified successfully.");
    } catch (verificationError) {
      setError(verificationError instanceof Error ? verificationError.message : "Could not verify the email OTP.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-otp" aria-label="Email verification">
      <div className="auth-otp-heading">
        <strong>Email verification</strong>
        <span>{isVerified ? "Verified" : "Required"}</span>
      </div>
      <Button
        type="button"
        variant="secondary"
        disabled={busy || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || cooldown > 0}
        onClick={sendOtp}
      >
        {busy ? "Please wait…" : cooldown > 0 ? `Resend OTP in ${formatTime(cooldown)}` : challenge ? "Resend email OTP" : "Send email OTP"}
      </Button>
      {challenge && !isVerified && (
        <>
          <Input
            id="email-otp-code"
            label="Email OTP"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            hint="Enter the six-digit code sent to your email address."
          />
          <p className="auth-otp-countdown" role="timer">
            {expiry > 0 ? `OTP expires in ${formatTime(expiry)}.` : "OTP expired. Request a new code."}
          </p>
          {import.meta.env.DEV && testCode && expiry > 0 && (
            <p className="auth-otp-mock">
              <strong>Mock adapter — UI testing only.</strong> No email was sent. Test OTP: <code>{testCode}</code>
            </p>
          )}
          <Button type="button" disabled={busy || expiry === 0 || code.length !== 6} onClick={verifyOtp}>
            {busy ? "Verifying…" : "Verify email OTP"}
          </Button>
        </>
      )}
      {feedback && <p className="auth-otp-success" role="status">{feedback}</p>}
      {error && <p className="auth-feedback" role="alert">{error}</p>}
    </section>
  );
}
