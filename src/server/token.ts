import { createHmac, timingSafeEqual } from "node:crypto";

export const SESSION_DAYS = 7;

export type Secrets = { password: string; secret: string };

const mac = (key: string | Buffer, text: string) => createHmac("sha256", key).update(text).digest();

/** The signing key depends on the password, so changing the password ends every session. */
const signingKey = ({ password, secret }: Secrets) => mac(secret, `session:${password}`);

export function createToken(secrets: Secrets, now = Date.now()): string {
  const expires = String(now + SESSION_DAYS * 86_400_000);
  return `${expires}.${mac(signingKey(secrets), expires).toString("base64url")}`;
}

export function verifyToken(secrets: Secrets, token: string | undefined, now = Date.now()): boolean {
  const match = token?.match(/^(\d{1,16})\.([\w-]{43})$/);
  if (!match) return false;
  const given = Buffer.from(match[2]!, "base64url");
  const expected = mac(signingKey(secrets), match[1]!);
  return given.length === expected.length && timingSafeEqual(given, expected) && Number(match[1]) > now;
}

/** Compares fixed-length digests so timing says nothing about the password. */
export const passwordMatches = ({ password, secret }: Secrets, given: string) =>
  timingSafeEqual(mac(secret, `password:${password}`), mac(secret, `password:${given}`));

export const fingerprint = ({ secret }: Secrets, value: string) => mac(secret, `ip:${value}`).toString("base64url");
