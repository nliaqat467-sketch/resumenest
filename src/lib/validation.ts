/**
 * Input validation shared by the browser (instant feedback) and the server
 * (the real check — the server never trusts the browser).
 */

export const EMAIL_PATTERN = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

export interface PasswordRule {
  id: string;
  label: string;
  test: (password: string) => boolean;
}

export const passwordRules: PasswordRule[] = [
  { id: "length", label: "At least 8 characters", test: (p) => p.length >= 8 },
  { id: "upper", label: "An uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { id: "lower", label: "A lowercase letter", test: (p) => /[a-z]/.test(p) },
  { id: "number", label: "A number", test: (p) => /\d/.test(p) },
  { id: "symbol", label: "A symbol (e.g. ! @ # ?)", test: (p) => /[^A-Za-z0-9]/.test(p) },
];

/** 0–5, used for the strength meter. */
export const passwordScore = (password: string) => passwordRules.filter((rule) => rule.test(password)).length;

export function validateEmail(value: string): string | undefined {
  const email = value.trim();
  if (!email) return "Please enter your email address.";
  if (email.length > 320 || !EMAIL_PATTERN.test(email)) return "Please enter a valid email address.";
  return undefined;
}

export function validateNewPassword(value: string): string | undefined {
  if (!value) return "Please create a password.";
  if (value.length > 72) return "Passwords can be at most 72 characters.";
  const missing = passwordRules.filter((rule) => !rule.test(value));
  if (missing.length) return `Password needs: ${missing.map((rule) => rule.label.toLowerCase()).join(", ")}.`;
  return undefined;
}

export function validateConfirm(password: string, confirm: string): string | undefined {
  if (!confirm) return "Please confirm your password.";
  if (password !== confirm) return "Passwords do not match.";
  return undefined;
}

export function validateName(value: string): string | undefined {
  const name = value.trim();
  if (name.length < 2) return "Please enter your full name.";
  if (name.length > 120) return "Name is too long (120 characters max).";
  if (/[<>{}]/.test(name)) return "Name contains characters that aren't allowed.";
  return undefined;
}

export function validateOptionalText(value: string, label: string, max = 120): string | undefined {
  if (value.trim().length > max) return `${label} is too long (${max} characters max).`;
  if (/[<>{}]/.test(value)) return `${label} contains characters that aren't allowed.`;
  return undefined;
}

/** Only allow same-site relative redirects (blocks open redirects such as //evil.com). */
export function safeNextPath(value: unknown, fallback = "/dashboard"): string {
  if (typeof value !== "string" || value.length > 2000) return fallback;
  // Browsers drop tabs/newlines and treat "\\" like "/", so "/\t/evil.com" or "/\\evil.com" could leave the site.
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  return value;
}

export const formText = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
};
