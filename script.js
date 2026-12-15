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

  function setTelegramVisible(visible) {
    if (telegramBlock) telegramBlock.hidden = !(visible && telegramEnabled);
  }

  // Telegram Login Widget вызывает эту функцию после подтверждения
  window.onTelegramAuth = async (tgUser) => {
    const errorEl = document.getElementById('signin-error');
    errorEl.textContent = '';
    try {
      const res = await fetch(telegramConfig.url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tgUser)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token_hash) {
        const reason = data.error || data.message || `ошибка ${res.status}`;
        throw new Error(`Не удалось войти через Telegram: ${reason}`);
      }
      const { error } = await supabase.auth.verifyOtp({ token_hash: data.token_hash, type: 'email' });
      if (error) throw error;
      hideAuthModal();
      showToast('Добро пожаловать!');
    } catch (error) {
      errorEl.textContent = error.message;
    }
  };

  if (telegramEnabled) {
    const widget = document.createElement('script');
    widget.async = true;
    widget.src = 'https://telegram.org/js/telegram-widget.js?22';
    widget.setAttribute('data-telegram-login', telegramConfig.botUsername);
    widget.setAttribute('data-size', 'large');
    widget.setAttribute('data-radius', '6');
    widget.setAttribute('data-userpic', 'false');
    widget.setAttribute('data-onauth', 'onTelegramAuth(user)');
    document.getElementById('telegram-login').appendChild(widget);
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
      submitBtn.disabled = false;
      submitBtn.textContent = 'Зарегистрироваться';
    }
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
          return `
          <a href="${escapeHTML(f.file_url)}" target="_blank" rel="noopener" class="post-file-card">
            <div class="file-icon">${getFileIcon(f.mime_type, f.file_name)}</div>
            <div class="file-info">
              <div class="file-name">${escapeHTML(f.file_name)}</div>
              <div class="file-size">${ext ? escapeHTML(ext) + ' · ' : ''}${formatFileSize(f.file_size)}</div>
            </div>
            <i class="bi bi-arrow-up-right chevron"></i>
          </a>`;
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
              <button class="run-btn project-run-btn" type="button" aria-label="Запустить проект"><i class="bi bi-play-fill"></i><span>Запустить</span></button>
              <span class="project-open-hint">Открыть <i class="bi bi-arrow-up-right"></i></span>
            </div>
          </div>
          <pre class="project-card-code"><code>// загрузка...</code></pre>
          <div class="project-terminal" hidden>
            <div class="terminal-head"><i class="bi bi-terminal"></i> Вывод<button class="terminal-clear" type="button" aria-label="Очистить"><i class="bi bi-trash3"></i></button></div>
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
    if (post.comments) {
      post.comments.forEach(comment => {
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
    }

    postsContainer.appendChild(article);
    article.querySelectorAll('.audio-player').forEach(initAudioPlayer);
    const carousel = article.querySelector('.media-carousel');
    if (carousel) initMediaCarousel(carousel);
    const projectCard = article.querySelector('.project-card');
    if (projectCard) initProjectCard(projectCard);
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

  async function loadStories() {
    showLoader(storiesBar);
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const { data: stories } = await supabase
      .from('stories').select('*')
      .gte('created_at', since)
      .order('created_at', { ascending: false }).limit(10);
    hideLoader(storiesBar);
    storiesBar.innerHTML = '';
    (stories || []).forEach(story => {
      const img = document.createElement('img');
      img.src = story.image_url;
      img.dataset.user = story.username;
      img.dataset.story = story.image_url;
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
    if (!error) input.value = '';
    else showToast('Ошибка комментария');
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

  function highlightInto(el, code, language) {
    el.textContent = code;
    const paint = () => {
      if (!window.hljs) return;
      try {
        el.innerHTML = window.hljs.highlight(code, { language, ignoreIllegals: true }).value;
      } catch (e) { el.textContent = code; }
    };
    if (window.hljs) paint();
    else window.addEventListener('load', paint, { once: true });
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
      const term = card.querySelector('.project-terminal');
      const out = card.querySelector('.project-card-output');
      if (runBtn && term && out) {
        const canRun = RUNNABLE.includes(project.language);
        if (!canRun) {
          runBtn.disabled = true;
          runBtn.title = `Запуск для ${langLabel(project.language)} недоступен`;
        }
        runBtn.addEventListener('click', (event) => {
          event.stopPropagation();
          if (!canRun) return;
          term.hidden = false;
          runProjectCode(project.language, project.code, out);
        });
        term.querySelector('.terminal-clear').addEventListener('click', (event) => {
          event.stopPropagation();
          out.innerHTML = '';
        });
      }

      card.addEventListener('click', () => openProjectModal(project));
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

  function terminalLine(out, text, kind = 'log') {
    const line = document.createElement('div');
    line.className = 'terminal-line' + (kind !== 'log' ? ' ' + kind : '');
    line.textContent = text;
    out.appendChild(line);
    out.scrollTop = out.scrollHeight;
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
      html = `<!doctype html><meta charset="utf-8">${CONSOLE_BRIDGE}<script>try { new Function(new TextDecoder().decode(Uint8Array.from(atob('${toBase64(code)}'), function (c) { return c.charCodeAt(0); })))(); } catch (e) { console.error((e && e.message) || e); }<\/script>`;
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
    out.innerHTML = '';
    terminalLine(out, '$ run ' + (LANG_FILES[language] || 'main.txt'), 'muted');
    try {
      if (language === 'html') runWeb('html', code, out, true);
      else if (language === 'javascript') runWeb('javascript', code, out, false);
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

  // INIT
  try { await initAuth(); } catch (err) { console.error(err); }
});
