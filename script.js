/* ============================================
   reCAPTCHA
   Скрипт Google грузится с onload=onRecaptchaLoad и может вызвать
   его раньше DOMContentLoaded, поэтому функция объявлена сразу.
   ============================================ */
let signinCaptchaWidget = null;
let signupCaptchaWidget = null;
const RECAPTCHA_SITE_KEY = '6LdQRz4uAAAAAHOtiGQZRdCt7eVPJqNywsx7y47g';

function getCaptchaToken(widget) {
  try {
    if (window.grecaptcha && widget !== null) return grecaptcha.getResponse(widget);
  } catch (e) {}
  return '';
}

function resetCaptcha(widget) {
  try { if (window.grecaptcha && widget !== null) grecaptcha.reset(widget); } catch (e) {}
}

function renderCaptchas() {
  if (!window.grecaptcha) return;
  const signinSlot = document.getElementById('signin-captcha');
  const signupSlot = document.getElementById('signup-captcha');
  if (signinSlot && signinCaptchaWidget === null) {
    try { signinCaptchaWidget = grecaptcha.render(signinSlot, { sitekey: RECAPTCHA_SITE_KEY, theme: 'light' }); } catch (e) {}
  }
  if (signupSlot && signupCaptchaWidget === null) {
    try { signupCaptchaWidget = grecaptcha.render(signupSlot, { sitekey: RECAPTCHA_SITE_KEY, theme: 'light' }); } catch (e) {}
  }
}
window.onRecaptchaLoad = renderCaptchas;

