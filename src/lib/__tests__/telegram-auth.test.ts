import crypto from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isTelegramAuthFresh,
  type TelegramAuthPayload,
  verifyTelegramHash,
} from "@/lib/telegram-auth";
import { POST } from "@/app/api/auth/telegram/route";

function signTelegramPayload(
  fields: {
    id: number | string;
    first_name?: string;
    last_name?: string;
    username?: string;
    photo_url?: string;
    auth_date: number | string;
  },
  botToken: string
): TelegramAuthPayload {
  const pairs = Object.entries(fields)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${String(v)}`);
  const secretKey = crypto.createHash("sha256").update(botToken).digest();
  const hash = crypto
    .createHmac("sha256", secretKey)
    .update(pairs.join("\n"))
    .digest("hex");
  return { ...fields, hash };
}

describe("telegram-auth verification helpers", () => {
  const botToken = "123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11";

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("verifies a valid Telegram HMAC-SHA256 signature and rejects tampering", () => {
    const now = Math.floor(Date.now() / 1000);
    const signed = signTelegramPayload(
      {
        id: 987654321,
        first_name: "Oyen",
        username: "oyen_iium",
        auth_date: now,
      },
      botToken
    );

    expect(verifyTelegramHash(signed, botToken)).toBe(true);
    expect(verifyTelegramHash({ ...signed, username: "attacker" }, botToken)).toBe(false);
    expect(verifyTelegramHash(signed, "wrong-bot-token")).toBe(false);
    expect(verifyTelegramHash({ ...signed, hash: "not-hex" }, botToken)).toBe(false);
  });

  it("enforces the 24-hour auth_date freshness window", () => {
    const now = 1_800_000_000;
    expect(isTelegramAuthFresh(now - 60, now)).toBe(true);
    expect(isTelegramAuthFresh(now - 86400, now)).toBe(true);
    expect(isTelegramAuthFresh(now - 86401, now)).toBe(false);
    expect(isTelegramAuthFresh(0, now)).toBe(false);
    expect(isTelegramAuthFresh(Number.NaN, now)).toBe(false);
  });

  it("POST /api/auth/telegram rejects unconfigured, malformed, expired, and tampered requests", async () => {
    // 503 when server env vars are missing
    vi.stubEnv("TELEGRAM_BOT_TOKEN", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    const unconfiguredRes = await POST(
      new Request("http://localhost/api/auth/telegram", {
        method: "POST",
        body: JSON.stringify({}),
      })
    );
    expect(unconfiguredRes.status).toBe(503);

    vi.stubEnv("TELEGRAM_BOT_TOKEN", botToken);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "service-role-test-key");

    // 400 invalid JSON
    const badJsonRes = await POST(
      new Request("http://localhost/api/auth/telegram", {
        method: "POST",
        body: "{bad-json",
      })
    );
    expect(badJsonRes.status).toBe(400);

    // 400 incomplete payload
    const incompleteRes = await POST(
      new Request("http://localhost/api/auth/telegram", {
        method: "POST",
        body: JSON.stringify({ id: "123" }),
      })
    );
    expect(incompleteRes.status).toBe(400);

    // 401 expired auth_date
    const expiredPayload = signTelegramPayload(
      {
        id: 42,
        first_name: "Expired",
        auth_date: Math.floor(Date.now() / 1000) - 90000,
      },
      botToken
    );
    const expiredRes = await POST(
      new Request("http://localhost/api/auth/telegram", {
        method: "POST",
        body: JSON.stringify(expiredPayload),
      })
    );
    expect(expiredRes.status).toBe(401);

    // 401 invalid HMAC hash
    const invalidHashRes = await POST(
      new Request("http://localhost/api/auth/telegram", {
        method: "POST",
        body: JSON.stringify({
          id: 42,
          first_name: "Tampered",
          auth_date: Math.floor(Date.now() / 1000),
          hash: "a".repeat(64),
        }),
      })
    );
    expect(invalidHashRes.status).toBe(401);
  });
});
