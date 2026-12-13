import { timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';

const COOKIE = '__sa';
const MAX_AGE = 8 * 3600; // 8 hours

/** True when `value`, the `__sa` cookie as Next hands it over (already
 *  URI-decoded), is `ADMIN_TOKEN`. Decoding it again would break a token
 *  containing `%`. */
export function isSuperAdmin(value: string | undefined): boolean {
  const token = process.env.ADMIN_TOKEN;
  if (!token || !value) return false;
  const a = Buffer.from(value);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** isSuperAdmin for the current Server Component or Server Action request. */
export async function hasSuperAdminCookie(): Promise<boolean> {
  return isSuperAdmin((await cookies()).get(COOKIE)?.value);
}

export function superAdminCookie(token: string): string {
  return `${COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Strict; Max-Age=${MAX_AGE}`;
}

export function clearSuperAdminCookie(): string {
  return `${COOKIE}=; HttpOnly; Path=/; SameSite=Strict; Max-Age=0`;
}
