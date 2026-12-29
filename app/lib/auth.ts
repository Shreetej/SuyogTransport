// Simple shared-password gate for the /admin area. Suitable for a single-user
// internal tool run locally; swap for real auth if the app is ever hosted.
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "suyog_admin";
const PASSWORD = process.env.ADMIN_PASSWORD || "suyog";

// Opaque token so the raw password is never stored in the cookie.
function token(): string {
  let h = 2166136261;
  const s = `suyog::${PASSWORD}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export async function isAuthed(): Promise<boolean> {
  const c = await cookies();
  return c.get(COOKIE)?.value === token();
}

export async function login(password: string): Promise<boolean> {
  if (password !== PASSWORD) return false;
  const c = await cookies();
  c.set(COOKIE, token(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return true;
}

export async function logout(): Promise<void> {
  const c = await cookies();
  c.delete(COOKIE);
}

export async function requireAuth(): Promise<void> {
  if (!(await isAuthed())) redirect("/admin/login");
}
