// Конфигурация Supabase
const SUPABASE_URL = 'https://khxmtufbptbfwlatcbwv.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_xYDrNogs2jF23qYDLknf9w_4io9C5is';

// Деструктурируем метод createClient, чтобы избежать конфликта имён
const { createClient } = window.supabase;

// Инициализируем и сразу вешаем на window
window.supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

console.log('✅ Supabase initialized:', window.supabaseClient);

// Вход через Telegram.
// botUsername — имя бота из BotFather (без @). Пока пусто — кнопки нет.
// url — адрес Edge Function (нужно задеплоить supabase/functions/telegram-auth).
window.TELEGRAM_AUTH = {
  botUsername: 'codifyapp_bot',
  url: SUPABASE_URL + '/functions/v1/telegram-auth'
};