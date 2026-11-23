import "server-only";
import { cookies } from "next/headers";
import { FLASH_COOKIE, type FlashMessage } from "@/lib/flash-shared";

/** Show a toast on the next page after a server redirect (read once by <FlashToast />). */
export async function setFlash(message: FlashMessage) {
  const cookieStore = await cookies();
  cookieStore.set(FLASH_COOKIE, encodeURIComponent(JSON.stringify(message)), {
    path: "/",
    maxAge: 60,
    sameSite: "lax",
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
  });
}
