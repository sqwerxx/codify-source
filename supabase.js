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
// infoUrl — id бота, чтобы страница входа Telegram открывалась в том же окне.
// Нужно задеплоить supabase/functions/telegram-info.
// botId — необязательный запасной вариант: числовой id бота.
// Если вписать его сюда, функция telegram-info не нужна вовсе.
window.TELEGRAM_AUTH = {
  botUsername: 'codifyapp_bot',
  botId: '8256846480',
  url: SUPABASE_URL + '/functions/v1/telegram-auth',
  infoUrl: SUPABASE_URL + '/functions/v1/telegram-info'
};

// ИИ для кнопки «Придумать что-то новое…».
// Сюда вставляется ключ: одна строка apiKey. Всё остальное определится само.
// Пока apiKey пустой — работает встроенный генератор идей (демо без сети).
// endpoint и model можно оставить пустыми: script.js выберет их по виду ключа
// (gsk_ — Groq, sk-or- — OpenRouter, xai- — xAI, AIza — Gemini).
// Свой сервис? Впиши endpoint и model вручную.
window.AI_CONFIG = {
  endpoint: '',
  apiKey: '',
  model: ''
};

// Публичный ключ нужен, чтобы позвать Edge Function.
window.SUPABASE_PUBLIC_KEY = SUPABASE_ANON_KEY;

// Номер бота нужен странице входа Telegram. Telegram открывает oauth с bot_id.
// Если функция telegram-info не задеплоена, впиши число из BotFather сюда:
// window.TELEGRAM_AUTH.botId = '1234567890';
// Либо разово в консоли браузера: sessionStorage.setItem('codify_tg_bot_id', '1234567890')

// Прокси ИИ: ключ лежит в секретах Supabase, в браузере его нет.
// Нужно задеплоить supabase/functions/ai-idea и задать AI_API_KEY.
window.AI_PROXY_URL = SUPABASE_URL + '/functions/v1/ai-idea';