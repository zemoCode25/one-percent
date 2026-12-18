// Stateless session token for the single-user password gate.
//
//   token = "<expiresAt seconds>.<hex HMAC-SHA256(APP_PASSWORD, payload)>"
//
// Signed with the password itself: changing APP_PASSWORD signs everyone out.
// Pure Web Crypto, no Next imports, so both src/proxy.ts and server code can
// use it. Holds no secrets of its own.

export const SESSION_COOKIE = "op_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 180; // 180 days: an installed PWA

const encoder = new TextEncoder();
const payload = (expiresAt: number) => `onepercent-session:v1:${expiresAt}`;

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return toHex(await crypto.subtle.sign("HMAC", key, encoder.encode(message)));
}

export async function sha256Hex(value: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", encoder.encode(value)));
}

/** Constant-time comparison of two strings of equal length. */
export function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function createSessionToken(secret: string, now = Date.now()): Promise<string> {
  const expiresAt = Math.floor(now / 1000) + SESSION_MAX_AGE_SECONDS;
  return `${expiresAt}.${await hmacHex(secret, payload(expiresAt))}`;
}

export async function verifySessionToken(
  token: string | undefined,
  secret: string | undefined,
  now = Date.now(),
): Promise<boolean> {
  if (!token || !secret) return false;
  const [expires, signature, extra] = token.split(".");
  if (extra !== undefined || !/^\d{1,12}$/.test(expires ?? "") || !signature) return false;
  const expiresAt = Number(expires);
  if (expiresAt * 1000 <= now) return false;
  return timingSafeEqual(signature, await hmacHex(secret, payload(expiresAt)));
}
