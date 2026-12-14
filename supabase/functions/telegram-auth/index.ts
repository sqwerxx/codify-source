// Supabase Edge Function: вход в Codify через Telegram.
//
// Деплой:
//   1. Создайте бота у @BotFather и возьмите токен.
//   2. supabase secrets set TELEGRAM_BOT_TOKEN=123456:ABC...
//   3. supabase functions deploy telegram-auth --no-verify-jwt
//   4. Впишите имя бота в window.TELEGRAM_AUTH.botUsername (supabase.js).
//
// Функция проверяет подпись Telegram и выдаёт одноразовый токен для входа.

import { createClient } from 'npm:@supabase/supabase-js@2';

const BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? '';
const MAX_AGE_SEC = 86400; // токен живёт один день

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' }
  });
}

// Подпись Telegram = HMAC-SHA256(data_check_string, SHA256(bot_token))
async function hasValidSignature(data: Record<string, unknown>) {
  const { hash, ...fields } = data as Record<string, string>;
  if (!hash) return false;

  const checkString = Object.keys(fields).sort()
    .map(key => `${key}=${fields[key]}`)
    .join('\n');

  const encoder = new TextEncoder();
  const secret = await crypto.subtle.digest('SHA-256', encoder.encode(BOT_TOKEN));
  const key = await crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(checkString));
  const hex = [...new Uint8Array(signature)].map(b => b.toString(16).padStart(2, '0')).join('');

  return hex === String(hash).toLowerCase();
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Метод не поддерживается' }, 405);
  if (!BOT_TOKEN) return json({ error: 'Не задан TELEGRAM_BOT_TOKEN' }, 500);

  let data: Record<string, unknown>;
  try {
    data = await req.json();
  } catch {
    return json({ error: 'Нет данных' }, 400);
  }

  const telegramId = Number(data.id);
  const authDate = Number(data.auth_date);
  if (!telegramId || !authDate) return json({ error: 'Неверные данные Telegram' }, 400);

  const ageSec = Math.floor(Date.now() / 1000) - authDate;
  if (ageSec > MAX_AGE_SEC) return json({ error: 'Данные входа устарели' }, 400);
  if (!(await hasValidSignature(data))) return json({ error: 'Подпись не совпала' }, 401);

  const admin = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  // Служебная почта: настоящий email от Telegram не нужен
  const email = `tg_${telegramId}@telegram.local`;
  const username = String(data.username || `tg${telegramId}`).slice(0, 20).toLowerCase();

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: { username, telegram_id: telegramId }
  });

  if (createError && !/already|exists|registered/i.test(createError.message)) {
    return json({ error: createError.message }, 400);
  }

  if (created?.user) {
    await admin.from('profiles').upsert({ id: created.user.id, username }, { onConflict: 'id' });
  }

  const { data: link, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email
  });

  if (linkError || !link?.properties?.hashed_token) {
    return json({ error: linkError?.message || 'Не удалось выдать токен' }, 400);
  }

  return json({ token_hash: link.properties.hashed_token });
});
