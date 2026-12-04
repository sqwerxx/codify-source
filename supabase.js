// Конфигурация Supabase
const SUPABASE_URL = 'https://khxmtufbptbfwlatcbwv.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_xYDrNogs2jF23qYDLknf9w_4io9C5is';

// Деструктурируем метод createClient, чтобы избежать конфликта имён
const { createClient } = window.supabase;

// Инициализируем и сразу вешаем на window
window.supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

console.log('✅ Supabase initialized:', window.supabaseClient);