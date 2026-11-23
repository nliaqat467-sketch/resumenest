/**
 * Turns Supabase Auth errors into short, safe messages.
 * Raw provider messages are never shown, so internals don't leak to users.
 */
interface AuthLikeError {
  code?: string;
  status?: number;
  message?: string;
}

export function friendlyAuthError(error: AuthLikeError | null | undefined, fallback = "Something went wrong. Please try again."): string {
  if (!error) return fallback;
  const code = error.code ?? "";
  const message = (error.message ?? "").toLowerCase();

  if (code === "invalid_credentials" || message.includes("invalid login credentials")) return "Incorrect email or password.";
  if (code === "email_not_confirmed" || message.includes("email not confirmed")) return "Please verify your email first. We can send you a new link.";
  if (code === "user_already_exists" || code === "email_exists" || message.includes("already registered"))
    return "An account with this email already exists. Try logging in or resetting your password.";
  if (code === "weak_password" || message.includes("password should")) return "That password is too weak. Please choose a stronger one.";
  if (code === "same_password") return "Your new password must be different from your current one.";
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit" || error.status === 429)
    return "Too many requests. Please wait a little and try again.";
  if (code === "otp_expired" || message.includes("expired")) return "This link has expired. Please request a new one.";
  if (code === "provider_disabled" || message.includes("provider is not enabled")) return "This sign-in method isn't enabled yet.";
  if (code === "signup_disabled") return "New sign-ups are currently disabled.";
  if (code === "user_banned" || message.includes("banned")) return "This account has been suspended. Please contact support if you think this is a mistake.";
  return fallback;
}
