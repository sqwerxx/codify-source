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

// ИИ для кнопки «Придумать что-то новое…».
// Любой OpenAI-совместимый сервис: Groq, SambaNova, Mistral, локальный Ollama.
// Пока apiKey пустой — работает встроенный генератор идей (демо без сети).
window.AI_CONFIG = {
  endpoint: 'https://api.groq.com/openai/v1/chat/completions',
  apiKey: '',
  model: 'llama-3.3-70b-versatile'
};