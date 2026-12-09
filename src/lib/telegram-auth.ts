import crypto from "node:crypto";

export interface TelegramAuthPayload {
  id: number | string;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number | string;
  hash: string;
  [key: string]: unknown;
}

export const TELEGRAM_AUTH_MAX_AGE_SECONDS = 86400;

export function isTelegramAuthFresh(
  authDate: number,
  nowSeconds = Math.floor(Date.now() / 1000)
): boolean {
  if (!Number.isFinite(authDate) || authDate <= 0) {
    return false;
  }
  return Math.abs(nowSeconds - authDate) <= TELEGRAM_AUTH_MAX_AGE_SECONDS;
}

export function verifyTelegramHash(
  payload: TelegramAuthPayload,
  botToken: string
): boolean {
  const incomingHash = String(payload.hash || "").toLowerCase();
  if (!/^[0-9a-f]{64}$/.test(incomingHash)) {
    return false;
  }

  const pairs = Object.entries(payload)
    .filter(
      ([key, value]) =>
        key !== "hash" && value !== undefined && value !== null && value !== ""
    )
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${String(value)}`);

  const dataCheckString = pairs.join("\n");
  const secretKey = crypto.createHash("sha256").update(botToken).digest();
  const computedHex = crypto
    .createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest("hex");

  const a = Buffer.from(computedHex, "hex");
  const b = Buffer.from(incomingHash, "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