function escapeHTML(str) {
  return String(str == null ? '' : str).replace(/[&<>'"]/g, t => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[t]));
}

document.addEventListener('DOMContentLoaded', async () => {
  const splashScreen = document.getElementById('splash-screen');
  const SPLASH_DURATION = 2000;
  const STORAGE_KEY = 'codify_auth_state';
  const SIDEBAR_KEY = 'codify_sidebar_collapsed';

  function saveAuthState(state) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, timestamp: Date.now() })); } catch(e) {}
  }
  function getAuthState() {
    try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) : null; } catch(e) { return null; }
  }
  function clearAuthState() {
    try { localStorage.removeItem(STORAGE_KEY); } catch(e) {}
  }

  function hideSplash() {
    splashScreen.classList.add('hide');
    setTimeout(() => { if (splashScreen.parentNode) splashScreen.remove(); }, 900);
  }
  const splashTimeout = setTimeout(hideSplash, SPLASH_DURATION);

  function forceVideoPlay() {
    document.querySelectorAll('video').forEach(v => {
      try {
        v.muted = true; v.playsInline = true;
        v.setAttribute('playsinline', '');
        v.setAttribute('webkit-playsinline', '');
        const playPromise = v.play();
        if (playPromise !== undefined) playPromise.catch(() => {});
      } catch(e) {}
    });
  }
  forceVideoPlay();
  document.addEventListener('click', forceVideoPlay);
  document.addEventListener('touchstart', forceVideoPlay);

  const videoObserver = new MutationObserver((mutations) => {
    mutations.forEach(m => {
      m.addedNodes.forEach(node => {
        if (node.tagName === 'VIDEO') {
          try { node.muted = true; node.play().catch(() => {}); } catch(e) {}
        }
        if (node.nodeType === 1 && node.querySelectorAll) {
          node.querySelectorAll('video').forEach(v => {
            try { v.muted = true; v.play().catch(() => {}); } catch(e) {}
          });
        }
      });
    });
  });
  videoObserver.observe(document.body, { childList: true, subtree: true });

  if (!window.supabaseClient) {
    clearTimeout(splashTimeout);
    hideSplash();
    return;
  }
  const supabase = window.supabaseClient;

  function showLoader(container) {
    if (!container || container.querySelector('.loader-video')) return;
    if (getComputedStyle(container).position === 'static') container.style.position = 'relative';
    const video = document.createElement('video');
    video.className = 'loader-video';
    video.src = 'loading_anim.mp4';
    video.autoplay = true; video.muted = true; video.loop = true; video.playsInline = true;
    video.setAttribute('playsinline', '');
    container.appendChild(video);
    try { video.play().catch(() => {}); } catch(e) {}
  }
  function hideLoader(container) {
    if (!container) return;
    const loader = container.querySelector('.loader-video');
    if (loader) {
      loader.style.opacity = '0';
      setTimeout(() => loader.remove(), 200);
    }
  }

  function animateClick(el) {
    el.classList.remove('click-pop');
    void el.offsetWidth;
    el.classList.add('click-pop');
    setTimeout(() => el.classList.remove('click-pop'), 300);
  }

  const FILE_ICONS = {
    image: '<i class="bi bi-file-earmark-image"></i>',
    video: '<i class="bi bi-file-earmark-play"></i>',
    audio: '<i class="bi bi-file-earmark-music"></i>',
    pdf: '<i class="bi bi-file-earmark-pdf"></i>',
    zip: '<i class="bi bi-file-earmark-zip"></i>',
    code: '<i class="bi bi-file-earmark-code"></i>',
    doc: '<i class="bi bi-file-earmark-text"></i>',
    default: '<i class="bi bi-file-earmark"></i>'
  };

  function getFileIcon(mimeType, fileName) {
    if (!mimeType && !fileName) return FILE_ICONS.default;
    const name = (fileName || '').toLowerCase();
    const mime = (mimeType || '').toLowerCase();
    if (mime.startsWith('image/')) return FILE_ICONS.image;
    if (mime.startsWith('video/')) return FILE_ICONS.video;
    if (mime.startsWith('audio/')) return FILE_ICONS.audio;
    if (mime.includes('pdf') || name.endsWith('.pdf')) return FILE_ICONS.pdf;
    if (mime.includes('zip') || /\.(zip|rar|7z|tar|gz)$/i.test(name)) return FILE_ICONS.zip;
    if (mime.includes('text/') || /\.(js|ts|jsx|tsx|py|html|css|json|java|cpp|c|rb|php|go|rs|swift)$/i.test(name)) return FILE_ICONS.code;
    if (mime.includes('document') || /\.(doc|docx|xls|xlsx|ppt|pptx|txt|rtf)$/i.test(name)) return FILE_ICONS.doc;
    return FILE_ICONS.default;
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function translateAuthError(error) {
    const msg = error.message || '';
    if (msg.includes('Invalid login credentials')) return 'Неверный email или пароль';
    if (msg.includes('Email not confirmed')) return 'Email не подтверждён';
    if (msg.includes('User already registered')) return 'Email уже зарегистрирован';
    if (msg.includes('Password should be')) return 'Пароль минимум 6 символов';
    if (msg.includes('duplicate key')) return 'Имя пользователя занято';
    if (msg.includes('rate limit')) return 'Слишком много попыток';
    return msg;
  }

  // reCAPTCHA: пустые контейнеры рендерит renderCaptchas() после загрузки Google
  document.querySelectorAll('.auth-tab').forEach(tab => tab.addEventListener('click', renderCaptchas));
  renderCaptchas();

  // ============================================
  // SIDEBAR TOGGLE + INDICATOR
  // ============================================
  const app = document.getElementById('app');
  const sidebar = document.getElementById('sidebar');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebarIndicator = document.getElementById('sidebar-indicator');

  if (localStorage.getItem(SIDEBAR_KEY) === 'true') {
    app.classList.add('sidebar-collapsed');
  }

  sidebarToggle.addEventListener('click', () => {
    app.classList.toggle('sidebar-collapsed');
    localStorage.setItem(SIDEBAR_KEY, app.classList.contains('sidebar-collapsed'));
    setTimeout(updateSidebarIndicator, 450);
  });

  function updateSidebarIndicator() {
    const activeLink = document.querySelector('.nav-item.active');
    if (!activeLink || !sidebarIndicator || !sidebar) return;
    const isMobile = window.innerWidth <= 768;
    const isCollapsed = app.classList.contains('sidebar-collapsed');

    if (isMobile) {
      const sidebarRect = sidebar.getBoundingClientRect();
      const linkRect = activeLink.getBoundingClientRect();
      const left = linkRect.left + linkRect.width / 2 - sidebarRect.left;
      sidebarIndicator.style.left = left + 'px';
      sidebarIndicator.style.top = '';
      sidebarIndicator.style.transform = 'translateX(-50%)';
      sidebarIndicator.style.width = '';
      sidebarIndicator.style.height = '';
    } else {
      const sidebarRect = sidebar.getBoundingClientRect();
      const linkRect = activeLink.getBoundingClientRect();
      const top = linkRect.top - sidebarRect.top;
      sidebarIndicator.style.top = top + 'px';
      sidebarIndicator.style.left = '';
      sidebarIndicator.style.transform = '';
      sidebarIndicator.style.width = '';
      sidebarIndicator.style.height = '';
    }
    sidebarIndicator.classList.add('visible');
  }
  window.addEventListener('resize', updateSidebarIndicator);
  setTimeout(updateSidebarIndicator, 100);
  setTimeout(updateSidebarIndicator, 600);

  // ============================================
  // DOM
  // ============================================
  const feed = document.getElementById('feed');
  const searchBar = document.getElementById('search-bar');
  const searchInput = document.getElementById('search-input');
  const storiesBar = document.getElementById('stories-bar');
  const postsContainer = document.getElementById('posts-container');
  const profileView = document.getElementById('profile-view');
  const profileGrid = document.getElementById('profile-grid');
  const otherProfileView = document.getElementById('other-profile-view');
  const otherProfileGrid = document.getElementById('other-profile-grid');
  const bannersCarousel = document.getElementById('banners-carousel');
  const toast = document.getElementById('toast');

  let currentUser = null;
  let toastTimer;
  let userSavedPosts = new Set();

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
  }

  function createEmptyState(title, text, icon = 'bi-inbox') {
    const el = document.createElement('div');
    el.className = 'empty-state';
    el.innerHTML = `<i class="bi ${icon}"></i><strong>${escapeHTML(title)}</strong><span>${escapeHTML(text)}</span>`;
    return el;
  }

  function triggerTabAnimation(elements) {
    elements.forEach((el, idx) => {
      if (el.hidden) return;
      el.classList.remove('stagger', 'tab-switch-anim');
      el.style.opacity = '0';
      void el.offsetWidth;
      el.style.animationDelay = `${idx * 55}ms`;
      el.classList.add('tab-switch-anim');
    });
  }

  function getAvatarUrl(name, url) {
    if (url) return url;
    return `https://ui-avatars.com/api/?background=171717&color=ffffff&name=${encodeURIComponent(name || 'U')}`;
  }

  // ============================================
  // AUTH
  // ============================================
  async function initAuth() {
    const { data: { session } } = await supabase.auth.getSession();
    if (session && session.user) {
      currentUser = session.user;
      await loadUserData();
      document.getElementById('auth-modal')?.classList.remove('open');
      return;
    }
    const authState = getAuthState();
    if (authState && authState.pendingVerification) {
      showAuthModal('signup');
      showToast('Проверь почту для подтверждения');
      return;
    }
    await loadUserData();
  }

  async function loadUserData() {
    if (currentUser) {
      const { data: profile } = await supabase
        .from('profiles').select('username, bio, avatar_url')
        .eq('id', currentUser.id).single();
      if (profile) {
        currentUser.username = profile.username;
        currentUser.bio = profile.bio || '';
        currentUser.avatar_url = profile.avatar_url || '';
      }
      updateProfileUI();
      await loadSavedStatuses();
    }
    await loadPosts();
    await loadStories();
    setupRealtimeSubscriptions();
  }

  async function loadSavedStatuses() {
    if (!currentUser) return;
    const { data: saves } = await supabase.from('saves').select('post_id').eq('user_id', currentUser.id);
    if (saves) userSavedPosts = new Set(saves.map(s => s.post_id));
  }

  function updateProfileUI() {
    const un = document.getElementById('profile-username');
    const bio = document.getElementById('profile-bio');
    const av = document.getElementById('profile-avatar');
    if (un && currentUser?.username) un.textContent = currentUser.username;
    if (bio) bio.textContent = currentUser?.bio || 'Нет описания';
    if (av) av.src = getAvatarUrl(currentUser?.username, currentUser?.avatar_url);
  }

  function showAuthModal(tab = 'signin') {
    const modal = document.getElementById('auth-modal');
    if (!modal) return;
    modal.classList.add('open');
    const targetTab = document.querySelector(`.auth-tab[data-tab="${tab}"]`);
    if (targetTab) {
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
      targetTab.classList.add('active');
      document.getElementById('signin-form').classList.toggle('hidden', tab !== 'signin');
      document.getElementById('signup-form').classList.toggle('hidden', tab !== 'signup');
      document.getElementById('verify-form').classList.add('hidden');
      setTelegramVisible(true);
    }
  }
  function hideAuthModal() { document.getElementById('auth-modal')?.classList.remove('open'); }

  // ============================================
  // ВХОД ЧЕРЕЗ TELEGRAM
  // ============================================
  const telegramConfig = window.TELEGRAM_AUTH || {};
  const telegramBlock = document.getElementById('telegram-auth-block');
  const telegramEnabled = !!telegramConfig.botUsername;
  const TG_PENDING_KEY = 'codify_tg_auth';
  const TG_POPUP_NAME = 'codify_telegram_login';
  const telegramHandled = new Set();
  const TG_CLAIM_KEY = 'codify_tg_claim';
  const TG_LOG_KEY = 'codify_tg_log';

  function setTelegramVisible(visible) {
    if (telegramBlock) telegramBlock.hidden = !(visible && telegramEnabled);
  }

  // Пишет шаги входа в консоль и в память браузера: по этим строкам видно,
  // где именно рвётся вход.
  function tgLog(...args) {
    const text = args.map((a) => (typeof a === 'string' ? a : JSON.stringify(a))).join(' ');
    try { console.info('Вход через Telegram:', text); } catch (error) {}
    try {
      const log = JSON.parse(localStorage.getItem(TG_LOG_KEY) || '[]');
      log.push(text);
      localStorage.setItem(TG_LOG_KEY, JSON.stringify(log.slice(-40)));
    } catch (error) {}
  }

  function dumpTelegramLog() {
    let log = [];
    try { log = JSON.parse(localStorage.getItem(TG_LOG_KEY) || '[]'); } catch (error) { return; }
    if (!log.length) return;
    console.warn('Вход через Telegram — что было по шагам:');
    log.slice(-20).forEach((line) => console.warn('  ' + line));
  }

  // Сообщение прямо в окне входа: консоль в маленьком окне никто не видит.
  function showTelegramMessage(text, isError) {
    let el = document.getElementById('tg-popup-message');
    if (!el) {
      el = document.createElement('div');
      el.id = 'tg-popup-message';
      el.style.cssText = 'position:fixed;z-index:99999;left:0;right:0;top:0;padding:12px 16px;' +
        'font:14px/1.45 sans-serif;color:#fff;text-align:center';
      document.body.appendChild(el);
    }
    el.style.background = isError ? '#b3261e' : '#1f6f43';
    el.textContent = text;
  }

  // Сессия могла появиться из окна входа: тогда повторно проверять нечего.
  async function adoptExistingSession() {
    const { data } = await supabase.auth.getSession();
    const session = data && data.session;
    if (!session || !session.user) return false;
    tgLog('сессия уже есть, повторно не вхожу');
    hideAuthModal();
    showToast('Добро пожаловать!');
    return true;
  }

  // Меняет данные Telegram на сессию Supabase.
  async function completeTelegramLogin(tgUser, options = {}) {
    const fromPopup = !!options.fromPopup;
    if (!tgUser || !tgUser.id) {
      tgLog('в данных Telegram нет id, поля:', Object.keys(tgUser || {}).join(',') || 'нет полей');
      return false;
    }
    const loginKey = String(tgUser.id) + ':' + String(tgUser.auth_date || '');
    if (telegramHandled.has(loginKey)) {
      tgLog('этот вход уже обрабатывался');
      return false;
    }
    telegramHandled.add(loginKey);
    try { localStorage.setItem(TG_CLAIM_KEY, loginKey); } catch (error) {}

    const errorEl = document.getElementById('signin-error');
    if (errorEl) errorEl.textContent = '';
    try {
      tgLog('вхожу, id Telegram', String(tgUser.id), 'поля:', Object.keys(tgUser).join(','));
      const res = await fetch(telegramConfig.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tgUser)
      });
      const data = await res.json().catch(() => ({}));
      tgLog('telegram-auth ответила', String(res.status));
      if (!res.ok || !data.token_hash) {
        const reason = data.error || data.message || `ошибка ${res.status}`;
        throw new Error(`Не удалось войти через Telegram: ${reason}`);
      }
      // generateLink делает токен типа magiclink, но часть версий Supabase
      // принимает его и как email. Пробуем оба и пишем ошибки.
      let { error } = await supabase.auth.verifyOtp({ token_hash: data.token_hash, type: 'magiclink' });
      if (error) {
        tgLog('verifyOtp magiclink —', error.message);
        const retry = await supabase.auth.verifyOtp({ token_hash: data.token_hash, type: 'email' });
        error = retry.error;
        if (error) tgLog('verifyOtp email —', error.message);
      }
      if (error) throw error;
      tgLog('сессия получена — вошёл');
      hideAuthModal();
      showToast('Добро пожаловать!');
      return true;
    } catch (error) {
      tgLog('ошибка:', error.message);
      if (errorEl) errorEl.textContent = error.message;
      if (fromPopup) showTelegramMessage(error.message, true);
      return false;
    } finally {
      if (telegramButton) telegramButton.disabled = false;
    }
  }

  // Telegram Login Widget вызывает эту функцию после подтверждения.
  window.onTelegramAuth = completeTelegramLogin;

  // Отдаёт данные входа основной вкладке: сообщением и запасной копией
  // в localStorage — так вход дойдёт, даже если браузер потерял связь окон.
  function relayTelegramResult(tgResult) {
    try {
      localStorage.setItem(TG_PENDING_KEY, JSON.stringify({ user: tgResult, at: Date.now() }));
    } catch (error) {
      tgLog('не сохранил копию данных:', error.message);
    }
    if (window.opener && window.opener !== window) {
      try {
        window.opener.postMessage({ type: 'codify-tg-auth', user: tgResult }, window.location.origin);
      } catch (error) {
        tgLog('не передал данные в основную вкладку:', error.message);
      }
    }
  }

  function handoffTelegramResult(tgResult) {
    tgLog('получил данные входа, отдаю на Codify');
    relayTelegramResult(tgResult);
    const isOurPopup = window.name === TG_POPUP_NAME;
    if (window.opener && window.opener !== window) {
      try {
        window.opener.postMessage({ type: 'codify-tg-auth', user: tgResult }, window.location.origin);
      } catch (error) {
        console.warn('Не удалось передать данные входа:', error);
      }
      if (isOurPopup) window.close();
      return true;
    }
    if (isOurPopup) {
      window.close();
      return true;
    }
    return false;
  }

  // Основная вкладка забирает данные, которые оставило окно Telegram.
  async function takeStoredTelegramResult() {
    if (window.name === TG_POPUP_NAME) return;
    let raw = null;
    try { raw = localStorage.getItem(TG_PENDING_KEY); } catch (error) { return; }
    if (!raw) return;
    try { localStorage.removeItem(TG_PENDING_KEY); } catch (error) {}
    let payload = null;
    try { payload = JSON.parse(raw); } catch (error) { return; }
    if (!payload || !payload.user || !payload.user.id) return;
    if (Date.now() - Number(payload.at || 0) > 10 * 60 * 1000) return;
    tgLog('нашёл данные входа в памяти браузера, id', String(payload.user.id));
    if (await adoptExistingSession()) return;
    showAuthModal('signin');
    completeTelegramLogin(payload.user);
  }

  window.addEventListener('storage', (event) => {
    if (event.key === TG_PENDING_KEY) takeStoredTelegramResult();
  });
  window.addEventListener('focus', takeStoredTelegramResult);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) takeStoredTelegramResult();
  });

  const telegramButton = document.getElementById('telegram-redirect-btn');

  async function getTelegramBotId() {
    // ручной id из supabase.js идёт первым: работает и без Edge Function
    if (telegramConfig.botId) return String(telegramConfig.botId);
    const cached = sessionStorage.getItem('codify_tg_bot_id');
    if (cached) return cached;
    if (!telegramConfig.infoUrl) return '';
    // сначала простой GET без заголовков: так нет preflight и функция ответит при любом статусе
    let res = await fetch(telegramConfig.infoUrl).catch(() => null);
    if (!res || res.status === 401 || res.status === 403) {
      // функция с проверкой JWT: повторяем с публичным ключом
      const publicKey = window.SUPABASE_PUBLIC_KEY || '';
      if (publicKey) {
        res = await fetch(telegramConfig.infoUrl, {
          headers: { apikey: publicKey, Authorization: 'Bearer ' + publicKey }
        }).catch(() => null);
      }
    }
    if (!res) throw new Error('нет связи с Supabase');
    const data = await res.json().catch(() => ({}));
    if (res.status === 404) throw new Error('функция telegram-info не задеплоена в Supabase. Задеплой её — и вход заработает');
    if (!res.ok) throw new Error(data.error || ('telegram-info ответила ' + res.status));
    if (!data.bot_id) throw new Error(data.error || 'telegram-info не отдала bot_id');
    sessionStorage.setItem('codify_tg_bot_id', String(data.bot_id));
    return String(data.bot_id);
  }

  function startTelegramLogin() {
    const errorEl = document.getElementById('signin-error');
    if (errorEl) errorEl.textContent = '';
    // Telegram пускает только на адрес из /setdomain. В приложении страница
    // может жить на local-адресе — тогда вход молча не сработает.
    if (!/^https?:$/.test(window.location.protocol)) {
      if (errorEl) errorEl.textContent = 'Вход через Telegram работает только на сайте Codify. Открой сайт в браузере и попробуй там. Или войди по email и паролю.';
      return;
    }
    if (telegramButton) telegramButton.disabled = true;
    getTelegramBotId()
      .then((botId) => {
        if (!botId) throw new Error('нет bot_id');
        const url = new URL('https://oauth.telegram.org/auth');
        url.searchParams.set('bot_id', botId);
        url.searchParams.set('origin', window.location.origin);
        url.searchParams.set('return_to', window.location.origin + window.location.pathname);
        url.searchParams.set('request_access', 'write');
        url.searchParams.set('embed', '0');
        // Telegram открываем в отдельном окне с тем же именем, что в TG_POPUP_NAME:
        // по этому имени страница понимает, что вернулась именно в это окно.
        tgLog('открываю окно, bot_id = ' + botId);
        const popup = window.open(
          url.toString(),
          TG_POPUP_NAME,
          'popup=yes,width=520,height=700'
        );
        if (popup) {
          popup.focus();
          // Пока окно открыто, следим за его адресом. Telegram дописывает данные
          // входа в конец адреса (#tgAuthResult=...) и может вернуть окно на
          // любую страницу нашего сайта. Заодно проверяем копию в localStorage.
          let lastSeen = '';
          const watcher = setInterval(async () => {
            await takeStoredTelegramResult();
            if (popup.closed) {
              clearInterval(watcher);
              if (telegramButton) telegramButton.disabled = false;
              tgLog('окно входа закрылось');
              setTimeout(async () => {
                const { data } = await supabase.auth.getSession();
                const session = data && data.session;
                if (session && session.user) {
                  if (!currentUser) {
                    tgLog('сессия есть — обновляю страницу');
                    window.location.reload();
                  } else {
                    tgLog('сессия уже применена');
                  }
                } else {
                  tgLog('сессии нет — вход не состоялся');
                  const errorEl = document.getElementById('signin-error');
                  if (errorEl) {
                    errorEl.textContent = 'Окно Telegram закрылось, но данных входа не прислало. Попробуй ещё раз или войди по email и паролю.';
                  }
                  dumpTelegramLog();
                }
              }, 1000);
              return;
            }
            let href = '';
            try {
              href = popup.location.href;
            } catch (error) {
              // окно ещё на стороне Telegram: адрес читать нельзя, так и надо
              return;
            }
            if (!href || href === lastSeen || href.indexOf('about:') === 0) return;
            lastSeen = href;
            tgLog('окно вернулось на ' + href.split('#')[0]);
            const tgResult = parseTelegramResult(href);
            if (!tgResult) return;
            const claimKey = String(tgResult.id) + ':' + String(tgResult.auth_date || '');
            let claim = null;
            try { claim = localStorage.getItem(TG_CLAIM_KEY); } catch (error) {}
            if (claim === claimKey) {
              // вход уже делает само окно
              clearInterval(watcher);
              tgLog('данные входа уже обрабатывает окно');
              return;
            }
            clearInterval(watcher);
            try { popup.close(); } catch (error) {}
            if (telegramButton) telegramButton.disabled = false;
            showAuthModal('signin');
            completeTelegramLogin(tgResult);
          }, 700);
          setTimeout(() => clearInterval(watcher), 300000);
          // если окно закрыли вручную — вернём кнопку, когда Codify снова в фокусе
          window.addEventListener('focus', () => {
            setTimeout(() => { if (telegramButton) telegramButton.disabled = false; }, 1200);
          }, { once: true });
          return;
        }
        // окно заблокировано браузером — входим в текущей вкладке
        window.location.replace(url.toString());
      })
      .catch((error) => {
        if (telegramButton) telegramButton.disabled = false;
        if (errorEl) errorEl.textContent = 'Вход через Telegram не сработал: ' + (error.message || 'нет связи с сервером') + ' Можно войти по email и паролю.';
      });
  }

  telegramButton?.addEventListener('click', startTelegramLogin);

  // Данные Telegram приходят в разной обёртке: строкой, полем result,
  // готовым объектом. Достаём их из любого вида.
  function telegramUserFromMessage(data) {
    if (!data) return null;
    if (typeof data === 'string') {
      const fromLink = parseTelegramResult('?tgAuthResult=' + data);
      if (fromLink) return fromLink;
      try {
        const parsed = JSON.parse(data);
        return parsed && parsed.id ? parsed : null;
      } catch (error) {
        return null;
      }
    }
    if (typeof data === 'object') {
      const keys = ['tgAuthResult', 'result', 'payload', 'data', 'user'];
      for (const key of keys) {
        const value = data[key];
        if (!value) continue;
        if (typeof value === 'object' && value.id) return value;
        if (typeof value === 'string') {
          const one = telegramUserFromMessage(value);
          if (one) return one;
        }
      }
      if (data.id) return data;
    }
    return null;
  }

  // Окно Telegram шлёт данные сюда и закрывается. Origin у сообщения чужой
  // (oauth.telegram.org), но подпись всё равно проверяется на сервере.
  window.addEventListener('message', (event) => {
    if (event.source === window) return;
    let preview = '';
    try {
      preview = typeof event.data === 'string'
        ? event.data.slice(0, 120)
        : JSON.stringify(event.data).slice(0, 200);
    } catch (error) {
      preview = 'не смог показать';
    }
    tgLog('сообщение из окна, origin = ' + event.origin + ', данные: ' + preview);
    const tgUser = telegramUserFromMessage(event.data);
    if (!tgUser) return;
    tgLog('из сообщения достал данные входа, id', String(tgUser.id));
    try { localStorage.removeItem(TG_PENDING_KEY); } catch (error) {}
    if (telegramButton) telegramButton.disabled = false;
    adoptExistingSession().then((ok) => {
      if (ok) return;
      showAuthModal('signin');
      completeTelegramLogin(tgUser);
    });
  });

  // Telegram возвращает данные в адресе страницы: #tgAuthResult=<base64>.
  // Значение бывает base64url без выравнивания — чиним его вручную.
  function decodeTelegramPayload(value) {
    let text = String(value || '').trim();
    try { text = decodeURIComponent(text); } catch (error) {}
    text = text.replace(/-/g, '+').replace(/_/g, '/').replace(/\s/g, '');
    while (text.length % 4) text += '=';
    const binary = atob(text);
    const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  // Достаёт данные входа из адреса вида .../#tgAuthResult=...
  function parseTelegramResult(address) {
    const match = String(address || '').match(/tgAuthResult=([^&#]+)/);
    if (!match) return null;
    let parsed = null;
    try {
      parsed = decodeTelegramPayload(match[1]);
    } catch (error) {
      console.warn('Вход через Telegram: не смог разобрать tgAuthResult', error.message);
      return null;
    }
    return parsed && parsed.id ? parsed : null;
  }

  function readTelegramHash() {
    return parseTelegramResult(window.location.hash);
  }

  if (telegramEnabled) {
    const tgResult = readTelegramHash();
    if (tgResult) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
      tgLog('в адресе есть данные входа, id', String(tgResult.id),
        'окно входа:', window.name === TG_POPUP_NAME ? 'да' : 'нет');
      if (window.name === TG_POPUP_NAME) {
        // Окно входа входит само: сессия ложится в память браузера, и её
        // подхватывает основная вкладка. Так ничего не теряется по дороге.
        relayTelegramResult(tgResult);
        showTelegramMessage('Входим в Codify…', false);
        completeTelegramLogin(tgResult, { fromPopup: true }).then((ok) => {
          if (!ok) return;
          showTelegramMessage('Готово. Окно закроется.', false);
          setTimeout(() => { try { window.close(); } catch (error) {} }, 800);
        });
      } else if (!handoffTelegramResult(tgResult)) {
        try { localStorage.removeItem(TG_PENDING_KEY); } catch (error) {}
        showAuthModal('signin');
        completeTelegramLogin(tgResult);
      }
    } else {
      takeStoredTelegramResult();
    }
  }
  supabase.auth.onAuthStateChange(async (event, session) => {
    if (event === 'SIGNED_IN' && session) {
      currentUser = session.user;
      clearAuthState();
      if (!currentUser.username) {
        const { data: profile } = await supabase
          .from('profiles').select('username, bio, avatar_url')
          .eq('id', currentUser.id).single();
        if (profile) {
          currentUser.username = profile.username;
          currentUser.bio = profile.bio || '';
          currentUser.avatar_url = profile.avatar_url || '';
        }
      }
      hideAuthModal();
      await loadUserData();
    } else if (event === 'SIGNED_OUT') {
      currentUser = null;
      userSavedPosts.clear();
      clearAuthState();
    }
  });

  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const target = tab.dataset.tab;
      document.getElementById('signin-form').classList.toggle('hidden', target !== 'signin');
      document.getElementById('signup-form').classList.toggle('hidden', target !== 'signup');
      document.getElementById('verify-form').classList.add('hidden');
      setTelegramVisible(true);
    });
  });

  document.getElementById('signin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('signin-email').value.trim();
    const password = document.getElementById('signin-password').value;
    const errorEl = document.getElementById('signin-error');
    const submitBtn = e.target.querySelector('.auth-submit');

    const captchaToken = getCaptchaToken(signinCaptchaWidget);
    // Капча не должна блокировать вход, если виджет не загрузился
    if (signinCaptchaWidget !== null && !captchaToken) {
      errorEl.textContent = 'Подтвердите, что вы не робот';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Вход...';
    errorEl.textContent = '';

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email, password,
        ...(captchaToken ? { options: { captchaToken } } : {})
      });
      if (error) throw error;
      currentUser = data.user;
      const { data: profile } = await supabase
        .from('profiles').select('username, bio, avatar_url')
        .eq('id', currentUser.id).single();
      if (profile) {
        currentUser.username = profile.username;
        currentUser.bio = profile.bio || '';
        currentUser.avatar_url = profile.avatar_url || '';
      }
      hideAuthModal();
      resetCaptcha(signinCaptchaWidget);
      showToast('Добро пожаловать!');
      await loadUserData();
    } catch (error) {
      errorEl.textContent = translateAuthError(error);
      resetCaptcha(signinCaptchaWidget);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Войти';
    }
  });

  document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('signup-username').value.trim().toLowerCase();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const errorEl = document.getElementById('signup-error');
    const submitBtn = e.target.querySelector('.auth-submit');

    if (!agreementsAccepted()) {
      errorEl.textContent = 'Поставь обе галочки: Соглашение и Политика конфиденциальности';
      return;
    }

    const captchaToken = getCaptchaToken(signupCaptchaWidget);
    if (signupCaptchaWidget !== null && !captchaToken) {
      errorEl.textContent = 'Подтвердите, что вы не робот';
      return;
    }
    if (username.length < 3) { errorEl.textContent = 'Имя пользователя минимум 3 символа'; return; }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Регистрация...';
    errorEl.textContent = '';

    try {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: {
          data: { username },
          emailRedirectTo: window.location.origin + window.location.pathname,
          ...(captchaToken ? { captchaToken } : {})
        }
      });
      if (error) throw error;
      document.getElementById('signup-form').classList.add('hidden');
      document.getElementById('verify-form').classList.remove('hidden');
      document.getElementById('verify-email').textContent = email;
      setTelegramVisible(false);
      window._pendingVerify = { email, password, username };
      saveAuthState({ pendingVerification: true, email, username });
      resetCaptcha(signupCaptchaWidget);
      showToast('Код отправлен на почту');
    } catch (error) {
      errorEl.textContent = translateAuthError(error);
      resetCaptcha(signupCaptchaWidget);
    } finally {
      submitBtn.textContent = 'Зарегистрироваться';
      syncSignupGate();
    }
  });

  // ============================================
  // ЮРИДИЧЕСКИЕ ДОКУМЕНТЫ И СОГЛАСИЯ
  // ============================================
  const termsBox = document.getElementById('agree-terms');
  const privacyBox = document.getElementById('agree-privacy');
  const signupSubmitBtn = document.querySelector('#signup-form .auth-submit');

  // Без двух галочек кнопка «Зарегистрироваться» недоступна.
  function agreementsAccepted() {
    return !!(termsBox && termsBox.checked && privacyBox && privacyBox.checked);
  }

  function syncSignupGate() {
    if (!signupSubmitBtn) return;
    const ok = agreementsAccepted();
    signupSubmitBtn.disabled = !ok;
    signupSubmitBtn.title = ok ? '' : 'Поставь обе галочки';
  }

  [termsBox, privacyBox].forEach((box) => {
    if (box) box.addEventListener('change', syncSignupGate);
  });
  syncSignupGate();

  const legalModal = document.getElementById('legal-modal');

  function openLegal(doc) {
    if (!legalModal) return;
    const target = doc === 'privacy' ? 'privacy' : 'terms';
    legalModal.querySelectorAll('.legal-tab').forEach((tab) => {
      tab.classList.toggle('active', tab.dataset.doc === target);
    });
    document.getElementById('legal-doc-terms')?.classList.toggle('hidden', target !== 'terms');
    document.getElementById('legal-doc-privacy')?.classList.toggle('hidden', target !== 'privacy');
    const scroll = legalModal.querySelector('.legal-scroll');
    if (scroll) scroll.scrollTop = 0;
    legalModal.classList.add('open');
  }

  function closeLegal() {
    legalModal?.classList.remove('open');
  }

  document.querySelectorAll('.legal-link').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      openLegal(link.dataset.doc);
    });
  });
  legalModal?.querySelectorAll('.legal-tab').forEach((tab) => {
    tab.addEventListener('click', () => openLegal(tab.dataset.doc));
  });
  document.getElementById('legal-close')?.addEventListener('click', closeLegal);
  document.getElementById('legal-accept')?.addEventListener('click', closeLegal);
  legalModal?.addEventListener('click', (event) => {
    if (event.target === legalModal) closeLegal();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && legalModal?.classList.contains('open')) closeLegal();
  });

  document.getElementById('verify-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = document.getElementById('verify-code').value.trim();
    const errorEl = document.getElementById('verify-error');
    const submitBtn = e.target.querySelector('.auth-submit');
    const pending = window._pendingVerify;
    if (!pending) { errorEl.textContent = 'Сессия истекла'; return; }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Проверка...';

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: pending.email, token: code, type: 'email'
      });
      if (error) throw error;
      currentUser = data.user;
      await supabase.from('profiles').upsert({ id: currentUser.id, username: pending.username });
      currentUser.username = pending.username;
      delete window._pendingVerify;
      clearAuthState();
      hideAuthModal();
      showToast('Email подтверждён!');
      await loadUserData();
    } catch (error) {
      errorEl.textContent = error.message;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Подтвердить';
    }
  });

  document.getElementById('resend-btn').addEventListener('click', async () => {
    const pending = window._pendingVerify;
    if (!pending) return;
    const btn = document.getElementById('resend-btn');
    btn.disabled = true;
    btn.textContent = 'Отправляем...';
    try {
      await supabase.auth.resend({ type: 'signup', email: pending.email });
      showToast('Код отправлен повторно');
    } catch (error) {
      showToast('Ошибка: ' + error.message);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Отправить код повторно';
    }
  });

  document.getElementById('logout-btn').addEventListener('click', async () => {
    await supabase.auth.signOut();
    currentUser = null;
    userSavedPosts.clear();
    clearAuthState();
    showToast('Вы вышли из аккаунта');
    postsContainer.innerHTML = '';
    storiesBar.innerHTML = '';
    await loadUserData();
  });

  // ============================================
  // POSTS
  // ============================================
  async function loadPosts() {
    showLoader(postsContainer);
    const { data: posts, error } = await supabase
      .from('posts')
      .select(`*, profiles (username, avatar_url), likes (user_id), comments (*, profiles (username, avatar_url)), post_files (*)`)
      .order('created_at', { ascending: false });
    hideLoader(postsContainer);
    if (error) { console.error('Ошибка загрузки постов:', error); return; }
    postsContainer.innerHTML = '';
    if (!posts || posts.length === 0) {
      postsContainer.appendChild(createEmptyState('Пока нет публикаций', 'Создайте первый пост — он появится здесь'));
      return;
    }
    posts.forEach(post => renderPost(post));
  }

  // Фото и видео в одной ленте, как в Instagram
  function renderMedia(files) {
    if (files.length === 0) return '';

    const slides = files.map(f => {
      const url = escapeHTML(f.file_url);
      if ((f.mime_type || '').startsWith('video/')) {
        return `<div class="media-slide is-video"><video class="media-item" src="${url}" controls playsinline preload="metadata"></video></div>`;
      }
      return `<div class="media-slide"><img class="media-blur" src="${url}" alt="" aria-hidden="true"><img class="media-item" src="${url}" alt="" loading="lazy"></div>`;
    }).join('');

    const multi = files.length > 1;
    const controls = multi ? `
        <button class="media-nav prev" type="button" aria-label="Предыдущий кадр"><i class="bi bi-chevron-left"></i></button>
        <button class="media-nav next" type="button" aria-label="Следующий кадр"><i class="bi bi-chevron-right"></i></button>
        <div class="media-counter"><span>1</span>/${files.length}</div>
        <div class="media-indicators">${files.map((_, i) => `<button class="media-dot${i === 0 ? ' active' : ''}" type="button" aria-label="Кадр ${i + 1}"></button>`).join('')}</div>` : '';

    return `
      <div class="media-wrap">
        <div class="media-carousel${multi ? ' is-multi' : ''}" data-total="${files.length}" data-current="0">
          <div class="media-viewport"><div class="media-track">${slides}</div></div>${controls}
        </div>
        <svg class="big-heart" width="76" height="76" fill="currentColor" viewBox="0 0 16 16"><path fill-rule="evenodd" d="M8 1.314C12.438-3.248 23.534 4.735 8 15-7.534 4.736 3.562-3.248 8 1.314"/></svg>
      </div>`;
  }

  function renderPost(post) {
    const likesCount = post.likes ? post.likes.length : 0;
    const isLiked = post.likes && post.likes.some(like => like.user_id === currentUser?.id);
    const isSaved = userSavedPosts.has(post.id);
    const authorName = post.profiles?.username || post.user_id.substring(0, 8);
    const authorAvatar = getAvatarUrl(authorName, post.profiles?.avatar_url);
    const files = (post.post_files || []).sort((a, b) => a.sort_order - b.sort_order);
    // делим один раз по типу: фото и видео — в карусель, музыка — в плеер, остальное — карточками
    const mediaFiles = [], audioFiles = [], otherFiles = [];
    let projectFile = null;
    files.forEach(f => {
      const mime = f.mime_type || '';
      if (mime === 'application/x-codify-project') projectFile = f;
      else if (f.file_type === 'image' || mime.startsWith('image/') || mime.startsWith('video/')) mediaFiles.push(f);
      else if (mime.startsWith('audio/')) audioFiles.push(f);
      else otherFiles.push(f);
    });

    const article = document.createElement('article');
    article.className = 'post tab-switch-anim';
    article.dataset.postId = post.id;
    article.dataset.author = authorName;
    article.dataset.authorId = post.user_id;

    const mediaHTML = renderMedia(mediaFiles);

    let audiosHTML = '';
    if (audioFiles.length > 0) {
      audiosHTML = audioFiles.map(f => `
        <div class="audio-player" data-audio-url="${escapeHTML(f.file_url)}">
          <canvas class="waves-canvas"></canvas>
          <div class="audio-controls">
            <button class="audio-play-btn" type="button"><i class="bi bi-play-fill"></i></button>
            <div class="audio-info">
              <div class="audio-title">${escapeHTML(f.file_name)}</div>
              <div class="audio-time">0:00 / 0:00</div>
            </div>
            <div class="audio-progress"><div class="audio-progress-bar"></div></div>
          </div>
        </div>
      `).join('');
    }

    let filesHTML = '';
    if (otherFiles.length > 0) {
      filesHTML = `<div class="post-files">
        ${otherFiles.map(f => {
          const ext = (f.file_name.split('.').pop() || '').toUpperCase();
          const isHtmlFile = /\.html?$/i.test(f.file_name || '') || (f.mime_type || '').includes('html');
          return `
          <div class="post-file-wrap">
            <div class="post-file-row">
              <a href="${escapeHTML(f.file_url)}" target="_blank" rel="noopener" class="post-file-card">
                <div class="file-icon">${getFileIcon(f.mime_type, f.file_name)}</div>
                <div class="file-info">
                  <div class="file-name">${escapeHTML(f.file_name)}</div>
                  <div class="file-size">${ext ? escapeHTML(ext) + ' · ' : ''}${formatFileSize(f.file_size)}</div>
                </div>
                <i class="bi bi-arrow-up-right chevron"></i>
              </a>
              ${isHtmlFile ? `<button type="button" class="file-run-btn" data-file-url="${escapeHTML(f.file_url)}" aria-label="Запустить HTML-файл"><i class="bi bi-play-fill"></i><span>Запустить</span></button>` : ''}
              ${isHtmlFile ? `<button type="button" class="console-btn file-console-btn" data-file-url="${escapeHTML(f.file_url)}" aria-pressed="false" aria-label="Показать или скрыть консоль"><i class="bi bi-terminal"></i></button>` : ''}
            </div>
          </div>`;
        }).join('')}
      </div>`;
    }

    let projectHTML = '';
    if (projectFile) {
      projectHTML = `
        <div class="project-card" data-project-url="${escapeHTML(projectFile.file_url)}" tabindex="0" role="button" aria-label="Открыть проект">
          <div class="project-card-head">
            <div class="project-card-title">
              <i class="bi bi-code-square"></i>
              <strong class="project-name">Загрузка...</strong>
              <span class="lang-badge">CODE</span>
            </div>
            <div class="project-card-actions">
              <button class="console-btn project-console-btn" type="button" aria-pressed="false" aria-label="Показать или скрыть консоль"><i class="bi bi-terminal"></i><span>Консоль</span></button>
              <button class="run-btn project-run-btn" type="button" aria-label="Запустить проект"><i class="bi bi-play-fill"></i><span>Запустить</span></button>
              <span class="project-open-hint">Открыть <i class="bi bi-arrow-up-right"></i></span>
            </div>
          </div>
          <pre class="project-card-code"><code>// загрузка...</code></pre>
          <div class="terminal project-terminal" hidden>
            <div class="terminal-head" role="button" tabindex="0"><i class="bi bi-terminal"></i> Вывод<i class="bi bi-chevron-down terminal-chevron"></i><button class="terminal-clear" type="button" aria-label="Очистить"><i class="bi bi-trash3"></i></button></div>
            <div class="terminal-body project-card-output"></div>
          </div>
        </div>`;
    }

    article.innerHTML = `
      <header>
        <div class="author-info" data-user-id="${post.user_id}">
          <img src="${escapeHTML(authorAvatar)}" alt="">
          <span>${escapeHTML(authorName)}</span>
        </div>
      </header>
      ${mediaHTML}
      ${audiosHTML}
      ${filesHTML}
      ${projectHTML}
      <div class="content">
        <div class="actions">
          <div class="actions-left">
            <button class="like-btn ${isLiked ? 'liked' : ''}"><i class="bi ${isLiked ? 'bi-heart-fill' : 'bi-heart'}"></i></button>
            <button class="focus-comment-btn"><i class="bi bi-chat"></i></button>
            <button class="share-btn"><i class="bi bi-send"></i></button>
          </div>
          <button class="save-btn ${isSaved ? 'saved' : ''}"><i class="bi ${isSaved ? 'bi-bookmark-fill' : 'bi-bookmark'}"></i></button>
        </div>
        <div class="likes-count"><span>${likesCount}</span> отметок «Нравится»</div>
        ${post.caption ? `<p class="caption"><strong>${escapeHTML(authorName)}</strong> ${escapeHTML(post.caption)}</p>` : ''}
        <div class="comments-list"></div>
        <form class="comment-form">
          <input type="text" placeholder="Добавить комментарий..." required>
          <button type="submit">Опубл.</button>
        </form>
      </div>
    `;

    const commentsList = article.querySelector('.comments-list');
    // сверху — два самых залайканных, при равенстве — новые
    const sortedComments = (post.comments || []).slice().sort((a, b) => {
      const likesA = (a.likes && a.likes.length) || a.likes_count || 0;
      const likesB = (b.likes && b.likes.length) || b.likes_count || 0;
      if (likesB !== likesA) return likesB - likesA;
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    });
    sortedComments.forEach(comment => {
      const cName = comment.profiles?.username || comment.user_id.substring(0, 8);
      const isOwner = comment.user_id === currentUser?.id;
      const cEl = document.createElement('div');
      cEl.className = 'comment-item';
      cEl.dataset.commentId = comment.id;
      cEl.innerHTML = `
        <span><strong>${escapeHTML(cName)}</strong> ${escapeHTML(comment.text)}</span>
        ${isOwner ? `<div class="comment-actions">
          <button class="edit-comment">Изм.</button>
          <button class="del-comment">✕</button>
        </div>` : ''}
      `;
      commentsList.appendChild(cEl);
    });
    updateCommentsToggle(article);

    postsContainer.appendChild(article);
    article.querySelectorAll('.audio-player').forEach(initAudioPlayer);
    const carousel = article.querySelector('.media-carousel');
    if (carousel) initMediaCarousel(carousel);
    const projectCard = article.querySelector('.project-card');
    if (projectCard) observeProjectCard(projectCard);
    article.querySelectorAll('.terminal').forEach(enhanceTerminal);
    initFileRuns(article);
    watchPost(article);
  }

  // ============================================
  // КОММЕНТАРИИ: СВЁРНУТО — ДВА, РАЗВЁРНУТО — ВСЕ
  // ============================================
  function commentToggleLabel(total, open) {
    return open
      ? '<i class="bi bi-chevron-up"></i> Скрыть комментарии'
      : '<i class="bi bi-chevron-down"></i> Показать все комментарии (' + total + ')';
  }

  function updateCommentsToggle(postEl) {
    const list = postEl.querySelector('.comments-list');
    if (!list) return;
    const total = list.querySelectorAll('.comment-item').length;
    let toggle = postEl.querySelector('.comments-toggle');
    const isOpen = list.classList.contains('is-open');
    if (total <= 2) {
      if (toggle) toggle.remove();
      list.classList.remove('is-collapsed');
      return;
    }
    list.classList.toggle('is-collapsed', !isOpen);
    if (!toggle) {
      toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'comments-toggle';
      toggle.addEventListener('click', () => {
        const open = !list.classList.contains('is-open');
        list.classList.toggle('is-open', open);
        list.classList.toggle('is-collapsed', !open);
        toggle.innerHTML = commentToggleLabel(total, open);
      });
      list.after(toggle);
    }
    toggle.innerHTML = commentToggleLabel(total, isOpen);
  }

  function expandComments(postEl) {
    const list = postEl.querySelector('.comments-list');
    if (!list) return;
    list.classList.add('is-open');
    list.classList.remove('is-collapsed');
    updateCommentsToggle(postEl);
  }

  // AUDIO PLAYER
  function initAudioPlayer(player) {
    const url = player.dataset.audioUrl;
    const audio = new Audio(url);
    const playBtn = player.querySelector('.audio-play-btn');
    const playIcon = playBtn.querySelector('i');
    const timeEl = player.querySelector('.audio-time');
    const progressBar = player.querySelector('.audio-progress-bar');
    const progressWrap = player.querySelector('.audio-progress');
    const canvas = player.querySelector('.waves-canvas');
    const ctx = canvas.getContext('2d');

    let animFrame = null;
    let isPlaying = false;

    function formatTime(s) {
      if (isNaN(s)) return '0:00';
      const m = Math.floor(s / 60);
      const sec = Math.floor(s % 60).toString().padStart(2, '0');
      return `${m}:${sec}`;
    }

    function resizeCanvas() {
      canvas.width = canvas.offsetWidth * 2;
      canvas.height = canvas.offsetHeight * 2;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const waves = [
      { freq: 0.008, amp: 0.25, speed: 0.02, color: 'rgba(23, 23, 23, 0.08)' },
      { freq: 0.014, amp: 0.20, speed: 0.03, color: 'rgba(82, 82, 82, 0.07)' },
      { freq: 0.022, amp: 0.15, speed: 0.04, color: 'rgba(115, 115, 115, 0.06)' },
      { freq: 0.035, amp: 0.10, speed: 0.06, color: 'rgba(163, 163, 163, 0.05)' },
      { freq: 0.055, amp: 0.07, speed: 0.08, color: 'rgba(212, 212, 212, 0.05)' }
    ];
    let t = 0;

    function drawWaves() {
      if (!isPlaying) return;
      const w = canvas.width, h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      waves.forEach(wave => {
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += 4) {
          const y = h/2 + Math.sin(x * wave.freq + t * wave.speed * 60) * h * wave.amp;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fillStyle = wave.color;
        ctx.fill();
      });
      t += 0.016;
      animFrame = requestAnimationFrame(drawWaves);
    }

    playBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (isPlaying) {
        audio.pause();
      } else {
        document.querySelectorAll('.audio-player').forEach(p => {
          if (p !== player && p._audio && !p._audio.paused) {
            p._audio.pause();
            p.classList.remove('playing');
            p.querySelector('.audio-play-btn i').className = 'bi bi-play-fill';
            p._isPlaying = false;
            if (p._animFrame) cancelAnimationFrame(p._animFrame);
          }
        });
        audio.play().catch(() => {});
      }
    });

    audio.addEventListener('play', () => {
      isPlaying = true;
      player._isPlaying = true;
      player.classList.add('playing');
      playIcon.className = 'bi bi-pause-fill';
      drawWaves();
    });
    audio.addEventListener('pause', () => {
      isPlaying = false;
      player._isPlaying = false;
      player.classList.remove('playing');
      playIcon.className = 'bi bi-play-fill';
      if (animFrame) cancelAnimationFrame(animFrame);
    });
    audio.addEventListener('ended', () => {
      isPlaying = false;
      player._isPlaying = false;
      player.classList.remove('playing');
      playIcon.className = 'bi bi-play-fill';
      progressBar.style.width = '0%';
      if (animFrame) cancelAnimationFrame(animFrame);
    });
    audio.addEventListener('loadedmetadata', () => {
      timeEl.textContent = `0:00 / ${formatTime(audio.duration)}`;
    });
    audio.addEventListener('timeupdate', () => {
      timeEl.textContent = `${formatTime(audio.currentTime)} / ${formatTime(audio.duration)}`;
      if (audio.duration) progressBar.style.width = (audio.currentTime / audio.duration * 100) + '%';
    });
    progressWrap.addEventListener('click', (e) => {
      const rect = progressWrap.getBoundingClientRect();
      const pct = (e.clientX - rect.left) / rect.width;
      if (audio.duration) audio.currentTime = pct * audio.duration;
    });
    player._audio = audio;
  }

  // MEDIA CAROUSEL: лента кадров + свайп
  function initMediaCarousel(carousel) {
    const track = carousel.querySelector('.media-track');
    const viewport = carousel.querySelector('.media-viewport');
    const slides = Array.from(track.children);
    const total = slides.length;
    // один кадр тоже должен быть полностью виден
    slides.forEach((slide, i) => slide.classList.toggle('is-active', i === 0));
    if (total < 2) return;

    const counter = carousel.querySelector('.media-counter span');
    const dots = Array.from(carousel.querySelectorAll('.media-dot'));
    const prevBtn = carousel.querySelector('.media-nav.prev');
    const nextBtn = carousel.querySelector('.media-nav.next');
    let index = 0;

    function update() {
      track.style.transform = `translate3d(${-index * 100}%, 0, 0)`;
      carousel.dataset.current = index;
      if (counter) counter.textContent = index + 1;
      dots.forEach((dot, i) => dot.classList.toggle('active', i === index));
      prevBtn.disabled = index === 0;
      nextBtn.disabled = index === total - 1;
      slides.forEach((slide, i) => {
        slide.classList.toggle('is-active', i === index);
        const video = slide.querySelector('video');
        if (video && i !== index) video.pause();
      });
    }

    function goTo(next) {
      next = Math.max(0, Math.min(total - 1, next));
      if (next === index) return;
      index = next;
      update();
    }

    prevBtn.addEventListener('click', () => goTo(index - 1));
    nextBtn.addEventListener('click', () => goTo(index + 1));
    dots.forEach((dot, i) => dot.addEventListener('click', () => goTo(i)));

    // свайп мышью и пальцем: лента тянется за курсором
    let startX = 0, startY = 0, dx = 0, dragging = false, locked = false;

    viewport.addEventListener('pointerdown', (e) => {
      if (e.target.closest('video, button, a')) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      startX = e.clientX;
      startY = e.clientY;
      dx = 0;
      dragging = false;
      locked = false;
    });

    viewport.addEventListener('pointermove', (e) => {
      if (!e.buttons) return;
      const moveX = e.clientX - startX;
      const moveY = e.clientY - startY;
      if (!dragging && !locked) {
        if (Math.abs(moveX) < 8 && Math.abs(moveY) < 8) return;
        if (Math.abs(moveY) > Math.abs(moveX)) { locked = true; return; }
        dragging = true;
        track.classList.add('dragging');
        carousel.classList.add('dragging');
      }
      if (!dragging) return;
      dx = moveX;
      const atEdge = (index === 0 && dx > 0) || (index === total - 1 && dx < 0);
      const shift = atEdge ? dx * 0.25 : dx;
      track.style.transform = `translate3d(calc(${-index * 100}% + ${shift}px), 0, 0)`;
    });

    function endDrag() {
      if (!dragging) { locked = false; return; }
      dragging = false;
      locked = false;
      track.classList.remove('dragging');
      carousel.classList.remove('dragging');
      const width = viewport.clientWidth || 1;
      if (dx < -width * 0.15) goTo(index + 1);
      else if (dx > width * 0.15) goTo(index - 1);
      else update();
      dx = 0;
    }

    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('pointerleave', endDrag);

    update();
  }

  // Просмотренные истории запоминаем в браузере: после перезагрузки они остаются серыми.
  const SEEN_STORIES_KEY = 'codify_seen_stories';
  function getSeenStories() {
    try {
      const list = JSON.parse(localStorage.getItem(SEEN_STORIES_KEY) || '[]');
      return new Set(Array.isArray(list) ? list.map(String) : []);
    } catch (e) {
      return new Set();
    }
  }
  function markStorySeen(id) {
    if (id == null || id === '') return;
    const seen = getSeenStories();
    seen.add(String(id));
    try {
      localStorage.setItem(SEEN_STORIES_KEY, JSON.stringify(Array.from(seen).slice(-300)));
    } catch (e) {}
  }

  async function loadStories() {
    showLoader(storiesBar);
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: stories } = await supabase
      .from('stories').select('*')
      .gte('created_at', since)
      .order('created_at', { ascending: false }).limit(10);
    hideLoader(storiesBar);
    storiesBar.innerHTML = '';
    const seenStories = getSeenStories();
    (stories || []).forEach(story => {
      const img = document.createElement('img');
      img.src = story.image_url;
      img.dataset.user = story.username;
      img.dataset.story = story.image_url;
      img.dataset.id = story.id == null ? '' : String(story.id);
      if (img.dataset.id && seenStories.has(img.dataset.id)) img.classList.add('seen');
      storiesBar.appendChild(img);
    });

    // Кнопка «добавить историю» живёт в конце ленты историй
    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'story-add';
    addBtn.title = 'Добавить историю';
    addBtn.innerHTML = '<i class="bi bi-plus-lg"></i>';
    addBtn.addEventListener('click', () => {
      if (!currentUser) { showAuthModal('signin'); return; }
      resetUpload();
      createModal.classList.add('open');
      setCreateType('story');
    });
    storiesBar.appendChild(addBtn);
  }

  const storyModal = document.getElementById('story-modal');
  const storyImg = document.getElementById('story-image');
  const storyUser = document.getElementById('story-username');
  const storyBar = document.getElementById('story-bar');
  let storyTimeout;

  storiesBar.addEventListener('click', (e) => {
    if (e.target.tagName !== 'IMG') return;
    storyImg.src = e.target.dataset.story;
    storyUser.textContent = e.target.dataset.user;
    e.target.classList.add('seen');
    markStorySeen(e.target.dataset.id);
    storyModal.classList.add('open');
    storyBar.style.transition = 'none';
    storyBar.style.width = '0%';
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        storyBar.style.transition = 'width 4s linear';
        storyBar.style.width = '100%';
      });
    });
    clearTimeout(storyTimeout);
    storyTimeout = setTimeout(closeStory, 4000);
  });
  function closeStory() {
    storyModal.classList.remove('open');
    clearTimeout(storyTimeout);
  }
  document.getElementById('close-story-btn').addEventListener('click', closeStory);
  storyModal.addEventListener('click', (e) => { if (e.target === storyModal) closeStory(); });

  // REALTIME
  function setupRealtimeSubscriptions() {
    supabase.channel('posts-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, async (payload) => {
        if (payload.eventType === 'INSERT') {
          postsContainer.querySelector('.empty-state')?.remove();
          const { data: post } = await supabase
            .from('posts')
            .select(`*, profiles (username, avatar_url), likes (user_id), comments (*), post_files (*)`)
            .eq('id', payload.new.id).single();
          if (post) renderPost(post);
        } else if (payload.eventType === 'DELETE') {
          const postEl = document.querySelector(`[data-post-id="${payload.old.id}"]`);
          if (postEl) postEl.remove();
        }
      })
      .subscribe();

    supabase.channel('likes-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'likes' }, async (payload) => {
        const postId = payload.new?.post_id || payload.old?.post_id;
        if (!postId) return;
        const { count } = await supabase.from('likes').select('*', { count: 'exact', head: true }).eq('post_id', postId);
        const postEl = document.querySelector(`[data-post-id="${postId}"]`);
        if (postEl) {
          const countEl = postEl.querySelector('.likes-count span');
          if (countEl) countEl.textContent = count || 0;
        }
      })
      .subscribe();

    supabase.channel('comments-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, async (payload) => {
        const postId = payload.new?.post_id || payload.old?.post_id;
        if (!postId) return;
        const postEl = document.querySelector(`[data-post-id="${postId}"]`);
        if (!postEl) return;
        const commentsList = postEl.querySelector('.comments-list');
        if (payload.eventType === 'INSERT') {
          let cAuthor = payload.new.user_id.substring(0, 8);
          const { data: profile } = await supabase.from('profiles').select('username').eq('id', payload.new.user_id).single();
          if (profile) cAuthor = profile.username;
          const isOwner = payload.new.user_id === currentUser?.id;
          const cEl = document.createElement('div');
          cEl.className = 'comment-item';
          cEl.dataset.commentId = payload.new.id;
          cEl.innerHTML = `
            <span><strong>${escapeHTML(cAuthor)}</strong> ${escapeHTML(payload.new.text)}</span>
            ${isOwner ? `<div class="comment-actions">
              <button class="edit-comment">Изм.</button>
              <button class="del-comment">✕</button>
            </div>` : ''}`;
          commentsList.appendChild(cEl);
          updateCommentsToggle(postEl);
        } else if (payload.eventType === 'UPDATE') {
          const cEl = commentsList.querySelector(`[data-comment-id="${payload.new.id}"]`);
          if (cEl) {
            const span = cEl.querySelector('span');
            const strong = span.querySelector('strong');
            if (strong) span.innerHTML = `<strong>${strong.textContent}</strong> ${escapeHTML(payload.new.text)}`;
          }
        } else if (payload.eventType === 'DELETE') {
          const cEl = commentsList.querySelector(`[data-comment-id="${payload.old.id}"]`);
          if (cEl) cEl.remove();
        }
      })
      .subscribe();
  }

  // БЕСКОНЕЧНАЯ КАРУСЕЛЬ БАННЕРОВ
  function initInfiniteCarousel() {
    const track = document.getElementById('banners-track');
    const dotsContainer = document.getElementById('carousel-dots');
    const prevBtn = document.getElementById('carousel-prev');
    const nextBtn = document.getElementById('carousel-next');
    if (!track) return;

    const originalSlides = Array.from(track.querySelectorAll('.banner-card'));
    const totalOriginal = originalSlides.length;
    if (totalOriginal === 0) return;

    const firstClone = originalSlides[0].cloneNode(true);
    const lastClone = originalSlides[totalOriginal - 1].cloneNode(true);
    firstClone.classList.add('clone-first');
    lastClone.classList.add('clone-last');
    track.appendChild(firstClone);
    track.insertBefore(lastClone, originalSlides[0]);

    dotsContainer.innerHTML = '';
    for (let i = 0; i < totalOriginal; i++) {
      const dot = document.createElement('button');
      dot.className = 'carousel-dot' + (i === 0 ? ' active' : '');
      dot.dataset.index = i;
      dotsContainer.appendChild(dot);
    }
    const dots = dotsContainer.querySelectorAll('.carousel-dot');

    let currentReal = 0;
    let currentIndex = 1;
    track.style.transform = `translateX(-${currentIndex * 100}%)`;

    // свайп по баннерам на телефоне
    const viewport = track.parentElement;
    let touchX = 0;
    viewport.addEventListener('touchstart', (e) => { touchX = e.changedTouches[0].clientX; }, { passive: true });
    viewport.addEventListener('touchend', (e) => {
      const dx = touchX - e.changedTouches[0].clientX;
      if (Math.abs(dx) < 40) return;
      (dx > 0 ? nextBtn : prevBtn).click();
    }, { passive: true });

    let autoplayInterval;
    let isTransitioning = false;

    function updateDots() {
      dots.forEach((d, i) => d.classList.toggle('active', i === currentReal));
    }

    function goTo(realIndex, animate = true) {
      if (isTransitioning) return;
      currentReal = ((realIndex % totalOriginal) + totalOriginal) % totalOriginal;
      currentIndex = currentReal + 1;
      if (animate) {
        track.classList.remove('no-transition');
        isTransitioning = true;
      } else {
        track.classList.add('no-transition');
      }
      track.style.transform = `translateX(-${currentIndex * 100}%)`;
      updateDots();
      Array.from(track.children).forEach((card, i) => {
        card.classList.toggle('is-active', i === currentIndex);
      });
      if (!animate) {
        void track.offsetWidth;
        track.classList.remove('no-transition');
      }
    }

    function next() { goTo(currentReal + 1); }
    function prev() { goTo(currentReal - 1); }

    track.addEventListener('transitionend', () => {
      isTransitioning = false;
      if (currentIndex === totalOriginal + 1) {
        currentIndex = 1;
        track.classList.add('no-transition');
        track.style.transform = `translateX(-${currentIndex * 100}%)`;
        void track.offsetWidth;
        track.classList.remove('no-transition');
      } else if (currentIndex === 0) {
        currentIndex = totalOriginal;
        track.classList.add('no-transition');
        track.style.transform = `translateX(-${currentIndex * 100}%)`;
        void track.offsetWidth;
        track.classList.remove('no-transition');
      }
    });

    prevBtn.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); prev(); resetAutoplay(); });
    nextBtn.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); next(); resetAutoplay(); });
    dots.forEach((dot, i) => {
      dot.addEventListener('click', () => { goTo(i); resetAutoplay(); });
    });

    function startAutoplay() { autoplayInterval = setInterval(next, 5000); }
    function resetAutoplay() { clearInterval(autoplayInterval); startAutoplay(); }

    let touchStartX = 0;
    track.addEventListener('touchstart', (e) => { touchStartX = e.changedTouches[0].screenX; }, { passive: true });
    track.addEventListener('touchend', (e) => {
      const diff = touchStartX - e.changedTouches[0].screenX;
      if (Math.abs(diff) < 50) return;
      if (diff > 0) next(); else prev();
      resetAutoplay();
    }, { passive: true });

    startAutoplay();
  }
  initInfiniteCarousel();

  // NAVIGATION
  document.querySelectorAll('.nav-item').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const tab = link.dataset.tab;

      if (!tab) {
        if (!currentUser) { showAuthModal('signin'); showToast('Войдите для создания поста'); return; }
        document.getElementById('create-modal').classList.add('open');
        return;
      }

      if (tab === 'saved' && !currentUser) { showAuthModal('signin'); showToast('Войдите для использования'); return; }
      if (tab === 'profile' && !currentUser) { showAuthModal('signin'); showToast('Войдите для использования'); return; }

      otherProfileView.hidden = true;

      animateClick(link);
      document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
      link.classList.add('active');
      setTimeout(updateSidebarIndicator, 10);

      searchBar.hidden = true;
      bannersCarousel.hidden = true;
      storiesBar.hidden = true;
      postsContainer.hidden = true;
      profileView.hidden = true;

      if (tab === 'home') {
        postsContainer.querySelectorAll('.post').forEach(p => (p.hidden = false));
        bannersCarousel.hidden = false;
        storiesBar.hidden = false;
        postsContainer.hidden = false;
        triggerTabAnimation([bannersCarousel, storiesBar, ...Array.from(postsContainer.children)]);
      } else if (tab === 'search') {
        postsContainer.querySelectorAll('.post').forEach(p => (p.hidden = false));
        searchBar.hidden = false;
        bannersCarousel.hidden = false;
        storiesBar.hidden = false;
        postsContainer.hidden = false;
        searchInput.focus();
        triggerTabAnimation([searchBar, bannersCarousel, storiesBar, ...Array.from(postsContainer.children)]);
      } else if (tab === 'saved') {
        postsContainer.hidden = false;
        let count = 0;
        Array.from(postsContainer.children).forEach(p => {
          const isSaved = userSavedPosts.has(p.dataset.postId);
          p.hidden = !isSaved;
          if (isSaved) count++;
        });
        if (!count) showToast('В избранном пока пусто');
        triggerTabAnimation(Array.from(postsContainer.children).filter(p => !p.hidden));
      } else if (tab === 'profile') {
        profileView.hidden = false;
        profileGrid.innerHTML = '';
        postsContainer.querySelectorAll('.media-wrap .media-item').forEach(img => {
          const postEl = img.closest('.post');
          if (postEl && postEl.dataset.authorId === currentUser.id) {
            const thumb = document.createElement('img');
            thumb.src = img.src;
            profileGrid.appendChild(thumb);
          }
        });
        triggerTabAnimation([profileView]);
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  // SEARCH
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.toLowerCase().trim();
    postsContainer.querySelectorAll('.post').forEach(post => {
      const cap = post.querySelector('.caption');
      const match = post.dataset.author.toLowerCase().includes(q) ||
                    (cap && cap.textContent.toLowerCase().includes(q));
      post.hidden = !match;
    });
  });
  document.getElementById('clear-search').addEventListener('click', () => {
    searchInput.value = '';
    postsContainer.querySelectorAll('.post').forEach(p => (p.hidden = false));
    searchInput.focus();
  });

  // POST ACTIONS
  postsContainer.addEventListener('click', async (e) => {
    const post = e.target.closest('.post');
    if (!post) return;

    const authorInfo = e.target.closest('.author-info');
    if (authorInfo && authorInfo.dataset.userId) {
      const userId = authorInfo.dataset.userId;
      if (currentUser && userId === currentUser.id) {
        document.querySelector('.nav-item[data-tab="profile"]').click();
      } else {
        openOtherProfile(userId);
      }
      return;
    }

    const likeBtn = e.target.closest('.like-btn');
    if (likeBtn) {
      animateClick(likeBtn);
      if (!currentUser) { showAuthModal('signin'); return; }
      await toggleLike(post.dataset.postId, post);
      return;
    }

    const commentBtn = e.target.closest('.focus-comment-btn');
    if (commentBtn) {
      animateClick(commentBtn);
      // первое нажатие раскрывает все комментарии, второе ставит курсор в поле
      const list = post.querySelector('.comments-list');
      if (list && list.classList.contains('is-collapsed')) {
        expandComments(post);
        return;
      }
      if (!currentUser) { showAuthModal('signin'); return; }
      post.querySelector('.comment-form input').focus();
      return;
    }

    const shareBtn = e.target.closest('.share-btn');
    if (shareBtn) {
      animateClick(shareBtn);
      openShareModal(post.dataset.postId);
      return;
    }

    const saveBtn = e.target.closest('.save-btn');
    if (saveBtn) {
      animateClick(saveBtn);
      if (!currentUser) { showAuthModal('signin'); return; }
      await toggleSave(post.dataset.postId, saveBtn);
      return;
    }

    const editComment = e.target.closest('.edit-comment');
    if (editComment) {
      const cItem = editComment.closest('.comment-item');
      const span = cItem.querySelector('span');
      const strong = span.querySelector('strong');
      const text = span.textContent.replace(strong ? strong.textContent : '', '').trim();
      openEditCommentModal(cItem.dataset.commentId, text);
      return;
    }

    const delComment = e.target.closest('.del-comment');
    if (delComment) {
      await deleteComment(delComment.closest('.comment-item').dataset.commentId, delComment.closest('.comment-item'));
      return;
    }
  });

  postsContainer.addEventListener('dblclick', async (e) => {
    const wrap = e.target.closest('.media-wrap');
    if (!wrap || e.target.closest('video')) return;
    const post = wrap.closest('.post');
    if (!currentUser) { showAuthModal('signin'); return; }
    const likeBtn = post.querySelector('.like-btn');
    if (!likeBtn.classList.contains('liked')) {
      await toggleLike(post.dataset.postId, post);
    }
    const heart = wrap.querySelector('.big-heart');
    if (heart) {
      heart.classList.add('pop');
      setTimeout(() => heart.classList.remove('pop'), 900);
    }
  });

  async function toggleLike(postId, postEl) {
    const btn = postEl.querySelector('.like-btn');
    const icon = btn.querySelector('i');
    const isLiked = btn.classList.contains('liked');
    if (isLiked) {
      await supabase.from('likes').delete().eq('post_id', postId).eq('user_id', currentUser.id);
      btn.classList.remove('liked');
      icon.className = 'bi bi-heart';
    } else {
      await supabase.from('likes').insert({ post_id: postId, user_id: currentUser.id });
      btn.classList.add('liked');
      icon.className = 'bi bi-heart-fill';
    }
  }

  async function toggleSave(postId, saveBtn) {
    const icon = saveBtn.querySelector('i');
    const isSaved = userSavedPosts.has(postId);
    if (isSaved) {
      await supabase.from('saves').delete().eq('post_id', postId).eq('user_id', currentUser.id);
      userSavedPosts.delete(postId);
      saveBtn.classList.remove('saved');
      icon.className = 'bi bi-bookmark';
      showToast('Удалено из избранного');
    } else {
      await supabase.from('saves').insert({ post_id: postId, user_id: currentUser.id });
      userSavedPosts.add(postId);
      saveBtn.classList.add('saved');
      icon.className = 'bi bi-bookmark-fill';
      showToast('Сохранено в избранное');
    }
  }

  async function deleteComment(id, el) {
    const { error } = await supabase.from('comments').delete().eq('id', id);
    if (!error) el.remove();
  }

  postsContainer.addEventListener('submit', async (e) => {
    if (!e.target.classList.contains('comment-form')) return;
    e.preventDefault();
    if (!currentUser) { showAuthModal('signin'); return; }
    const input = e.target.querySelector('input');
    const text = input.value.trim();
    if (!text) return;
    const post = e.target.closest('.post');
    showLoader(post.querySelector('.content'));
    const { error } = await supabase.from('comments').insert({
      post_id: post.dataset.postId, user_id: currentUser.id, text
    });
    hideLoader(post.querySelector('.content'));
    if (!error) {
      input.value = '';
      expandComments(post);
    } else showToast('Ошибка комментария');
  });

  // ЧУЖОЙ ПРОФИЛЬ
  async function openOtherProfile(userId) {
    const { data: profile } = await supabase
      .from('profiles').select('username, bio, avatar_url')
      .eq('id', userId).single();
    if (!profile) { showToast('Профиль не найден'); return; }

    document.getElementById('other-profile-username').textContent = profile.username;
    document.getElementById('other-profile-bio').textContent = profile.bio || 'Нет описания';
    document.getElementById('other-profile-avatar').src = getAvatarUrl(profile.username, profile.avatar_url);

    searchBar.hidden = true;
    bannersCarousel.hidden = true;
    storiesBar.hidden = true;
    postsContainer.hidden = true;
    profileView.hidden = true;
    otherProfileView.hidden = false;

    otherProfileGrid.innerHTML = '';
    const { data: posts } = await supabase
      .from('posts')
      .select('id, post_files (file_url, file_type)')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    (posts || []).forEach(p => {
      const img = (p.post_files || []).find(f => f.file_type === 'image');
      if (img) {
        const imgEl = document.createElement('img');
        imgEl.src = img.file_url;
        imgEl.dataset.postId = p.id;
        otherProfileGrid.appendChild(imgEl);
      }
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
    triggerTabAnimation([otherProfileView]);
  }

  document.getElementById('back-from-profile').addEventListener('click', () => {
    otherProfileView.hidden = true;
    document.querySelector('.nav-item[data-tab="home"]').click();
  });

  // EDIT COMMENT
  const editCommentModal = document.getElementById('edit-comment-modal');
  const editCommentText = document.getElementById('edit-comment-text');
  let currentEditId = null;

  function openEditCommentModal(id, text) {
    currentEditId = id;
    editCommentText.value = text;
    editCommentModal.classList.add('open');
    editCommentText.focus();
  }
  document.getElementById('cancel-edit-btn').addEventListener('click', () => {
    editCommentModal.classList.remove('open');
    currentEditId = null;
  });
  document.getElementById('save-edit-btn').addEventListener('click', async () => {
    if (!currentEditId) return;
    const text = editCommentText.value.trim();
    if (!text) return;
    const btn = document.getElementById('save-edit-btn');
    btn.disabled = true;
    btn.textContent = 'Сохранение...';
    const { error } = await supabase.from('comments').update({ text }).eq('id', currentEditId);
    if (!error) {
      editCommentModal.classList.remove('open');
      currentEditId = null;
      showToast('Комментарий обновлён');
    } else {
      showToast('Ошибка обновления');
    }
    btn.disabled = false;
    btn.textContent = 'Сохранить';
  });

  // SHARE
  const shareModal = document.getElementById('share-modal');
  let currentShareId = null;

  function openShareModal(postId) {
    currentShareId = postId;
    shareModal.classList.add('open');
    const shareUrl = `${window.location.origin}${window.location.pathname}?post=${postId}`;
    const shareText = 'Посмотри пост в Codify!';
    shareModal.querySelectorAll('.share-btn').forEach(btn => {
      const type = btn.dataset.share;
      if (type === 'copy') return;
      let url = '';
      if (type === 'telegram') url = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
      else if (type === 'twitter') url = `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
      else if (type === 'whatsapp') url = `https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`;
      btn.href = url;
    });
  }

  document.getElementById('close-share-btn').addEventListener('click', () => shareModal.classList.remove('open'));
  shareModal.addEventListener('click', (e) => { if (e.target === shareModal) shareModal.classList.remove('open'); });

  // Закрытие любой модалки кликом по фону или клавишей Escape
  document.querySelectorAll('.auth-modal, .edit-modal, .share-modal, .edit-profile-modal, .modal').forEach(modal => {
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const fullscreenTerminal = document.querySelector('.terminal.is-fullscreen');
    if (fullscreenTerminal) {
      fullscreenTerminal.classList.remove('is-fullscreen');
      document.body.classList.remove('terminal-fullscreen-open');
      const btn = fullscreenTerminal.querySelector('.terminal-full');
      if (btn) btn.innerHTML = '<i class="bi bi-arrows-fullscreen"></i>';
      return;
    }
    document.querySelectorAll('.modal.open, .share-modal.open, .edit-modal.open, .edit-profile-modal.open, .auth-modal.open, .fullscreen-create.open')
      .forEach(modal => modal.classList.remove('open'));
  });

  shareModal.querySelectorAll('.share-btn[data-share="copy"]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const url = `${window.location.origin}${window.location.pathname}?post=${currentShareId}`;
      try {
        await navigator.clipboard.writeText(url);
        showToast('Ссылка скопирована');
        shareModal.classList.remove('open');
      } catch (err) { showToast('Не удалось скопировать'); }
    });
  });

  // EDIT PROFILE
  const editProfileModal = document.getElementById('edit-profile-modal');
  const editProfileForm = document.getElementById('edit-profile-form');
  const avatarInput = document.getElementById('avatar-input');
  const avatarPreviewImg = document.getElementById('avatar-preview-img');
  const bioTextarea = document.getElementById('edit-bio');
  const bioCounter = document.getElementById('bio-counter');
  const editErrorEl = document.getElementById('edit-profile-error');
  let newAvatarFile = null;

  document.getElementById('edit-profile-btn').addEventListener('click', () => {
    if (!currentUser) { showAuthModal('signin'); return; }
    document.getElementById('edit-username').value = currentUser.username || '';
    bioTextarea.value = currentUser.bio || '';
    updateBioCounter();
    avatarPreviewImg.src = getAvatarUrl(currentUser.username, currentUser.avatar_url);
    newAvatarFile = null;
    editErrorEl.textContent = '';
    editProfileModal.classList.add('open');
  });

  function closeEditProfileModal() {
    editProfileModal.classList.remove('open');
    newAvatarFile = null;
  }
  document.getElementById('close-edit-profile-btn').addEventListener('click', closeEditProfileModal);
  document.getElementById('cancel-edit-profile-btn').addEventListener('click', closeEditProfileModal);
  editProfileModal.addEventListener('click', (e) => { if (e.target === editProfileModal) closeEditProfileModal(); });

  bioTextarea.addEventListener('input', updateBioCounter);
  function updateBioCounter() {
    const len = bioTextarea.value.length;
    bioCounter.textContent = `${len} / 150`;
    bioCounter.style.color = len > 140 ? '#b91c1c' : 'var(--muted)';
  }

  avatarInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { editErrorEl.textContent = 'Максимум 5МБ'; return; }
    if (!file.type.startsWith('image/')) { editErrorEl.textContent = 'Только изображения'; return; }
    newAvatarFile = file;
    const reader = new FileReader();
    reader.onload = (ev) => { avatarPreviewImg.src = ev.target.result; };
    reader.readAsDataURL(file);
    editErrorEl.textContent = '';
  });

  editProfileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) return;
    const newUsername = document.getElementById('edit-username').value.trim().toLowerCase();
    const newBio = bioTextarea.value.trim();
    if (newUsername.length < 3) { editErrorEl.textContent = 'Минимум 3 символа'; return; }

    const submitBtn = editProfileForm.querySelector('.save-btn-edit');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Сохранение...';
    editErrorEl.textContent = '';

    try {
      let avatarUrl = currentUser.avatar_url || '';
      if (newAvatarFile) {
        const ext = newAvatarFile.name.split('.').pop();
        const filePath = `${currentUser.id}/avatar_${Date.now()}.${ext}`;
        if (currentUser.avatar_url) {
          const oldPath = currentUser.avatar_url.split('/avatars/')[1];
          if (oldPath) await supabase.storage.from('avatars').remove([oldPath]);
        }
        const { error } = await supabase.storage.from('avatars').upload(filePath, newAvatarFile, { upsert: true });
        if (error) throw error;
        const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
        avatarUrl = urlData.publicUrl;
      }

      if (newUsername !== currentUser.username) {
        const { data: existing } = await supabase.from('profiles').select('id').eq('username', newUsername).maybeSingle();
        if (existing) { editErrorEl.textContent = 'Имя занято'; return; }
      }

      const { error } = await supabase.from('profiles').update({
        username: newUsername, bio: newBio, avatar_url: avatarUrl
      }).eq('id', currentUser.id);
      if (error) throw error;

      currentUser.username = newUsername;
      currentUser.bio = newBio;
      currentUser.avatar_url = avatarUrl;
      updateProfileUI();
      closeEditProfileModal();
      showToast('Профиль обновлён');
      await loadPosts();
    } catch (error) {
      editErrorEl.textContent = error.message || 'Ошибка';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Сохранить';
    }
  });

  // CREATE POST
  const createModal = document.getElementById('create-modal');
  const createForm = document.getElementById('create-post-form');
  const uploadArea = document.getElementById('upload-area');
  const uploadPlaceholder = document.getElementById('upload-placeholder');
  const uploadPreview = document.getElementById('upload-preview');
  const uploadInfo = document.getElementById('upload-info');
  const fileInput = document.getElementById('file-input');
  const chooseBtn = document.getElementById('choose-btn');
  const publishBtn = document.getElementById('publish-btn');
  const MAX_FILE_SIZE = 10 * 1024 * 1024;
  const MAX_EXTRA_FILES = 3;
  let selectedImage = null;
  let selectedFiles = [];

  // ============================================
  // ТИП ПУБЛИКАЦИИ: ПОСТ / ИСТОРИЯ / ПРОЕКТ
  // ============================================
  let createType = 'post';
  const createTabs = document.getElementById('create-tabs');
  const projectEditor = document.getElementById('project-editor');
  const projectTitleInput = document.getElementById('project-title');
  const projectLangSelect = document.getElementById('project-language');
  const projectCode = document.getElementById('project-code');
  const projectGutter = document.getElementById('editor-gutter');
  const projectOutput = document.getElementById('project-output');
  const editorLangLabel = document.getElementById('editor-lang');
  const draftList = document.getElementById('draft-list');

  const LANG_FILES = {
    javascript: 'main.js', typescript: 'main.ts', python: 'main.py', html: 'index.html',
    css: 'style.css', java: 'Main.java', csharp: 'Program.cs', cpp: 'main.cpp',
    go: 'main.go', rust: 'main.rs', php: 'index.php', ruby: 'main.rb',
    swift: 'main.swift', kotlin: 'Main.kt', sql: 'query.sql', bash: 'script.sh', json: 'data.json'
  };

  function syncGutter() {
    const total = projectCode.value.split('\n').length;
    let html = '';
    for (let i = 1; i <= total; i++) html += i + '\n';
    projectGutter.textContent = html;
    projectGutter.scrollTop = projectCode.scrollTop;
  }

  function updateEditorLang() {
    editorLangLabel.textContent = LANG_FILES[projectLangSelect.value] || 'main.txt';
  }

  function setCreateType(type) {
    createType = type;
    createTabs.querySelectorAll('.create-tab').forEach(tab => {
      tab.classList.toggle('active', tab.dataset.type === type);
    });
    createForm.classList.toggle('mode-project', type === 'project');
    projectEditor.hidden = type !== 'project';
    uploadArea.hidden = type === 'project';
    fileInput.accept = type === 'story' ? 'image/*' : '*/*';
    uploadInfo.classList.remove('error');
    uploadInfo.textContent = type === 'story' ? 'История видна 24 часа. Нужно одно фото.' : '';
    updatePublishButton();
  }

  createTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.create-tab');
    if (tab) setCreateType(tab.dataset.type);
  });

  projectCode.addEventListener('input', () => { syncGutter(); updatePublishButton(); });
  projectCode.addEventListener('scroll', () => { projectGutter.scrollTop = projectCode.scrollTop; });
  projectCode.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = projectCode.selectionStart;
      const end = projectCode.selectionEnd;
      projectCode.value = projectCode.value.slice(0, start) + '  ' + projectCode.value.slice(end);
      projectCode.selectionStart = projectCode.selectionEnd = start + 2;
      syncGutter();
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      runProjectCode(projectLangSelect.value, projectCode.value, projectOutput);
    }
  });
  projectLangSelect.addEventListener('change', updateEditorLang);
  document.getElementById('run-code-btn').addEventListener('click', () => {
    runProjectCode(projectLangSelect.value, projectCode.value, projectOutput);
  });
  document.getElementById('clear-terminal').addEventListener('click', () => {
    projectOutput.innerHTML = '';
  });

  // Черновики проектов живут в localStorage
  const DRAFT_KEY = 'codify_project_drafts';

  function readDrafts() {
    try { return JSON.parse(localStorage.getItem(DRAFT_KEY) || '[]'); } catch (e) { return []; }
  }
  function writeDrafts(list) {
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function renderDrafts() {
    const drafts = readDrafts();
    draftList.innerHTML = '';
    if (drafts.length === 0) {
      draftList.innerHTML = '<div class="draft-empty">Черновиков пока нет</div>';
      return;
    }
    drafts.forEach((draft, idx) => {
      const row = document.createElement('div');
      row.className = 'draft-item';
      row.innerHTML = `
        <span class="draft-name">${escapeHTML(draft.title || 'Без названия')}</span>
        <span class="lang-badge">${escapeHTML(langLabel(draft.language))}</span>
        <span class="draft-date">${new Date(draft.savedAt).toLocaleDateString('ru-RU')}</span>
        <button type="button" class="draft-del" aria-label="Удалить"><i class="bi bi-x"></i></button>`;
      row.addEventListener('click', (e) => {
        if (e.target.closest('.draft-del')) {
          const list = readDrafts();
          list.splice(idx, 1);
          writeDrafts(list);
          renderDrafts();
          return;
        }
        projectTitleInput.value = draft.title || '';
        projectLangSelect.value = draft.language || 'javascript';
        projectCode.value = draft.code || '';
        updateEditorLang();
        syncGutter();
        updatePublishButton();
        draftList.hidden = true;
      });
      draftList.appendChild(row);
    });
  }

  document.getElementById('drafts-toggle').addEventListener('click', () => {
    draftList.hidden = !draftList.hidden;
    if (!draftList.hidden) renderDrafts();
  });
  document.getElementById('save-draft-btn').addEventListener('click', () => {
    if (!projectCode.value.trim()) { showToast('Сначала напиши код'); return; }
    const drafts = readDrafts();
    drafts.unshift({
      title: projectTitleInput.value.trim(),
      language: projectLangSelect.value,
      code: projectCode.value,
      savedAt: Date.now()
    });
    writeDrafts(drafts.slice(0, 20));
    renderDrafts();
    showToast('Черновик сохранён');
  });

  updateEditorLang();
  syncGutter();

  document.getElementById('open-create-btn').addEventListener('click', (e) => {
    e.preventDefault();
    if (!currentUser) { showAuthModal('signin'); return; }
    createModal.classList.add('open');
  });
  document.getElementById('close-modal-btn').addEventListener('click', () => {
    createModal.classList.remove('open');
    resetUpload();
  });

  chooseBtn.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
  uploadPlaceholder.addEventListener('click', () => fileInput.click());

  uploadArea.addEventListener('dragover', (e) => { e.preventDefault(); uploadArea.classList.add('drag-over'); });
  uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('drag-over'));
  uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');
    handleFiles(Array.from(e.dataTransfer.files));
  });

  fileInput.addEventListener('change', (e) => {
    handleFiles(Array.from(e.target.files));
    fileInput.value = '';
  });

  function handleFiles(files) {
    uploadInfo.classList.remove('error');
    for (const file of files) {
      if (createType === 'story' && !file.type.startsWith('image/')) {
        uploadInfo.textContent = 'Для истории годится только фото';
        uploadInfo.classList.add('error');
        continue;
      }
      if (file.size > MAX_FILE_SIZE) {
        uploadInfo.textContent = `Файл "${file.name}" больше 10МБ`;
        uploadInfo.classList.add('error');
        continue;
      }
      if (file.type.startsWith('image/') && !selectedImage) selectedImage = file;
      else if (selectedFiles.length < MAX_EXTRA_FILES) selectedFiles.push(file);
      else {
        uploadInfo.textContent = `Максимум 1 фото + ${MAX_EXTRA_FILES} файла`;
        uploadInfo.classList.add('error');
      }
    }
    updatePreview();
    updatePublishButton();
  }

  function updatePreview() {
    uploadPreview.innerHTML = '';
    const hasContent = selectedImage || selectedFiles.length > 0;
    if (hasContent) {
      uploadPreview.classList.add('has-content');
      uploadPlaceholder.style.display = 'none';
    } else {
      uploadPreview.classList.remove('has-content');
      uploadPlaceholder.style.display = 'flex';
    }
    if (selectedImage) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const item = document.createElement('div');
        item.className = 'preview-item image-preview';
        item.innerHTML = `<img src="${e.target.result}" alt=""><button type="button" class="remove-preview"><i class="bi bi-x"></i></button>`;
        uploadPreview.appendChild(item);
        item.querySelector('.remove-preview').addEventListener('click', (ev) => {
          ev.stopPropagation();
          selectedImage = null;
          updatePreview();
          updatePublishButton();
        });
      };
      reader.readAsDataURL(selectedImage);
    }
    selectedFiles.forEach((file, idx) => {
      const item = document.createElement('div');
      item.className = 'preview-item file-preview';
      item.innerHTML = `
        <div class="file-icon">${getFileIcon(file.type, file.name)}</div>
        <div class="file-info">
          <div class="file-name">${escapeHTML(file.name)}</div>
          <div class="file-size">${formatFileSize(file.size)}</div>
        </div>
        <button type="button" class="remove-preview"><i class="bi bi-x"></i></button>
      `;
      uploadPreview.appendChild(item);
      item.querySelector('.remove-preview').addEventListener('click', (ev) => {
        ev.stopPropagation();
        selectedFiles.splice(idx, 1);
        updatePreview();
        updatePublishButton();
      });
    });
    uploadInfo.textContent = selectedFiles.length > 0 ? `Файлов: ${selectedFiles.length} / ${MAX_EXTRA_FILES}` : '';
  }

  function updatePublishButton() {
    if (createType === 'project') {
      publishBtn.disabled = !projectCode.value.trim();
      return;
    }
    publishBtn.disabled = !(selectedImage || selectedFiles.length > 0);
  }

  function resetUpload() {
    selectedImage = null;
    selectedFiles = [];
    uploadPreview.innerHTML = '';
    uploadPreview.classList.remove('has-content');
    uploadPlaceholder.style.display = 'flex';
    uploadInfo.textContent = '';
    uploadInfo.classList.remove('error');
    projectTitleInput.value = '';
    projectCode.value = '';
    projectOutput.innerHTML = '<div class="terminal-line muted">Готово к запуску.</div>';
    draftList.hidden = true;
    createForm.reset();
    updateEditorLang();
    syncGutter();
    setCreateType('post');
    updatePublishButton();
  }

  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) { showAuthModal('signin'); return; }
    const caption = document.getElementById('post-caption').value.trim();

    // ПРОЕКТ
    if (createType === 'project') {
      if (!projectCode.value.trim()) {
        uploadInfo.textContent = 'Напиши код проекта';
        uploadInfo.classList.add('error');
        return;
      }
      publishBtn.disabled = true;
      publishBtn.textContent = 'Публикация...';
      showLoader(createModal);
      try {
        const project = {
          title: projectTitleInput.value.trim() || 'Без названия',
          language: projectLangSelect.value,
          code: projectCode.value
        };
        const { data: postData, error: postError } = await supabase.from('posts')
          .insert({ user_id: currentUser.id, caption, image_url: 'placeholder' })
          .select().single();
        if (postError) throw postError;

        const blob = new Blob([JSON.stringify(project)], { type: 'application/json' });
        const filePath = `${currentUser.id}/${postData.id}/project_${Date.now()}.json`;
        const { error: uploadError } = await supabase.storage.from('posts')
          .upload(filePath, blob, { contentType: 'application/json' });
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from('posts').getPublicUrl(filePath);

        const { error: fileError } = await supabase.from('post_files').insert({
          post_id: postData.id, file_url: urlData.publicUrl, file_name: project.title,
          file_type: 'file', file_size: blob.size,
          mime_type: 'application/x-codify-project', sort_order: 0
        });
        if (fileError) throw fileError;

        await supabase.from('posts').update({ image_url: urlData.publicUrl }).eq('id', postData.id);
        resetUpload();
        createModal.classList.remove('open');
        showToast('Проект опубликован');
      } catch (error) {
        console.error(error);
        showToast('Ошибка публикации: ' + (error.message || ''));
      } finally {
        publishBtn.disabled = false;
        publishBtn.textContent = 'Опубликовать';
        hideLoader(createModal);
      }
      return;
    }

    // ИСТОРИЯ
    if (createType === 'story') {
      if (!selectedImage) {
        uploadInfo.textContent = 'Для истории нужно фото';
        uploadInfo.classList.add('error');
        return;
      }
      publishBtn.disabled = true;
      publishBtn.textContent = 'Публикация...';
      showLoader(createModal);
      try {
        const ext = selectedImage.name.split('.').pop();
        const filePath = `${currentUser.id}/story_${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from('posts').upload(filePath, selectedImage);
        if (error) throw error;
        const { data: urlData } = supabase.storage.from('posts').getPublicUrl(filePath);
        const { error: storyError } = await supabase.from('stories').insert({
          user_id: currentUser.id,
          image_url: urlData.publicUrl,
          username: currentUser.username || 'user'
        });
        if (storyError) throw storyError;
        resetUpload();
        createModal.classList.remove('open');
        await loadStories();
        showToast('История опубликована');
      } catch (error) {
        console.error(error);
        showToast('Ошибка публикации: ' + (error.message || ''));
      } finally {
        publishBtn.disabled = false;
        publishBtn.textContent = 'Опубликовать';
        hideLoader(createModal);
      }
      return;
    }

    // ПОСТ
    if (!selectedImage && selectedFiles.length === 0) {
      uploadInfo.textContent = 'Добавь фото или файл';
      uploadInfo.classList.add('error');
      return;
    }

    publishBtn.disabled = true;
    publishBtn.textContent = 'Публикация...';
    showLoader(createModal);

    try {
      const { data: postData, error: postError } = await supabase.from('posts')
        .insert({ user_id: currentUser.id, caption, image_url: 'placeholder' })
        .select().single();
      if (postError) throw postError;

      const filesToSave = [];
      if (selectedImage) {
        const ext = selectedImage.name.split('.').pop();
        const filePath = `${currentUser.id}/${postData.id}/image_${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from('posts').upload(filePath, selectedImage);
        if (error) throw error;
        const { data: urlData } = supabase.storage.from('posts').getPublicUrl(filePath);
        filesToSave.push({
          post_id: postData.id, file_url: urlData.publicUrl,
          file_name: selectedImage.name, file_type: 'image',
          file_size: selectedImage.size, mime_type: selectedImage.type, sort_order: 0
        });
      }

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const ext = file.name.split('.').pop();
        const filePath = `${currentUser.id}/${postData.id}/file_${Date.now()}_${i}.${ext}`;
        const { error } = await supabase.storage.from('posts').upload(filePath, file);
        if (error) throw error;
        const { data: urlData } = supabase.storage.from('posts').getPublicUrl(filePath);
        filesToSave.push({
          post_id: postData.id, file_url: urlData.publicUrl,
          file_name: file.name, file_type: 'file',
          file_size: file.size, mime_type: file.type, sort_order: i + 1
        });
      }

      if (filesToSave.length > 0) {
        const { error } = await supabase.from('post_files').insert(filesToSave);
        if (error) throw error;
      }

      const imageFile = filesToSave.find(f => f.file_type === 'image');
      await supabase.from('posts').update({
        image_url: imageFile ? imageFile.file_url : (filesToSave[0]?.file_url || '')
      }).eq('id', postData.id);

      resetUpload();
      createModal.classList.remove('open');
      showToast('Пост опубликован');
    } catch (error) {
      showToast('Ошибка публикации');
    } finally {
      publishBtn.disabled = false;
      publishBtn.textContent = 'Опубликовать';
      hideLoader(createModal);
    }
  });
  updatePublishButton();

  // ============================================
  // ПРОЕКТЫ: КАРТОЧКА, ПРОСМОТР, ЗАПУСК
  // ============================================
  const PROJECT_LANGS = {
    javascript: 'JavaScript', typescript: 'TypeScript', python: 'Python', html: 'HTML',
    css: 'CSS', java: 'Java', csharp: 'C#', cpp: 'C++', go: 'Go', rust: 'Rust',
    php: 'PHP', ruby: 'Ruby', swift: 'Swift', kotlin: 'Kotlin', sql: 'SQL',
    bash: 'Bash', json: 'JSON'
  };
  const RUNNABLE = ['javascript', 'html', 'css', 'python', 'json'];

  function langLabel(lang) {
    return PROJECT_LANGS[lang] || String(lang || 'code').toUpperCase();
  }

  async function loadProject(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Не удалось загрузить проект');
    const data = await res.json();
    return {
      title: data.title || 'Без названия',
      language: data.language || 'javascript',
      code: data.code || ''
    };
  }

  // подсветка для каждого языка: имена highlight.js + догрузка модулей по требованию
  const HLJS_ALIASES = {
    javascript: 'javascript', typescript: 'typescript', python: 'python', html: 'xml',
    css: 'css', java: 'java', csharp: 'csharp', cpp: 'cpp', go: 'go', rust: 'rust',
    php: 'php', ruby: 'ruby', swift: 'swift', kotlin: 'kotlin', sql: 'sql',
    bash: 'bash', json: 'json'
  };
  const HLJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/languages/';
  const hljsLoading = new Map();

  function loadHljsLanguage(name) {
    if (!window.hljs) return Promise.resolve(false);
    if (window.hljs.getLanguage(name)) return Promise.resolve(true);
    if (hljsLoading.has(name)) return hljsLoading.get(name);
    const promise = new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = HLJS_CDN + name + '.min.js';
      script.onload = () => resolve(!!window.hljs.getLanguage(name));
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
    hljsLoading.set(name, promise);
    return promise;
  }

  async function highlightInto(el, code, language) {
    el.textContent = code;
    const name = HLJS_ALIASES[language] || language || 'plaintext';
    if (!window.hljs) {
      await new Promise((resolve) => {
        if (window.hljs) return resolve();
        window.addEventListener('load', resolve, { once: true });
        setTimeout(resolve, 4000);
      });
    }
    if (!window.hljs) return;
    await loadHljsLanguage(name);
    try {
      el.innerHTML = window.hljs.highlight(code, { language: name, ignoreIllegals: true }).value;
    } catch (e) {
      el.textContent = code;
    }
  }

  async function initProjectCard(card) {
    card.classList.add('loading');
    try {
      const project = await loadProject(card.dataset.projectUrl);
      card.classList.remove('loading');
      card.querySelector('.project-name').textContent = project.title;
      card.querySelector('.lang-badge').textContent = langLabel(project.language);
      highlightInto(
        card.querySelector('.project-card-code code'),
        project.code.split('\n').slice(0, 14).join('\n'),
        project.language
      );
      // Запуск прямо из ленты: окно вывода живёт в карточке
      const runBtn = card.querySelector('.project-run-btn');
      const consoleBtn = card.querySelector('.project-console-btn');
      const term = card.querySelector('.project-terminal');
      const out = card.querySelector('.project-card-output');
      bindConsoleToggle(term, consoleBtn);
      if (runBtn && term && out) {
        const canRun = RUNNABLE.includes(project.language);
        if (!canRun) {
          runBtn.disabled = true;
          runBtn.title = `Запуск для ${langLabel(project.language)} недоступен`;
        }
        runBtn.addEventListener('click', (event) => {
          event.stopPropagation();
          if (!canRun) return;
          setConsoleOpen(term, consoleBtn, true);
          runProjectCode(project.language, project.code, out);
        });
        term.querySelector('.terminal-clear').addEventListener('click', (event) => {
          event.stopPropagation();
          out.innerHTML = '';
        });
      }

      card.addEventListener('click', (event) => {
        // кнопка запуска и окно вывода живут отдельно от открытия проекта
        if (event.target.closest('.project-run-btn, .terminal, .terminal-head, .terminal-clear')) return;
        openProjectModal(project);
      });
      card.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openProjectModal(project);
        }
      });
    } catch (error) {
      card.classList.remove('loading');
      card.querySelector('.project-name').textContent = 'Проект';
      card.querySelector('.project-card-code code').textContent = '// Не удалось загрузить код';
    }
  }

  // ============================================
  // КОНСОЛЬ: ОТДЕЛЬНАЯ КНОПКА ПОКАЗАТЬ/СКРЫТЬ
  // ============================================
  function consoleHeadMarkup() {
    return '<div class="terminal-head" role="button" tabindex="0"><i class="bi bi-terminal"></i> Вывод<i class="bi bi-chevron-down terminal-chevron"></i><button type="button" class="terminal-clear" aria-label="Очистить"><i class="bi bi-trash3"></i></button></div><div class="terminal-body"></div>';
  }

  function buildConsole(extraClass) {
    const term = document.createElement('div');
    term.className = 'terminal' + (extraClass ? ' ' + extraClass : '');
    term.innerHTML = consoleHeadMarkup();
    term.hidden = true;
    return term;
  }

  function setConsoleOpen(term, btn, open) {
    if (!term) return;
    term.hidden = !open;
    if (open) term.classList.remove('collapsed');
    if (btn) {
      btn.setAttribute('aria-pressed', open ? 'true' : 'false');
      const label = btn.querySelector('span');
      if (label) label.textContent = open ? 'Скрыть' : 'Консоль';
    }
    const card = term.closest('.project-card');
    if (card) card.classList.toggle('has-output', open);
  }

  function bindConsoleToggle(term, btn) {
    if (!term || !btn || btn.dataset.consoleBound) return;
    btn.dataset.consoleBound = '1';
    btn.addEventListener('click', (event) => {
      event.stopPropagation();
      setConsoleOpen(term, btn, term.hidden);
    });
  }

  function terminalLine(out, text, kind = 'log') {
    const line = document.createElement('div');
    line.className = 'terminal-line' + (kind !== 'log' ? ' ' + kind : '');
    line.textContent = text;
    const nearBottom = out.scrollHeight - out.scrollTop - out.clientHeight < 40;
    out.appendChild(line);
    if (nearBottom) out.scrollTop = out.scrollHeight;
  }

  // Мост console из песочницы в окно вывода
  const runFrames = new Map();
  window.addEventListener('message', (event) => {
    const job = runFrames.get(event.source);
    if (!job || !event.data || !event.data.__codify) return;
    terminalLine(job.out, event.data.text, event.data.type);
  });

  const CONSOLE_BRIDGE = `
<script>
  (function () {
    var send = function (type, text) { parent.postMessage({ __codify: true, type: type, text: text }, '*'); };
    var toText = function (list) {
      return [].map.call(list, function (v) {
        if (typeof v === 'object' && v !== null) { try { return JSON.stringify(v); } catch (e) { return String(v); } }
        return String(v);
      }).join(' ');
    };
    console.log = function () { send('log', toText(arguments)); };
    console.info = console.log;
    console.debug = console.log;
    console.warn = function () { send('warn', toText(arguments)); };
    console.error = function () { send('error', toText(arguments)); };
    window.addEventListener('error', function (e) { send('error', e.message); });
    window.addEventListener('unhandledrejection', function (e) {
      send('error', 'Promise: ' + ((e.reason && e.reason.message) || e.reason));
    });
  })();
<\/script>`;

  // Код передаём в песочницу через base64: разметка из строк не ломает страницу
  function toBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    bytes.forEach(byte => { binary += String.fromCharCode(byte); });
    return btoa(binary);
  }

  const CSS_DEMO = '<div class="demo"><h1>Заголовок</h1><p>Пример текста, чтобы увидеть твой CSS.</p><button>Кнопка</button></div>';

  function runWeb(kind, code, out, showPreview) {
    let html;
    if (kind === 'html') {
      html = `<!doctype html><meta charset="utf-8">${CONSOLE_BRIDGE}<body>${code}`;
    } else if (kind === 'css') {
      html = `<!doctype html><meta charset="utf-8"><style>body{margin:16px;font-family:system-ui,sans-serif}${code}</style><body>${CSS_DEMO}`;
    } else {
      html = `<!doctype html><meta charset="utf-8">${CONSOLE_BRIDGE}<body></body><script>try { new Function(new TextDecoder().decode(Uint8Array.from(atob('${toBase64(code)}'), function (c) { return c.charCodeAt(0); })))(); } catch (e) { console.error((e && e.message) || e); }<\/script>`;
    }

    const frame = document.createElement('iframe');
    frame.className = 'run-frame';
    frame.setAttribute('sandbox', 'allow-scripts allow-modals');

    let preview = out.querySelector('.run-preview');
    if (!preview) {
      preview = document.createElement('div');
      preview.className = 'run-preview';
      out.prepend(preview);
    }
    const oldFrame = preview.querySelector('iframe');
    if (oldFrame && oldFrame.contentWindow) runFrames.delete(oldFrame.contentWindow);
    preview.innerHTML = '';
    preview.hidden = !showPreview;
    preview.appendChild(frame);

    runFrames.set(frame.contentWindow, { out });
    frame.srcdoc = html;
  }

  function runJson(code, out) {
    try {
      const data = JSON.parse(code);
      terminalLine(out, 'JSON корректен', 'log');
      terminalLine(out, JSON.stringify(data, null, 2));
    } catch (error) {
      terminalLine(out, (error && error.message) || String(error), 'error');
    }
  }

  let pyodidePromise = null;
  function loadPython() {
    if (pyodidePromise) return pyodidePromise;
    const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/';
    pyodidePromise = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = PYODIDE_URL + 'pyodide.js';
      script.onload = () => window.loadPyodide({ indexURL: PYODIDE_URL }).then(resolve, reject);
      script.onerror = () => reject(new Error('Не удалось загрузить Python с CDN'));
      document.head.appendChild(script);
    });
    return pyodidePromise;
  }

  async function runPython(code, out) {
    terminalLine(out, 'Загружаю Python (первый раз ~10 МБ)...', 'muted');
    const py = await loadPython();
    py.setStdout({ batched: (text) => terminalLine(out, text) });
    py.setStderr({ batched: (text) => terminalLine(out, text, 'error') });
    try {
      await py.runPythonAsync(code);
    } catch (error) {
      terminalLine(out, (error && error.message) || String(error), 'error');
    }
  }

  async function runProjectCode(language, code, out) {
    const term = out.closest('.terminal');
    if (term) term.classList.remove('collapsed');
    out.innerHTML = '';
    terminalLine(out, '$ run ' + (LANG_FILES[language] || 'main.txt'), 'muted');
    const drawsOnPage = /document\.|canvas|createElement|innerHTML|querySelector|addEventListener/.test(code);
    try {
      if (language === 'html') runWeb('html', code, out, true);
      else if (language === 'javascript') runWeb('javascript', code, out, drawsOnPage);
      else if (language === 'css') runWeb('css', code, out, true);
      else if (language === 'python') await runPython(code, out);
      else if (language === 'json') runJson(code, out);
      else terminalLine(out, `Запуск для ${langLabel(language)} пока недоступен. Код виден и копируется.`, 'warn');
    } catch (error) {
      terminalLine(out, (error && error.message) || String(error), 'error');
    }
  }

  const projectModal = document.getElementById('project-modal');
  let currentProject = null;

  function openProjectModal(project) {
    currentProject = project;
    document.getElementById('pv-title').textContent = project.title;
    document.getElementById('pv-lang').textContent = langLabel(project.language);
    highlightInto(document.getElementById('pv-code'), project.code, project.language);
    setConsoleOpen(pvTerminal, pvConsoleBtn, true);
    const out = document.getElementById('pv-output');
    out.innerHTML = '';
    terminalLine(out, RUNNABLE.includes(project.language)
      ? 'Готово к запуску.'
      : `Запуск для ${langLabel(project.language)} недоступен.`, 'muted');
    projectModal.classList.add('open');
  }

  document.getElementById('pv-run').addEventListener('click', () => {
    if (!currentProject) return;
    runProjectCode(currentProject.language, currentProject.code, document.getElementById('pv-output'));
  });
  document.getElementById('pv-copy').addEventListener('click', async () => {
    if (!currentProject) return;
    try {
      await navigator.clipboard.writeText(currentProject.code);
      showToast('Код скопирован');
    } catch (error) {
      showToast('Не удалось скопировать');
    }
  });
  document.getElementById('pv-close').addEventListener('click', () => projectModal.classList.remove('open'));

  // консоль в окне просмотра проекта: своя кнопка, можно скрыть
  const pvTerminal = document.getElementById('pv-terminal');
  const pvConsoleBtn = document.getElementById('pv-console');
  bindConsoleToggle(pvTerminal, pvConsoleBtn);

  // ============================================
  // ВЫВОД: РАЗВЕРНУТЬ И НА ВЕСЬ ЭКРАН
  // ============================================
  function enhanceTerminal(term) {
    if (!term || term.querySelector('.terminal-expand')) return;
    const head = term.querySelector('.terminal-head');
    if (!head) return;
    const clear = head.querySelector('.terminal-clear');

    const expand = document.createElement('button');
    expand.type = 'button';
    expand.className = 'terminal-icon terminal-expand';
    expand.setAttribute('aria-label', 'Увеличить вывод');
    expand.innerHTML = '<i class="bi bi-arrows-expand"></i>';
    expand.addEventListener('click', (event) => {
      event.stopPropagation();
      term.classList.toggle('is-expanded');
    });

    const full = document.createElement('button');
    full.type = 'button';
    full.className = 'terminal-icon terminal-full';
    full.setAttribute('aria-label', 'Вывод на весь экран');
    full.innerHTML = '<i class="bi bi-arrows-fullscreen"></i>';
    full.addEventListener('click', (event) => {
      event.stopPropagation();
      const open = term.classList.toggle('is-fullscreen');
      document.body.classList.toggle('terminal-fullscreen-open', open);
      full.innerHTML = open ? '<i class="bi bi-fullscreen-exit"></i>' : '<i class="bi bi-arrows-fullscreen"></i>';
    });

    head.insertBefore(expand, clear || null);
    head.insertBefore(full, clear || null);
  }
  document.querySelectorAll('.terminal').forEach(enhanceTerminal);
  document.getElementById('pv-clear').addEventListener('click', () => {
    document.getElementById('pv-output').innerHTML = '';
  });

  // ============================================
  // ОКНО ВЫВОДА: РАЗВОРАЧИВАЕТСЯ ВНИЗ И СКРЫВАЕТСЯ ВВЕРХ
  // ============================================
  document.addEventListener('click', (event) => {
    const head = event.target.closest('.terminal-head');
    if (!head || event.target.closest('.terminal-clear, .terminal-icon')) return;
    const term = head.closest('.terminal');
    if (term) term.classList.toggle('collapsed');
  });
  document.addEventListener('keydown', (event) => {
    const head = document.activeElement;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    if (!head || !head.classList || !head.classList.contains('terminal-head')) return;
    event.preventDefault();
    const term = head.closest('.terminal');
    if (term) term.classList.toggle('collapsed');
  });

  // ============================================
  // HTML-ФАЙЛЫ ИЗ ПОСТА: ЗАПУСК В ОКНЕ ВЫВОДА
  // ============================================
  function initFileRuns(article) {
    article.querySelectorAll('.file-console-btn').forEach((btn) => {
      btn.addEventListener('click', (event) => {
        event.stopPropagation();
        const wrap = btn.closest('.post-file-wrap');
        if (!wrap) return;
        let term = wrap.querySelector('.terminal');
        if (!term) {
          term = buildConsole('post-file-terminal');
          wrap.appendChild(term);
          enhanceTerminal(term);
          terminalLine(term.querySelector('.terminal-body'), 'Консоль пуста. Нажми «Запустить», чтобы увидеть вывод страницы.', 'muted');
        }
        setConsoleOpen(term, btn, term.hidden);
      });
    });

    article.querySelectorAll('.file-run-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const wrap = btn.closest('.post-file-wrap');
        if (!wrap) return;
        let term = wrap.querySelector('.terminal');
        if (!term) {
          term = buildConsole('post-file-terminal');
          wrap.appendChild(term);
          enhanceTerminal(term);
        }
        setConsoleOpen(term, wrap.querySelector('.file-console-btn'), true);
        const out = term.querySelector('.terminal-body');
        out.innerHTML = '';
        terminalLine(out, '$ run ' + (btn.dataset.fileUrl.split('/').pop() || 'index.html'), 'muted');
        try {
          const res = await fetch(btn.dataset.fileUrl);
          if (!res.ok) throw new Error('Не удалось загрузить файл');
          const code = await res.text();
          runWeb('html', code, out, true);
        } catch (error) {
          terminalLine(out, (error && error.message) || 'Ошибка', 'error');
        }
      });
    });
  }

  // ============================================
  // ДИНАМИЧЕСКИЕ ОКНА ВЫВОДА: РАБОТАЮТ ТОЛЬКО НА ЭКРАНЕ
  // ============================================
  function pausePreviews(root) {
    root.querySelectorAll('.run-preview').forEach((preview) => {
      const frame = preview.querySelector('iframe');
      if (!frame || !frame.srcdoc) return;
      preview.dataset.pausedSrcdoc = frame.srcdoc;
      if (frame.contentWindow) runFrames.delete(frame.contentWindow);
      // держим прежнюю высоту, иначе пост схлопывается и лента дёргается
      if (!preview.style.height) preview.style.height = preview.offsetHeight + 'px';
      frame.remove();
    });
  }

  function resumePreviews(root) {
    root.querySelectorAll('.run-preview').forEach((preview) => {
      if (preview.querySelector('iframe') || !preview.dataset.pausedSrcdoc) return;
      preview.style.height = '';
      const frame = document.createElement('iframe');
      frame.className = 'run-frame';
      frame.setAttribute('sandbox', 'allow-scripts allow-modals');
      preview.appendChild(frame);
      const out = preview.closest('.terminal-body');
      if (out) runFrames.set(frame.contentWindow, { out });
      frame.srcdoc = preview.dataset.pausedSrcdoc;
    });
  }

  const supportsObserver = 'IntersectionObserver' in window;

  // карточка проекта читает JSON только когда до неё доскроллили
  const projectLoader = supportsObserver ? new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const card = entry.target;
      projectLoader.unobserve(card);
      if (!card.dataset.loaded) {
        card.dataset.loaded = '1';
        initProjectCard(card);
      }
    });
  }, { rootMargin: '400px 0px' }) : null;

  function observeProjectCard(card) {
    if (!projectLoader) { initProjectCard(card); return; }
    projectLoader.observe(card);
  }

  // страховка: если браузер не прислал наблюдателю кадр (фоновая вкладка),
  // загружаем карточки, которые уже на экране
  function loadVisibleProjectCards() {
    document.querySelectorAll('.project-card').forEach((card) => {
      if (card.dataset.loaded) return;
      const rect = card.getBoundingClientRect();
      if (rect.top > innerHeight + 800 || rect.bottom < -800) return;
      card.dataset.loaded = '1';
      initProjectCard(card);
    });
  }
  window.addEventListener('load', () => setTimeout(loadVisibleProjectCards, 900));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') loadVisibleProjectCards();
  });
  setTimeout(loadVisibleProjectCards, 1500);

  // вывод внутри поста пауза, когда пост ушёл с экрана
  const postWatcher = supportsObserver ? new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) resumePreviews(entry.target);
      else pausePreviews(entry.target);
    });
  }, { rootMargin: '400px 0px' }) : null;

  function watchPost(article) {
    if (postWatcher) postWatcher.observe(article);
  }

  // ============================================
  // ИИ: «ПРИДУМАТЬ ЧТО-ТО НОВОЕ»
  // ============================================
  const aiBtn = document.getElementById('ai-generate-btn');

  function aiPrompt(language) {
    return [
      'Придумай короткий визуально эффектный демо-проект на языке ' + langLabel(language) + '.',
      'Требования: 25–60 строк, без внешних библиотек, без сети и без файлов; код самодостаточный.',
      'Пусть код удивляет: генеративная графика, ASCII-арт, математика, анимация, трюки со стандартной библиотекой.',
      'Для HTML — один файл с inline CSS и JS. Для CSS — только CSS.',
      'Ответ строго JSON: { "title": "короткое название на русском", "code": "полный код с переносами \\n" }. Без markdown и пояснений.'
    ].join(' ');
  }

  function parseAiJson(text) {
    if (!text) return null;
    const cleaned = String(text).replace(/```[a-z]*/gi, '').replace(/```/g, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start === -1 || end === -1) return null;
    try {
      const data = JSON.parse(cleaned.slice(start, end + 1));
      if (!data || typeof data.code !== 'string' || !data.code.trim()) return null;
      return { title: String(data.title || 'Идея ИИ').slice(0, 60), code: data.code };
    } catch (e) {
      return null;
    }
  }

  // Определяем сервис по виду ключа, чтобы хватило одной строки apiKey.
  const AI_PROVIDERS = [
    { test: /^gsk_/, endpoint: 'https://api.groq.com/openai/v1/chat/completions', model: 'llama-3.3-70b-versatile' },
    { test: /^sk-or-/, endpoint: 'https://openrouter.ai/api/v1/chat/completions', model: 'meta-llama/llama-3.3-70b-instruct' },
    { test: /^xai-/, endpoint: 'https://api.x.ai/v1/chat/completions', model: 'grok-3-mini' },
    { test: /^AIza/, endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: 'gemini-2.0-flash' }
  ];

  function resolveAiConfig() {
    const raw = window.AI_CONFIG || {};
    const apiKey = String(raw.apiKey || '').trim();
    if (!apiKey) return null;
    const known = AI_PROVIDERS.find((provider) => provider.test.test(apiKey));
    const endpoint = String(raw.endpoint || (known && known.endpoint) || '').trim();
    if (!endpoint) return null;
    return {
      endpoint: endpoint,
      apiKey: apiKey,
      model: String(raw.model || (known && known.model) || '').trim()
    };
  }

  // Запасной путь: ключ вписан прямо в supabase.js (window.AI_CONFIG).
  // Основной путь — прокси Supabase (window.AI_PROXY_URL), там ключ скрыт.
  async function requestAiDirect(language, config) {
    const res = await fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + config.apiKey
      },
      body: JSON.stringify({
        model: config.model,
        temperature: 0.9,
        messages: [
          { role: 'system', content: 'Ты придумываешь короткие эффектные демо-проекты для соцсети разработчиков. Отвечай только JSON без markdown.' },
          { role: 'user', content: aiPrompt(language) }
        ]
      })
    });
    if (!res.ok) throw new Error('ИИ ответил ' + res.status);
    const data = await res.json();
    const text = (data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || '';
    return parseAiJson(text);
  }

  async function requestAiIdea(language) {
    const config = resolveAiConfig();
    if (config) return requestAiDirect(language, config);

    const proxy = String(window.AI_PROXY_URL || '').trim();
    if (!proxy) return null;

    const publicKey = String(window.SUPABASE_PUBLIC_KEY || '');
    const res = await fetch(proxy, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: publicKey,
        Authorization: 'Bearer ' + publicKey
      },
      body: JSON.stringify({ language: language })
    });
    if (!res.ok) throw new Error('ИИ ответил ' + res.status);
    const idea = await res.json();
    if (!idea || typeof idea.code !== 'string' || !idea.code.trim()) return null;
    return { title: String(idea.title || 'Идея ИИ').slice(0, 60), code: idea.code };
  }

  const IDEA_BANK = {
    javascript: [
      () => ({
        title: 'Живое созвездие',
        code: [
          "const canvas = document.createElement('canvas');",
          "canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;background:#05060a';",
          "document.body.appendChild(canvas);",
          "const ctx = canvas.getContext('2d');",
          "let w = 0, h = 0;",
          "function resize() { w = canvas.width = innerWidth; h = canvas.height = innerHeight; }",
          "resize();",
          "addEventListener('resize', resize);",
          "const N = 90;",
          "const pts = Array.from({ length: N }, () => ({",
          "  x: Math.random() * w, y: Math.random() * h,",
          "  vx: (Math.random() - 0.5) * 0.7, vy: (Math.random() - 0.5) * 0.7,",
          "  r: Math.random() * 1.6 + 0.6",
          "}));",
          "function frame() {",
          "  ctx.fillStyle = 'rgba(5,6,10,0.35)';",
          "  ctx.fillRect(0, 0, w, h);",
          "  for (const p of pts) {",
          "    p.x += p.vx; p.y += p.vy;",
          "    if (p.x < 0 || p.x > w) p.vx *= -1;",
          "    if (p.y < 0 || p.y > h) p.vy *= -1;",
          "    ctx.beginPath();",
          "    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);",
          "    ctx.fillStyle = 'rgba(130,205,255,0.9)';",
          "    ctx.fill();",
          "  }",
          "  for (let i = 0; i < N; i++) {",
          "    for (let j = i + 1; j < N; j++) {",
          "      const a = pts[i], b = pts[j];",
          "      const d = Math.hypot(a.x - b.x, a.y - b.y);",
          "      if (d > 110) continue;",
          "      ctx.strokeStyle = 'rgba(130,205,255,' + (1 - d / 110) * 0.35 + ')';",
          "      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();",
          "    }",
          "  }",
          "  requestAnimationFrame(frame);",
          "}",
          "frame();",
          "console.log('Созвездие живо: ' + N + ' точек');"
        ].join('\n')
      }),
      () => ({
        title: 'Пульс-сетка',
        code: [
          "const canvas = document.createElement('canvas');",
          "canvas.style.cssText = 'position:fixed;inset:0;background:#0b0d12;width:100%;height:100%';",
          "document.body.appendChild(canvas);",
          "const g = canvas.getContext('2d');",
          "const GAP = 26;",
          "let W = 0, H = 0, t = 0, mx = -999, my = -999;",
          "function size() { W = canvas.width = innerWidth; H = canvas.height = innerHeight; }",
          "size();",
          "addEventListener('resize', size);",
          "addEventListener('mousemove', (e) => { mx = e.clientX; my = e.clientY; });",
          "(function loop() {",
          "  t += 0.03;",
          "  g.fillStyle = '#0b0d12';",
          "  g.fillRect(0, 0, W, H);",
          "  for (let gx = GAP; gx < W; gx += GAP) {",
          "    for (let gy = GAP; gy < H; gy += GAP) {",
          "      const d = Math.hypot(gx - mx, gy - my);",
          "      const near = Math.max(0, 1 - d / 150);",
          "      const r = 1.3 + Math.sin(t + gx * 0.02 + gy * 0.02) * 0.9 + near * 4;",
          "      g.beginPath();",
          "      g.arc(gx, gy, Math.max(0.6, r), 0, Math.PI * 2);",
          "      g.fillStyle = 'rgba(140,220,255,' + (0.2 + near * 0.7) + ')';",
          "      g.fill();",
          "    }",
          "  }",
          "  requestAnimationFrame(loop);",
          "})();",
          "console.log('Сетка ожила, двигай мышкой');"
        ].join('\n')
      })
    ],
    python: [
      () => ({
        title: 'Спираль простых чисел',
        code: [
          'import math',
          '',
          'SIZE = 25',
          '',
          'def is_prime(n):',
          '    if n < 2:',
          '        return False',
          '    for i in range(2, int(math.sqrt(n)) + 1):',
          '        if n % i == 0:',
          '            return False',
          '    return True',
          '',
          'grid = [[" "] * SIZE for _ in range(SIZE)]',
          'x = y = SIZE // 2',
          'n = 1',
          'step = 1',
          'd = 0',
          'dirs = [(1, 0), (0, -1), (-1, 0), (0, 1)]',
          '',
          'while n < SIZE * SIZE:',
          '    for _ in range(2):',
          '        dx, dy = dirs[d % 4]',
          '        for _ in range(step):',
          '            n += 1',
          '            x += dx',
          '            y += dy',
          '            if 0 <= x < SIZE and 0 <= y < SIZE:',
          '                grid[y][x] = "#" if is_prime(n) else "."',
          '        d += 1',
          '    step += 1',
          '',
          'for row in grid:',
          '    print(" ".join(row))',
          '',
          'print("Простых чисел на спирали:", sum(row.count("#") for row in grid))'
        ].join('\n')
      }),
      () => ({
        title: 'Мандала из символов',
        code: [
          'import math',
          '',
          'W, H = 61, 31',
          'cx, cy = (W - 1) / 2, (H - 1) / 2',
          'chars = " .:-=+*#%@"',
          '',
          'for row in range(H):',
          '    line = ""',
          '    for col in range(W):',
          '        dx = (col - cx) / (W / 2)',
          '        dy = (row - cy) / (H / 2) * 2',
          '        r = math.hypot(dx, dy)',
          '        a = math.atan2(dy, dx)',
          '        v = math.sin(r * 14 - 1.2) * math.cos(a * 6 + r * 4)',
          '        v = (v + 1) / 2',
          '        line += chars[min(len(chars) - 1, int(v * len(chars)))]',
          '    print(line)',
          '',
          'print("Мандала построена", W, "x", H)'
        ].join('\n')
      })
    ],
    html: [
      () => ({
        title: 'Живая сетка',
        code: [
          '<!doctype html>',
          '<html lang="ru">',
          '<head>',
          '<meta charset="utf-8">',
          '<style>',
          '  body { margin: 0; min-height: 100vh; display: grid; place-content: center;',
          '         background: radial-gradient(circle at 50% 40%, #10131a, #05060a); }',
          '  .grid { display: grid; grid-template-columns: repeat(14, 16px); gap: 8px; }',
          '  .cell { width: 16px; height: 16px; border-radius: 50%; background: #1d2433;',
          '          transition: background .25s, transform .25s; }',
          '  .cell.on { background: #7fd4ff; transform: scale(1.5); box-shadow: 0 0 14px #7fd4ff; }',
          '</style>',
          '</head>',
          '<body>',
          '<div class="grid" id="grid"></div>',
          '<script>',
          '  const grid = document.getElementById("grid");',
          '  for (let i = 0; i < 140; i++) {',
          '    const cell = document.createElement("div");',
          '    cell.className = "cell";',
          '    grid.appendChild(cell);',
          '  }',
          '  const cells = Array.from(grid.children);',
          '  let tick = 0;',
          '  setInterval(() => {',
          '    tick++;',
          '    cells.forEach((cell, i) => {',
          '      const col = i % 14, row = Math.floor(i / 14);',
          '      const wave = Math.sin(col * 0.6 + tick * 0.25) + Math.cos(row * 0.5 - tick * 0.2);',
          '      cell.classList.toggle("on", wave > 1.2);',
          '    });',
          '  }, 160);',
          '  console.log("Сетка ожила");',
          '<\/script>',
          '</body>',
          '</html>'
        ].join('\n')
      }),
      () => ({
        title: 'Глитч-заголовок',
        code: [
          '<style>',
          '  body { margin: 0; height: 100vh; display: grid; place-items: center;',
          '         background: #05060a; font-family: system-ui, sans-serif; }',
          '  .glitch { position: relative; font-size: 44px; font-weight: 800;',
          '            color: #fff; letter-spacing: -1px; }',
          '  .glitch::before, .glitch::after { content: attr(data-text); position: absolute; inset: 0; }',
          '  .glitch::before { color: #ff2e6e; animation: g1 2.4s infinite; }',
          '  .glitch::after { color: #26f0ff; animation: g2 1.8s infinite; }',
          '  @keyframes g1 {',
          '    0%, 100% { transform: translate(0); opacity: 0; }',
          '    20% { transform: translate(-3px, 2px); opacity: .9; }',
          '    40% { transform: translate(2px, -2px); opacity: .6; }',
          '    60% { transform: translate(-2px, 1px); opacity: .8; }',
          '  }',
          '  @keyframes g2 {',
          '    0%, 100% { transform: translate(0); opacity: 0; }',
          '    30% { transform: translate(3px, -1px); opacity: .8; }',
          '    55% { transform: translate(-3px, 2px); opacity: .5; }',
          '    75% { transform: translate(1px, 2px); opacity: .7; }',
          '  }',
          '</style>',
          '<div class="glitch" data-text="CODIFY">CODIFY</div>',
          '<script>console.log("Глитч включён");<\/script>'
        ].join('\n')
      })
    ],
    css: [
      () => ({
        title: 'Неоновый поток',
        code: [
          'body {',
          '  margin: 16px;',
          '  font-family: system-ui, sans-serif;',
          '  background: #07080d;',
          '  color: #e8f1ff;',
          '}',
          'h1 {',
          '  font-size: 34px;',
          '  font-weight: 800;',
          '  letter-spacing: -1px;',
          '  margin: 0 0 10px;',
          '  background: linear-gradient(90deg, #26f0ff, #a855f7, #26f0ff);',
          '  background-size: 300% 100%;',
          '  -webkit-background-clip: text;',
          '  background-clip: text;',
          '  color: transparent;',
          '  animation: shift 6s linear infinite;',
          '}',
          'p { color: #9aa8bf; line-height: 1.6; max-width: 34ch; }',
          'button {',
          '  margin-top: 12px;',
          '  padding: 10px 18px;',
          '  border: 1px solid #2a3448;',
          '  border-radius: 999px;',
          '  background: #10151f;',
          '  color: #e8f1ff;',
          '  cursor: pointer;',
          '  transition: transform .2s, box-shadow .3s;',
          '}',
          'button:hover {',
          '  transform: translateY(-2px);',
          '  box-shadow: 0 0 24px rgba(38, 240, 255, .45);',
          '}',
          '@keyframes shift { to { background-position: 300% 0; } }'
        ].join('\n')
      }),
      () => ({
        title: 'Стеклянная карточка',
        code: [
          'body {',
          '  margin: 16px;',
          '  padding: 22px;',
          '  border-radius: 18px;',
          '  background: linear-gradient(140deg, #101a2c, #1b1030 60%, #05060a);',
          '  color: #fff;',
          '  font-family: system-ui, sans-serif;',
          '  box-shadow: 0 20px 60px rgba(0, 0, 0, .45);',
          '}',
          'h1 {',
          '  margin: 0 0 8px;',
          '  font-size: 28px;',
          '  letter-spacing: -0.5px;',
          '}',
          'p { color: rgba(255, 255, 255, .65); line-height: 1.6; }',
          'button {',
          '  padding: 10px 18px;',
          '  border: 1px solid rgba(255, 255, 255, .18);',
          '  border-radius: 12px;',
          '  background: rgba(255, 255, 255, .08);',
          '  color: #fff;',
          '  backdrop-filter: blur(8px);',
          '  cursor: pointer;',
          '  transition: background .25s, transform .2s;',
          '}',
          'button:hover { background: rgba(255, 255, 255, .18); transform: translateY(-1px); }'
        ].join('\n')
      })
    ],
    typescript: [
      () => ({
        title: 'Спираль в консоли',
        code: [
          'type Point = { x: number; y: number };',
          '',
          'function spiral(size: number): string {',
          '  const grid: string[][] = Array.from({ length: size }, () => Array(size).fill(" "));',
          '  const dirs: Point[] = [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 0, y: -1 }];',
          '  let x = Math.floor(size / 2);',
          '  let y = x;',
          '  let step = 1;',
          '  let n = 1;',
          '  let d = 0;',
          '  while (n < size * size) {',
          '    for (let twice = 0; twice < 2; twice++) {',
          '      const dir = dirs[d % 4];',
          '      for (let i = 0; i < step; i++) {',
          '        x += dir.x;',
          '        y += dir.y;',
          '        n++;',
          '        if (x >= 0 && x < size && y >= 0 && y < size) {',
          '          grid[y][x] = isPrime(n) ? "#" : ".";',
          '        }',
          '      }',
          '      d++;',
          '    }',
          '    step++;',
          '  }',
          '  return grid.map((row) => row.join(" ")).join("\\n");',
          '}',
          '',
          'function isPrime(n: number): boolean {',
          '  if (n < 2) return false;',
          '  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;',
          '  return true;',
          '}',
          '',
          'console.log(spiral(21));'
        ].join('\n')
      })
    ],
    java: [
      () => ({
        title: 'Фрактал Мандельброта в консоли',
        code: [
          'public class Mandelbrot {',
          '    public static void main(String[] args) {',
          '        int width = 72, height = 32;',
          '        String ramp = " .:-=+*#%@";',
          '        for (int row = 0; row < height; row++) {',
          '            StringBuilder line = new StringBuilder();',
          '            for (int col = 0; col < width; col++) {',
          '                double cr = -2.2 + 3.2 * col / width;',
          '                double ci = -1.2 + 2.4 * row / height;',
          '                double zr = 0, zi = 0;',
          '                int iter = 0;',
          '                while (zr * zr + zi * zi < 4 && iter < 60) {',
          '                    double t = zr * zr - zi * zi + cr;',
          '                    zi = 2 * zr * zi + ci;',
          '                    zr = t;',
          '                    iter++;',
          '                }',
          '                line.append(ramp.charAt(iter * ramp.length() / 60));',
          '            }',
          '            System.out.println(line);',
          '        }',
          '    }',
          '}'
        ].join('\n')
      })
    ],
    csharp: [
      () => ({
        title: 'Жизнь Конвея',
        code: [
          'using System;',
          '',
          'class Life {',
          '    static void Main() {',
          '        const int N = 32;',
          '        var grid = new bool[N, N];',
          '        var rnd = new Random(7);',
          '        for (int y = 0; y < N; y++)',
          '            for (int x = 0; x < N; x++)',
          '                grid[y, x] = rnd.NextDouble() > 0.7;',
          '',
          '        for (int gen = 0; gen < 24; gen++) {',
          '            var next = new bool[N, N];',
          '            for (int y = 0; y < N; y++)',
          '                for (int x = 0; x < N; x++) {',
          '                    int alive = 0;',
          '                    for (int dy = -1; dy <= 1; dy++)',
          '                        for (int dx = -1; dx <= 1; dx++)',
          '                            if ((dx != 0 || dy != 0) && grid[(y + dy + N) % N, (x + dx + N) % N]) alive++;',
          '                    next[y, x] = alive == 3 || (alive == 2 && grid[y, x]);',
          '                }',
          '            grid = next;',
          '            Console.WriteLine($"Поколение {gen + 1}");',
          '        }',
          '    }',
          '}'
        ].join('\n')
      })
    ],
    cpp: [
      () => ({
        title: 'Треугольник Серпинского',
        code: [
          '#include <iostream>',
          '#include <vector>',
          '',
          'int main() {',
          '    const int N = 32;',
          '    std::vector<std::vector<int>> grid(N, std::vector<int>(N * 2, 0));',
          '    grid[0][N - 1] = 1;',
          '    for (int y = 1; y < N; y++) {',
          '        for (int x = 1; x < N * 2 - 1; x++) {',
          '            grid[y][x] = grid[y - 1][x - 1] ^ grid[y - 1][x + 1];',
          '        }',
          '    }',
          '    for (int y = 0; y < N; y++) {',
          '        for (int x = 0; x < N * 2; x++)',
          '            std::cout << (grid[y][x] ? "*" : " ");',
          '        std::cout << "\\n";',
          '    }',
          '    return 0;',
          '}'
        ].join('\n')
      })
    ],
    go: [
      () => ({
        title: 'Мандельброт на горутинах',
        code: [
          'package main',
          '',
          'import (',
          '\t"fmt"',
          '\t"sync"',
          ')',
          '',
          'func main() {',
          '\tconst width, height = 72, 30',
          '\trows := make([]string, height)',
          '\tvar wg sync.WaitGroup',
          '\tfor y := 0; y < height; y++ {',
          '\t\twg.Add(1)',
          '\t\tgo func(y int) {',
          '\t\t\tdefer wg.Done()',
          '\t\t\tline := make([]byte, 0, width)',
          '\t\t\tfor x := 0; x < width; x++ {',
          '\t\t\t\tcr := -2.2 + 3.2*float64(x)/width',
          '\t\t\t\tci := -1.2 + 2.4*float64(y)/height',
          '\t\t\t\tzr, zi := 0.0, 0.0',
          '\t\t\t\titer := 0',
          '\t\t\t\tfor zr*zr+zi*zi < 4 && iter < 50 {',
          '\t\t\t\t\tzr, zi = zr*zr-zi*zi+cr, 2*zr*zi+ci',
          '\t\t\t\t\titer++',
          '\t\t\t\t}',
          '\t\t\t\tline = append(line, " .:-=+*#%@"[iter*10/50])',
          '\t\t\t}',
          '\t\t\trows[y] = string(line)',
          '\t\t}(y)',
          '\t}',
          '\twg.Wait()',
          '\tfor _, row := range rows {',
          '\t\tfmt.Println(row)',
          '\t}',
          '}'
        ].join('\n')
      })
    ],
    rust: [
      () => ({
        title: 'Снежинка Коха',
        code: [
          'fn koch(points: &[(f64, f64)], depth: u32) -> Vec<(f64, f64)> {',
          '    if depth == 0 {',
          '        return points.to_vec();',
          '    }',
          '    let mut out = Vec::new();',
          '    for pair in points.windows(2) {',
          '        let (x1, y1) = pair[0];',
          '        let (x2, y2) = pair[1];',
          '        let (dx, dy) = ((x2 - x1) / 3.0, (y2 - y1) / 3.0);',
          '        let a = (x1, y1);',
          '        let b = (x1 + dx, y1 + dy);',
          '        let c = (x1 + dx * 1.5 - dy * 0.866, y1 + dy * 1.5 + dx * 0.866);',
          '        let d = (x1 + dx * 2.0, y1 + dy * 2.0);',
          '        out.extend([a, b, c, d, (x2, y2)]);',
          '    }',
          '    out',
          '}',
          '',
          'fn main() {',
          '    let start = vec![(0.0, 0.0), (0.0, 1.0), (0.866, 0.5), (0.0, 0.0)];',
          '    let curve = koch(&start, 4);',
          '    for (x, y) in curve.iter().take(12) {',
          '        println!("{:.4} {:.4}", x, y);',
          '    }',
          '    println!("Точек в снежинке: {}", curve.len());',
          '}'
        ].join('\n')
      })
    ],
    php: [
      () => ({
        title: 'Дерево из символов',
        code: [
          '<?php',
          '',
          'function branch(int $level, int $width, int $spaces): void {',
          '    if ($level === 0) {',
          '        echo str_repeat(" ", $spaces) . "*\\n";',
          '        return;',
          '    }',
          '    branch($level - 1, $width - 1, $spaces);',
          '    echo str_repeat(" ", $spaces) . str_repeat("#", $width) . "\\n";',
          '    branch($level - 1, $width - 1, $spaces + 1);',
          '}',
          '',
          'for ($i = 1; $i <= 9; $i++) {',
          '    echo str_repeat(" ", 9 - $i) . str_repeat("#", $i * 2 - 1) . "\\n";',
          '}',
          '',
          'branch(4, 3, 8);',
          'echo "\\nГотово\\n";'
        ].join('\n')
      })
    ],
    ruby: [
      () => ({
        title: 'L-система',
        code: [
          'def expand(axiom, rules, depth)',
          '  depth.times do',
          '    axiom = axiom.chars.map { |c| rules[c] || c }.join',
          '  end',
          '  axiom',
          'end',
          '',
          'path = expand("F", { "F" => "F+F-F-F+F" }, 3)',
          'x = 40',
          'y = 10',
          'angle = 0',
          'path.each_char do |c|',
          '  case c',
          '  when "F"',
          '    x += Math.cos(angle).round',
          '    y += Math.sin(angle).round',
          '  when "+" then angle += Math::PI / 2',
          '  when "-" then angle -= Math::PI / 2',
          '  end',
          'end',
          '',
          'puts "Длина кривой: #{path.count("F")}"',
          'puts "Конец: #{x}, #{y}"'
        ].join('\n')
      })
    ],
    swift: [
      () => ({
        title: 'Шум Перлина',
        code: [
          'import Foundation',
          '',
          'func fade(_ t: Double) -> Double { t * t * t * (t * (t * 6 - 15) + 10) }',
          'func lerp(_ a: Double, _ b: Double, _ t: Double) -> Double { a + (b - a) * t }',
          '',
          'func hash(_ x: Int, _ y: Int) -> Double {',
          '    var h = x &* 374761393 &+ y &* 668265263',
          '    h = (h ^ (h >> 13)) &* 1274126177',
          '    return Double(abs(h % 1000)) / 1000',
          '}',
          '',
          'func noise(_ x: Double, _ y: Double) -> Double {',
          '    let xi = Int(floor(x)), yi = Int(floor(y))',
          '    let xf = x - Double(xi), yf = y - Double(yi)',
          '    let u = fade(xf), v = fade(yf)',
          '    let a = lerp(hash(xi, yi), hash(xi + 1, yi), u)',
          '    let b = lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u)',
          '    return lerp(a, b, v)',
          '}',
          '',
          'for row in 0..<16 {',
          '    let line = (0..<60).map { noise(Double($0) * 0.12, Double(row) * 0.2) > 0.5 ? "#" : "." }',
          '    print(line.joined())',
          '}'
        ].join('\n')
      })
    ],
    kotlin: [
      () => ({
        title: 'Корутины и волна',
        code: [
          'import kotlinx.coroutines.*',
          '',
          'fun wave(x: Int, t: Int): Char {',
          '    val v = kotlin.math.sin(x * 0.3 + t * 0.4)',
          '    return if (v > 0.6) "#" else if (v > 0) "+" else "."',
          '}',
          '',
          'fun main() = runBlocking {',
          '    repeat(12) { t ->',
          '        val line = (0 until 64).map { wave(it, t) }.joinToString("")',
          '        println(line)',
          '        delay(120)',
          '    }',
          '    println("Волна закончилась")',
          '}'
        ].join('\n')
      })
    ],
    sql: [
      () => ({
        title: 'Фрактал рекурсией',
        code: [
          'WITH RECURSIVE levels AS (',
          '  SELECT 0 AS depth, 1 AS width',
          '  UNION ALL',
          '  SELECT depth + 1, width * 2 FROM levels WHERE depth < 6',
          '),',
          'tree AS (',
          '  SELECT depth, REPLICATE(\' \', 32 - width) +',
          '         REPLICATE(\'*\', width * 2 - 1) AS branch',
          '  FROM levels',
          ')',
          'SELECT depth, branch',
          'FROM tree',
          'ORDER BY depth;',
          '',
          '-- Итог: 7 уровней, 127 звёзд.'
        ].join('\n')
      })
    ],
    bash: [
      () => ({
        title: 'Анимация в терминале',
        code: [
          '#!/usr/bin/env bash',
          'set -euo pipefail',
          '',
          'width=40',
          'chars=(. o O @ *)',
          '',
          'for frame in $(seq 1 40); do',
          '  line=""',
          '  for ((i = 0; i < width; i++)); do',
          '    pos=$(( (i + frame) % width ))',
          '    idx=$(( pos * ${#chars[@]} / width ))',
          '    line+="${chars[idx]}"',
          '  done',
          '  printf "\\r%s" "$line"',
          '  sleep 0.08',
          'done',
          'echo',
          'echo "Готово"'
        ].join('\n')
      })
    ],
    json: [
      () => ({
        title: 'Тема для редактора',
        code: JSON.stringify({
          name: 'codify-night',
          type: 'dark',
          colors: {
            background: '#07080d',
            foreground: '#e8f1ff',
            cursor: '#26f0ff',
            selection: '#1b2a44',
            lineHighlight: '#0d1220'
          },
          tokens: {
            keyword: '#ff7ab2',
            string: '#6ee7a8',
            number: '#7fd4ff',
            comment: '#5b6b83',
            function: '#c4a7ff'
          }
        }, null, 2)
      })
    ]
  };

  function localIdea(language) {
    const bank = IDEA_BANK[language] || IDEA_BANK.javascript;
    const pick = bank[Math.floor(Math.random() * bank.length)];
    return pick();
  }

  aiBtn.addEventListener('click', async () => {
    if (aiBtn.disabled) return;
    const language = projectLangSelect.value;
    const label = aiBtn.querySelector('span');
    const oldLabel = label ? label.textContent : '';
    aiBtn.disabled = true;
    aiBtn.classList.add('loading');
    if (label) label.textContent = 'Придумываю…';
    try {
      let idea = null;
      try {
        idea = await requestAiIdea(language);
      } catch (error) {
        console.warn('ИИ недоступен, беру встроенную идею:', error);
      }
      if (!idea) idea = localIdea(language);
      projectTitleInput.value = idea.title;
      projectCode.value = idea.code;
      updateEditorLang();
      syncGutter();
      updatePublishButton();
      showToast('Идея готова — запускаю');
      runProjectCode(language, idea.code, projectOutput);
    } catch (error) {
      showToast('Не получилось придумать');
    } finally {
      aiBtn.disabled = false;
      aiBtn.classList.remove('loading');
      if (label) label.textContent = oldLabel;
    }
  });

  // INIT
  try { await initAuth(); } catch (err) { console.error(err); }
});
