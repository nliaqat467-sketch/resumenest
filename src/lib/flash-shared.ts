export const FLASH_COOKIE = "cs-flash";

export interface FlashMessage {
  type: "success" | "error" | "info";
  message: string;
}

/** Standard result returned by every server action to its form. */
export interface ActionState {
  ok?: boolean;
  message?: string;
  fieldErrors?: Record<string, string | undefined>;
  /** Extra data some forms need (e.g. "email not verified" → show resend). */
  code?: string;
  /** Echo of submitted values so forms can keep them after an error. */
  values?: Record<string, string>;
}

export const initialActionState: ActionState = {};
