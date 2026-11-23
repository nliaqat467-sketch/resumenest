import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { logActivity } from "@/lib/activity";
import { setFlash } from "@/lib/flash";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/validation";

const OTP_TYPES: EmailOtpType[] = ["signup", "email", "recovery", "invite", "magiclink", "email_change"];

/**
 * Landing point for every link Supabase sends:
 *  - email verification  (?token_hash=…&type=email or ?code=…)
 *  - password reset      (type=recovery)
 *  - email change        (type=email_change)
 *  - Google sign-in      (?code=… from OAuth)
 * The token is exchanged for a session on the server, then the user is redirected.
 */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const origin = url.origin;
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const rawType = url.searchParams.get("type");
  const type = OTP_TYPES.includes(rawType as EmailOtpType) ? (rawType as EmailOtpType) : null;
  const next = safeNextPath(url.searchParams.get("next"), "/dashboard");
  const isRecovery = type === "recovery" || next === "/reset-password";

  if (!isSupabaseConfigured) return NextResponse.redirect(`${origin}/login?reason=setup`);

  const supabase = await createSupabaseServerClient();
  let failed = true;
  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    failed = Boolean(error);
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    failed = Boolean(error);
  }

  if (failed) {
    return NextResponse.redirect(isRecovery ? `${origin}/forgot-password?status=expired` : `${origin}/verify-email?status=error`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (isRecovery) return NextResponse.redirect(`${origin}/reset-password`);

  if (type === "email_change") {
    if (user) await logActivity(supabase, user.id, "profile_updated", "Email address was changed.");
    await setFlash({ type: "success", message: "Your email address has been updated." });
    return NextResponse.redirect(`${origin}/dashboard/settings`);
  }

  if (type === "signup" || type === "email" || (!type && next === "/onboarding")) {
    if (user) await logActivity(supabase, user.id, "email_verified", "Email address verified.");
    return NextResponse.redirect(`${origin}/verify-email?status=success&next=${encodeURIComponent(next)}`);
  }

  // OAuth (Google)
  if (user) await logActivity(supabase, user.id, "signed_in", "Signed in with Google.");
  return NextResponse.redirect(`${origin}${next}`);
}
