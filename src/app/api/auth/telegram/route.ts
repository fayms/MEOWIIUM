import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  isTelegramAuthFresh,
  type TelegramAuthPayload,
  verifyTelegramHash,
} from "@/lib/telegram-auth";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!botToken || !supabaseUrl || !serviceRoleKey) {
    return NextResponse.json(
      {
        error:
          "Telegram login is not configured on the server (missing TELEGRAM_BOT_TOKEN or SUPABASE_SERVICE_ROLE_KEY).",
      },
      { status: 503 }
    );
  }

  let body: TelegramAuthPayload;
  try {
    body = (await request.json()) as TelegramAuthPayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const tgId = body?.id ? String(body.id).trim() : "";
  const authDate = Number(body?.auth_date);

  if (!tgId || !Number.isFinite(authDate) || !body?.hash) {
    return NextResponse.json(
      { error: "Incomplete Telegram authentication payload." },
      { status: 400 }
    );
  }

  // Enforce 24-hour freshness window on Telegram auth_date
  if (!isTelegramAuthFresh(authDate)) {
    return NextResponse.json(
      { error: "Telegram login payload has expired. Please try again." },
      { status: 401 }
    );
  }

  if (!verifyTelegramHash(body, botToken)) {
    return NextResponse.json(
      { error: "Telegram signature verification failed." },
      { status: 401 }
    );
  }

  const displayName =
    [body.first_name, body.last_name].filter(Boolean).join(" ").trim() ||
    (body.username ? `@${String(body.username)}` : `Telegram #${tgId}`);
  const email = `tg_${tgId}@telegram.meowiium.local`;

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const userMetadata = {
    full_name: displayName,
    telegram_id: tgId,
    telegram_username: body.username ? String(body.username) : null,
    avatar_url: body.photo_url ? String(body.photo_url) : null,
    auth_provider: "telegram",
  };

  // Ensure Supabase auth user exists, then mint a single-use magiclink token hash
  await adminClient.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: userMetadata,
  });

  const { data: linkData, error: linkError } =
    await adminClient.auth.admin.generateLink({
      type: "magiclink",
      email,
    });

  if (linkError || !linkData?.properties?.hashed_token || !linkData.user) {
    return NextResponse.json(
      {
        error:
          linkError?.message ||
          "Could not generate Supabase session link for Telegram user.",
      },
      { status: 500 }
    );
  }

  await adminClient.auth.admin.updateUserById(linkData.user.id, {
    user_metadata: userMetadata,
  });

  // Best-effort profile bootstrap
  try {
    await adminClient.from("user_profiles").upsert(
      {
        id: linkData.user.id,
        display_name: displayName,
        auth_provider: "telegram",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id", ignoreDuplicates: true }
    );
  } catch {
    // Non-fatal if user_profiles table has not been migrated yet
  }

  return NextResponse.json({
    token_hash: linkData.properties.hashed_token,
    user: {
      id: linkData.user.id,
      displayName,
      username: body.username ? String(body.username) : null,
    },
  });
}
