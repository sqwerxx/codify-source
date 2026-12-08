document.addEventListener('DOMContentLoaded', async () => {
  const splashScreen = document.getElementById('splash-screen');
  const SPLASH_DURATION = 2000;
  const STORAGE_KEY = 'codify_auth_state';

  // ============================================
  // LOCAL STORAGE
  // ============================================
  function saveAuthState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...state, timestamp: Date.now() }));
    } catch (e) {}
  }

  function getAuthState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  }

  function clearAuthState() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (e) {}
  }

  // ============================================
  // SPLASH
  // ============================================
  function hideSplash() {
    splashScreen.classList.add('hide');
    setTimeout(() => {
      if (splashScreen.parentNode) splashScreen.remove();
    }, 500);
  }

  const splashTimeout = setTimeout(hideSplash, SPLASH_DURATION);

  // ============================================
  // FORCE VIDEO PLAY (для WebView/мобильных)
  // ============================================
  function forceVideoPlay() {
    document.querySelectorAll('video').forEach(video => {
      try {
        video.muted = true;
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        const playPromise = video.play();
        if (playPromise !== undefined) {
          playPromise.catch(() => {});
        }
      } catch (e) {}
    });
  }

  forceVideoPlay();
  document.addEventListener('click', forceVideoPlay, { once: false });
  document.addEventListener('touchstart', forceVideoPlay, { once: false });
  document.addEventListener('scroll', forceVideoPlay, { once: true });

  // MutationObserver для динамически созданных видео
  const videoObserver = new MutationObserver((mutations) => {
    mutations.forEach(m => {
      m.addedNodes.forEach(node => {
        if (node.tagName === 'VIDEO') {
          try {
            node.muted = true;
            node.playsInline = true;
            node.setAttribute('playsinline', '');
            node.setAttribute('webkit-playsinline', '');
            node.play().catch(() => {});
          } catch (e) {}
        }
        if (node.nodeType === 1 && node.querySelectorAll) {
          node.querySelectorAll('video').forEach(v => {
            try {
              v.muted = true;
              v.playsInline = true;
              v.play().catch(() => {});
            } catch (e) {}
          });
        }
      });
    });
  });
  videoObserver.observe(document.body, { childList: true, subtree: true });

  if (!window.supabaseClient) {
    console.error('❌ Supabase не инициализирован!');
    clearTimeout(splashTimeout);
    hideSplash();
    return;
  }

  const supabase = window.supabaseClient;

  // ============================================
  // LOADER
  // ============================================
  function showLoader(container) {
    if (!container || container.querySelector('.loader-video')) return;
    const prevPos = getComputedStyle(container).position;
    if (prevPos === 'static') container.style.position = 'relative';

    const video = document.createElement('video');
    video.className = 'loader-video';
    video.src = 'loading_anim.mp4';
    video.autoplay = true;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.setAttribute('preload', 'auto');
    video.setAttribute('disablepictureinpicture', '');
    container.appendChild(video);

    try { video.play().catch(() => {}); } catch (e) {}
  }

  function hideLoader(container) {
    if (!container) return;
    const loader = container.querySelector('.loader-video');
    if (loader) {
      loader.style.opacity = '0';
      setTimeout(() => loader.remove(), 200);
    }
  }

  // ============================================
  // CLICK ANIMATION
  // ============================================
  function animateClick(el) {
    el.classList.remove('click-pop');
    void el.offsetWidth;
    el.classList.add('click-pop');
    setTimeout(() => el.classList.remove('click-pop'), 300);
  }

  // ============================================
  // FILE ICONS
  // ============================================
  const FILE_ICONS = {
    image: `<svg fill="currentColor" viewBox="0 0 16 16"><path d="M6.002 5.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0"/><path d="M2.002 1a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V3a2 2 0 0 0-2-2zm12 1v2.586l-3.646-3.647a.5.5 0 0 0-.708 0L8.5 2.086 7.354.94a.5.5 0 0 0-.708 0L2.5 5.086V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1zm-1 10a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1V7.414l2.646-2.647L7.5 7.621l3.646-3.646L14 6.828z"/></svg>`,
    video: `<svg fill="currentColor" viewBox="0 0 16 16"><path d="M0 1a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1zm4 0v14h8V1zm2 3.5a.5.5 0 0 1 .75-.433l4 2.5a.5.5 0 0 1 0 .866l-4 2.5A.5.5 0 0 1 6 9.5z"/></svg>`,
    audio: `<svg fill="currentColor" viewBox="0 0 16 16"><path d="M6 13c0 1.105-1.12 2-2.5 2S1 14.105 1 13s1.12-2 2.5-2 2.5.895 2.5 2m9-2c0 1.105-1.12 2-2.5 2s-2.5-.895-2.5-2 1.12-2 2.5-2 2.5.895 2.5 2"/><path fill-rule="evenodd" d="M14 11V2h1v9zM6 3v10H5V3z"/><path d="M5 2.905a1 1 0 0 1 .9-.995l8-.8a1 1 0 0 1 1.1.995V3L6 4z"/></svg>`,
    pdf: `<svg fill="currentColor" viewBox="0 0 16 16"><path d="M14 14V4.5L9.5 0H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2M9.5 3A1.5 1.5 0 0 0 11 4.5h2V14a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h5.5z"/></svg>`,
    zip: `<svg fill="currentColor" viewBox="0 0 16 16"><path d="M5 7.5V0h3v4h1v3H7v.5a.5.5 0 0 1-.5.5zm1 2a1 1 0 1 0 0-2 1 1 0 0 0 0 2"/><path d="M3 2a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1z"/></svg>`,
    code: `<svg fill="currentColor" viewBox="0 0 16 16"><path d="M5.854 4.854a.5.5 0 1 0-.708-.708l-3.5 3.5a.5.5 0 0 0 0 .708l3.5 3.5a.5.5 0 0 0 .708-.708L2.707 8zm4.292 0a.5.5 0 0 1 .708-.708l3.5 3.5a.5.5 0 0 1 0 .708l-3.5 3.5a.5.5 0 0 1-.708-.708L13.293 8z"/></svg>`,
    doc: `<svg fill="currentColor" viewBox="0 0 16 16"><path d="M4 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2zm0 1h8a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1"/><path d="M4.5 4.5a.5.5 0 0 1 .5-.5h6a.5.5 0 0 1 0 1H5a.5.5 0 0 1-.5-.5m0 3a.5.5 0 0 1 .5-.5h6a.5.5 0 0 1 0 1H5a.5.5 0 0 1-.5-.5m0 3a.5.5 0 0 1 .5-.5h6a.5.5 0 0 1 0 1H5a.5.5 0 0 1-.5-.5"/></svg>`,
    default: `<svg fill="currentColor" viewBox="0 0 16 16"><path d="M4 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2zm0 1h8a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1"/></svg>`
  };

  function getFileIcon(mimeType, fileName) {
    if (!mimeType && !fileName) return FILE_ICONS.default;
    const name = (fileName || '').toLowerCase();
    const mime = (mimeType || '').toLowerCase();

    if (mime.startsWith('image/')) return FILE_ICONS.image;
    if (mime.startsWith('video/')) return FILE_ICONS.video;
    if (mime.startsWith('audio/')) return FILE_ICONS.audio;
    if (mime.includes('pdf') || name.endsWith('.pdf')) return FILE_ICONS.pdf;
    if (mime.includes('zip') || mime.includes('compressed') || /\.(zip|rar|7z|tar|gz)$/i.test(name)) return FILE_ICONS.zip;
    if (mime.includes('text/') || /\.(js|ts|jsx|tsx|py|html|css|json|java|cpp|c|rb|php|go|rs|swift)$/i.test(name)) return FILE_ICONS.code;
    if (mime.includes('document') || mime.includes('word') || mime.includes('excel') || mime.includes('powerpoint') || /\.(doc|docx|xls|xlsx|ppt|pptx|txt|rtf)$/i.test(name)) return FILE_ICONS.doc;
    return FILE_ICONS.default;
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  // ============================================
  // UI ICONS
  // ============================================
  const ICONS = {
    heart: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="m8 2.748-.717-.737C5.6.281 2.514.878 1.4 3.053c-.523 1.023-.641 2.5.314 4.385.92 1.815 2.834 3.989 6.286 6.357 3.452-2.368 5.365-4.542 6.286-6.357.955-1.886.838-3.362.314-4.385C13.486.878 10.4.28 8.717 2.01zM8 15C-7.333 4.868 3.279-3.04 7.824 1.143q.09.083.176.171a3 3 0 0 1 .176-.17c1.26-1.032 3.064-1.734 4.625-1.821 1.522-.085 2.869.423 3.68 1.3 1.115 1.202 1.4 2.978.353 5.07-1.047 2.092-3.119 4.432-6.319 6.727z"/></svg>',
    heartFill: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path fill-rule="evenodd" d="M8 1.314C12.438-3.248 23.534 4.735 8 15-7.534 4.736 3.562-3.248 8 1.314"/></svg>',
    chat: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M2.678 11.894a1 1 0 0 1 .287.801 11 11 0 0 1-.398 2c1.395-.323 2.247-.697 2.634-.893a1 1 0 0 1 .71-.074A8 8 0 0 0 8 14c3.996 0 7-2.807 7-6s-3.004-6-7-6-7 2.808-7 6c0 1.468.617 2.83 1.678 3.894m-.493 3.905a22 22 0 0 1-.713.129c-.2.032-.352-.176-.273-.362a10 10 0 0 0 .244-.637l.003-.01c.248-.72.45-1.548.524-2.319C.743 11.37 0 9.76 0 8c0-3.866 3.582-7 8-7s8 3.134 8 7-3.582 7-8 7a9 9 0 0 1-2.347-.306c-.52.263-1.639.742-3.468 1.105"/></svg>',
    send: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M15.854.146a.5.5 0 0 1 .11.54l-5.819 14.547a.75.75 0 0 1-1.329.124l-3.178-4.995L.643 7.184a.75.75 0 0 1 .124-1.33L15.314.037a.5.5 0 0 1 .54.11ZM6.636 10.07l2.761 4.338L14.13 2.576zm6.787-8.201L1.591 6.602l4.339 2.76z"/></svg>',
    bookmark: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M2 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v13.5a.5.5 0 0 1-.777.416L8 13.101l-5.223 2.815A.5.5 0 0 1 2 15.5zm2-1a1 1 0 0 0-1 1v12.566l4.723-2.482a.5.5 0 0 1 .554 0L13 14.566V2a1 1 0 0 0-1-1z"/></svg>',
    bookmarkFill: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M2 2v13.5a.5.5 0 0 0 .74.439L8 13.069l5.26 2.87A.5.5 0 0 0 14 15.5V2a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2"/></svg>'
  };

  function hydrateIcons(root = document) {
    root.querySelectorAll('.like-btn').forEach(b => {
      if (!b.classList.contains('liked')) b.innerHTML = ICONS.heart;
    });
    root.querySelectorAll('.focus-comment-btn').forEach(b => (b.innerHTML = ICONS.chat));
    root.querySelectorAll('.share-btn').forEach(b => (b.innerHTML = ICONS.send));
    root.querySelectorAll('.save-btn').forEach(b => {
      if (!b.classList.contains('saved')) b.innerHTML = ICONS.bookmark;
    });
  }

  // ============================================
  // DOM
  // ============================================
  const feed = document.getElementById('feed');
  const searchBar = document.getElementById('search-bar');
  const searchInput = document.getElementById('search-input');
  const storiesBar = document.getElementById('stories-bar');
  const profileView = document.getElementById('profile-view');
  const profileGrid = document.getElementById('profile-grid');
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

  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, tag => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;',
      "'": '&#39;', '"': '&quot;'
    }[tag]));
  }

  function translateAuthError(error) {
    const msg = error.message || '';
    if (msg.includes('Invalid login credentials')) return 'Неверный email или пароль';
    if (msg.includes('Email not confirmed')) return 'Email не подтверждён';
    if (msg.includes('User already registered')) return 'Пользователь с таким email уже существует';
    if (msg.includes('Password should be')) return 'Пароль должен быть минимум 6 символов';
    if (msg.includes('duplicate key')) return 'Это имя пользователя уже занято';
    if (msg.includes('rate limit')) return 'Слишком много попыток';
    return msg;
  }

  // ============================================
  // reCAPTCHA (ЯВНЫЙ РЕНДЕР)
  // ============================================
  let signinCaptchaWidget = null;
  let signupCaptchaWidget = null;
  const RECAPTCHA_SITE_KEY = '6LdQRz4uAAAAAHOtiGQZRdCt7eVPJqNywsx7y47g'; // ← ЗАМЕНИ НА СВОЙ КЛЮЧ!

  window.onRecaptchaLoad = function() {
    const signinContainer = document.getElementById('signin-captcha');
    const signupContainer = document.getElementById('signup-captcha');

    if (signinContainer && window.grecaptcha) {
      try {
        signinCaptchaWidget = grecaptcha.render(signinContainer, {
          sitekey: RECAPTCHA_SITE_KEY,
          theme: 'light'
        });
      } catch (e) {
        console.warn('Captcha signin render error:', e);
      }
    }

    if (signupContainer && window.grecaptcha) {
      try {
        signupCaptchaWidget = grecaptcha.render(signupContainer, {
          sitekey: RECAPTCHA_SITE_KEY,
          theme: 'light'
        });
      } catch (e) {
        console.warn('Captcha signup render error:', e);
      }
    }
  };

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

    showAuthModal('signin');
  }

  async function loadUserData() {
    if (!currentUser) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('username, bio, avatar_url')
      .eq('id', currentUser.id)
      .single();

    if (profile) {
      currentUser.username = profile.username;
      currentUser.bio = profile.bio || '';
      currentUser.avatar_url = profile.avatar_url || '';
    }

    updateProfileUI();
    await loadSavedStatuses();
    await loadPosts();
    await loadStories();
    hydrateIcons();
    setupRealtimeSubscriptions();
  }

  async function loadSavedStatuses() {
    if (!currentUser) return;
    const { data: saves } = await supabase
      .from('saves')
      .select('post_id')
      .eq('user_id', currentUser.id);
    if (saves) userSavedPosts = new Set(saves.map(s => s.post_id));
  }

  function updateProfileUI() {
    const usernameEl = document.getElementById('profile-username');
    const bioEl = document.getElementById('profile-bio');
    const avatarEl = document.getElementById('profile-avatar');

    if (usernameEl && currentUser.username) usernameEl.textContent = currentUser.username;
    if (bioEl) bioEl.textContent = currentUser.bio || 'Пока нет описания';

    if (avatarEl) {
      if (currentUser.avatar_url) {
        avatarEl.src = currentUser.avatar_url;
      } else {
        const name = currentUser.username || 'U';
        avatarEl.src = `https://ui-avatars.com/api/?background=0070f3&color=fff&name=${encodeURIComponent(name)}`;
      }
    }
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
    }
  }

  function hideAuthModal() {
    document.getElementById('auth-modal')?.classList.remove('open');
  }

  supabase.auth.onAuthStateChange(async (event, session) => {
    if (event === 'SIGNED_IN' && session) {
      currentUser = session.user;
      clearAuthState();
      if (!currentUser.username) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('username, bio, avatar_url')
          .eq('id', currentUser.id)
          .single();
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
      ['signin-error', 'signup-error', 'verify-error'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '';
      });
    });
  });

  // SIGNIN
  document.getElementById('signin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('signin-email').value.trim();
    const password = document.getElementById('signin-password').value;
    const errorEl = document.getElementById('signin-error');
    const submitBtn = e.target.querySelector('.auth-submit');

    let captchaToken = '';
    if (window.grecaptcha && signinCaptchaWidget !== null) {
      try {
        captchaToken = grecaptcha.getResponse(signinCaptchaWidget);
      } catch (err) {
        console.warn('Captcha response error:', err);
      }
    }

    if (!captchaToken) {
      errorEl.textContent = 'Пожалуйста, подтвердите что вы не робот';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Вход...';
    errorEl.textContent = '';

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      currentUser = data.user;
      const { data: profile } = await supabase
        .from('profiles')
        .select('username, bio, avatar_url')
        .eq('id', currentUser.id)
        .single();
      if (profile) {
        currentUser.username = profile.username;
        currentUser.bio = profile.bio || '';
        currentUser.avatar_url = profile.avatar_url || '';
      }

      hideAuthModal();
      grecaptcha.reset(signinCaptchaWidget);
      showToast('Добро пожаловать!');
      await loadUserData();
    } catch (error) {
      errorEl.textContent = translateAuthError(error);
      grecaptcha.reset(signinCaptchaWidget);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Войти';
    }
  });

  // SIGNUP
  document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('signup-username').value.trim().toLowerCase();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const errorEl = document.getElementById('signup-error');
    const submitBtn = e.target.querySelector('.auth-submit');

    let captchaToken = '';
    if (window.grecaptcha && signupCaptchaWidget !== null) {
      try {
        captchaToken = grecaptcha.getResponse(signupCaptchaWidget);
      } catch (err) {
        console.warn('Captcha response error:', err);
      }
    }

    if (!captchaToken) {
      errorEl.textContent = 'Пожалуйста, подтвердите что вы не робот';
      return;
    }

    if (username.length < 3) {
      errorEl.textContent = 'Имя пользователя должно быть минимум 3 символа';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Регистрация...';
    errorEl.textContent = '';

    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { username },
          emailRedirectTo: window.location.origin
        }
      });
      if (error) throw error;

      document.getElementById('signup-form').classList.add('hidden');
      document.getElementById('verify-form').classList.remove('hidden');
      document.getElementById('verify-email').textContent = email;
      window._pendingVerify = { email, password, username };

      saveAuthState({ pendingVerification: true, email, username });
      grecaptcha.reset(signupCaptchaWidget);
      showToast('Код подтверждения отправлен');
    } catch (error) {
      errorEl.textContent = translateAuthError(error);
      grecaptcha.reset(signupCaptchaWidget);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Зарегистрироваться';
    }
  });

  // VERIFY OTP
  document.getElementById('verify-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const code = document.getElementById('verify-code').value.trim();
    const errorEl = document.getElementById('verify-error');
    const submitBtn = e.target.querySelector('.auth-submit');
    const pending = window._pendingVerify;

    if (!pending) {
      errorEl.textContent = 'Сессия истекла, начните заново';
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Проверка...';

    try {
      const { data, error } = await supabase.auth.verifyOtp({
        email: pending.email,
        token: code,
        type: 'email'
      });
      if (error) throw error;

      currentUser = data.user;
      await supabase.from('profiles').upsert({
        id: currentUser.id,
        username: pending.username
      });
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

  // RESEND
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

  // LOGOUT
  document.getElementById('logout-btn').addEventListener('click', async () => {
    await supabase.auth.signOut();
    currentUser = null;
    userSavedPosts.clear();
    clearAuthState();
    showToast('Вы вышли из аккаунта');
    document.querySelectorAll('.post').forEach(p => p.remove());
    storiesBar.innerHTML = '';
    showAuthModal('signin');
  });

  // ============================================
  // POSTS
  // ============================================
  async function loadPosts() {
    showLoader(feed);
    const { data: posts, error } = await supabase
      .from('posts')
      .select(`
        *,
        profiles (username, avatar_url),
        likes (user_id),
        comments (*, profiles (username, avatar_url)),
        post_files (*)
      `)
      .order('created_at', { ascending: false });
    hideLoader(feed);

    if (error) {
      console.error('Ошибка загрузки постов:', error);
      return;
    }
    document.querySelectorAll('.post').forEach(p => p.remove());
    (posts || []).forEach(post => renderPost(post));
  }

  function renderPost(post) {
    const likesCount = post.likes ? post.likes.length : 0;
    const isLiked = post.likes && post.likes.some(like => like.user_id === currentUser?.id);
    const isSaved = userSavedPosts.has(post.id);
    const authorName = post.profiles?.username || post.user_id.substring(0, 8);
    const authorAvatar = post.profiles?.avatar_url || `https://ui-avatars.com/api/?background=0070f3&color=fff&name=${encodeURIComponent(authorName)}`;
    const files = (post.post_files || []).sort((a, b) => a.sort_order - b.sort_order);
    const imageFile = files.find(f => f.file_type === 'image');
    const otherFiles = files.filter(f => f.file_type !== 'image');

    const article = document.createElement('article');
    article.className = 'post tab-switch-anim';
    article.dataset.postId = post.id;
    article.dataset.author = authorName;

    let mediaHTML = '';
    if (imageFile) {
      mediaHTML = `
        <div class="media-wrap">
          <img src="${escapeHTML(imageFile.file_url)}" alt="">
          <svg class="big-heart" width="76" height="76" fill="currentColor" viewBox="0 0 16 16"><path fill-rule="evenodd" d="M8 1.314C12.438-3.248 23.534 4.735 8 15-7.534 4.736 3.562-3.248 8 1.314"/></svg>
        </div>
      `;
    }

    let filesHTML = '';
    if (otherFiles.length > 0) {
      const gridClass = otherFiles.length === 1 ? 'grid-1' : otherFiles.length === 2 ? 'grid-2' : 'grid-3';
      filesHTML = `<div class="post-files ${gridClass}">
        ${otherFiles.map(f => `
          <a href="${escapeHTML(f.file_url)}" target="_blank" rel="noopener" class="post-file-card" data-file-id="${f.id}">
            <div class="file-icon">${getFileIcon(f.mime_type, f.file_name)}</div>
            <div class="file-info">
              <div class="file-name">${escapeHTML(f.file_name)}</div>
              <div class="file-size">${formatFileSize(f.file_size)}</div>
            </div>
          </a>
        `).join('')}
      </div>`;
    }

    article.innerHTML = `
      <header>
        <div class="author-info">
          <img src="${escapeHTML(authorAvatar)}" alt="">
          <span>${escapeHTML(authorName)}</span>
        </div>
        <button class="more-btn">•••</button>
      </header>
      ${mediaHTML}
      ${filesHTML}
      <div class="content">
        <div class="actions">
          <div class="actions-left">
            <button class="like-btn ${isLiked ? 'liked' : ''}"></button>
            <button class="focus-comment-btn"></button>
            <button class="share-btn"></button>
          </div>
          <button class="save-btn ${isSaved ? 'saved' : ''}"></button>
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

    hydrateIcons(article);
    if (isLiked) article.querySelector('.like-btn').innerHTML = ICONS.heartFill;
    if (isSaved) article.querySelector('.save-btn').innerHTML = ICONS.bookmarkFill;

    const commentsList = article.querySelector('.comments-list');
    if (post.comments) {
      post.comments.forEach(comment => {
        const commentAuthor = comment.profiles?.username || comment.user_id.substring(0, 8);
        const isOwner = comment.user_id === currentUser?.id;
        const commentEl = document.createElement('div');
        commentEl.className = 'comment-item';
        commentEl.dataset.commentId = comment.id;
        commentEl.innerHTML = `
          <span><strong>${escapeHTML(commentAuthor)}</strong> ${escapeHTML(comment.text)}</span>
          ${isOwner ? `<div class="comment-actions">
            <button class="edit-comment">Изм.</button>
            <button class="del-comment">✕</button>
          </div>` : ''}
        `;
        commentsList.appendChild(commentEl);
      });
    }

    storiesBar.after(article);
  }

  async function loadStories() {
    showLoader(storiesBar);
    const { data: stories } = await supabase
      .from('stories')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
    hideLoader(storiesBar);

    storiesBar.innerHTML = '';
    (stories || []).forEach(story => {
      const img = document.createElement('img');
      img.src = story.image_url;
      img.dataset.user = story.username;
      img.dataset.story = story.image_url;
      storiesBar.appendChild(img);
    });
  }

  // ============================================
  // REALTIME
  // ============================================
  function setupRealtimeSubscriptions() {
    supabase.channel('posts-channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'posts' }, async (payload) => {
        if (payload.eventType === 'INSERT') {
          const { data: post } = await supabase
            .from('posts')
            .select(`*, profiles (username, avatar_url), likes (user_id), comments (*), post_files (*)`)
            .eq('id', payload.new.id)
            .single();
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
        const { count } = await supabase
          .from('likes')
          .select('*', { count: 'exact', head: true })
          .eq('post_id', postId);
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
          let commentAuthor = payload.new.user_id.substring(0, 8);
          const { data: profile } = await supabase
            .from('profiles')
            .select('username')
            .eq('id', payload.new.user_id)
            .single();
          if (profile) commentAuthor = profile.username;
          const isOwner = payload.new.user_id === currentUser?.id;
          const commentEl = document.createElement('div');
          commentEl.className = 'comment-item';
          commentEl.dataset.commentId = payload.new.id;
          commentEl.innerHTML = `
            <span><strong>${escapeHTML(commentAuthor)}</strong> ${escapeHTML(payload.new.text)}</span>
            ${isOwner ? `<div class="comment-actions">
              <button class="edit-comment">Изм.</button>
              <button class="del-comment">✕</button>
            </div>` : ''}
          `;
          commentsList.appendChild(commentEl);
        } else if (payload.eventType === 'UPDATE') {
          const commentEl = commentsList.querySelector(`[data-comment-id="${payload.new.id}"]`);
          if (commentEl) {
            const span = commentEl.querySelector('span');
            const strong = span.querySelector('strong');
            if (strong) {
              const authorName = strong.textContent;
              span.innerHTML = `<strong>${escapeHTML(authorName)}</strong> ${escapeHTML(payload.new.text)}`;
            }
          }
        } else if (payload.eventType === 'DELETE') {
          const commentEl = commentsList.querySelector(`[data-comment-id="${payload.old.id}"]`);
          if (commentEl) commentEl.remove();
        }
      })
      .subscribe();
  }

  // ============================================
  // NAVIGATION
  // ============================================
  document.querySelectorAll('.nav-item').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      animateClick(link);
      document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
      link.classList.add('active');
      const tab = link.dataset.tab;
      const posts = Array.from(document.querySelectorAll('.post'));
      const bannersCarousel = document.querySelector('.banners-carousel');
      const contentElements = [searchBar, storiesBar, profileView, bannersCarousel, ...posts].filter(el => el && !el.hidden);

      contentElements.forEach(el => {
        el.style.transition = 'opacity 0.2s ease-out';
        el.style.opacity = '0';
      });

      setTimeout(() => {
        contentElements.forEach(el => { el.style.opacity = '1'; el.style.transition = ''; });
        searchBar.hidden = true;
        profileView.hidden = true;
        storiesBar.hidden = false;
        if (bannersCarousel) bannersCarousel.hidden = false;
        posts.forEach(p => (p.hidden = false));

        if (tab === 'search') {
          searchBar.hidden = false;
          searchInput.focus();
          triggerTabAnimation([searchBar, bannersCarousel, storiesBar, ...posts].filter(Boolean));
        } else if (tab === 'saved') {
          storiesBar.hidden = true;
          if (bannersCarousel) bannersCarousel.hidden = true;
          let count = 0;
          posts.forEach(p => {
            const isSaved = userSavedPosts.has(p.dataset.postId);
            p.hidden = !isSaved;
            if (isSaved) count++;
          });
          if (!count) showToast('В избранном пока пусто');
          triggerTabAnimation(posts);
        } else if (tab === 'profile') {
          storiesBar.hidden = true;
          if (bannersCarousel) bannersCarousel.hidden = true;
          posts.forEach(p => (p.hidden = true));
          profileGrid.innerHTML = '';
          document.querySelectorAll('.post .media-wrap img').forEach(img => {
            const thumb = document.createElement('img');
            thumb.src = img.src;
            profileGrid.appendChild(thumb);
          });
          profileView.hidden = false;
          triggerTabAnimation([profileView]);
        } else {
          triggerTabAnimation([bannersCarousel, storiesBar, ...posts].filter(Boolean));
        }
      }, 150);
    });
  });

  // ============================================
  // SEARCH
  // ============================================
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.toLowerCase().trim();
    document.querySelectorAll('.post').forEach(post => {
      const captionEl = post.querySelector('.caption');
      const match = post.dataset.author.toLowerCase().includes(q) ||
                    (captionEl && captionEl.textContent.toLowerCase().includes(q));
      post.hidden = !match;
    });
  });

  document.getElementById('clear-search').addEventListener('click', () => {
    searchInput.value = '';
    document.querySelectorAll('.post').forEach(p => (p.hidden = false));
    searchInput.focus();
  });

  // ============================================
  // POST ACTIONS
  // ============================================
  feed.addEventListener('click', async (e) => {
    const post = e.target.closest('.post');
    if (!post) return;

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
      const commentItem = editComment.closest('.comment-item');
      const commentId = commentItem.dataset.commentId;
      const span = commentItem.querySelector('span');
      const strong = span.querySelector('strong');
      const authorName = strong ? strong.textContent : '';
      const text = span.textContent.replace(authorName, '').trim();
      openEditCommentModal(commentId, text);
      return;
    }

    const delComment = e.target.closest('.del-comment');
    if (delComment) {
      const commentId = delComment.closest('.comment-item').dataset.commentId;
      await deleteComment(commentId, delComment.closest('.comment-item'));
      return;
    }
  });

  feed.addEventListener('dblclick', async (e) => {
    const wrap = e.target.closest('.media-wrap');
    if (!wrap) return;
    const post = wrap.closest('.post');
    const likeBtn = post.querySelector('.like-btn');
    if (!likeBtn.classList.contains('liked')) {
      await toggleLike(post.dataset.postId, post);
    }
    const heart = wrap.querySelector('.big-heart');
    heart.classList.add('pop');
    setTimeout(() => heart.classList.remove('pop'), 800);
  });

  async function toggleLike(postId, postEl) {
    const btn = postEl.querySelector('.like-btn');
    const isLiked = btn.classList.contains('liked');
    if (isLiked) {
      await supabase.from('likes').delete().eq('post_id', postId).eq('user_id', currentUser.id);
      btn.classList.remove('liked');
      btn.innerHTML = ICONS.heart;
    } else {
      await supabase.from('likes').insert({ post_id: postId, user_id: currentUser.id });
      btn.classList.add('liked');
      btn.innerHTML = ICONS.heartFill;
    }
  }

  async function toggleSave(postId, saveBtn) {
    const isSaved = userSavedPosts.has(postId);
    if (isSaved) {
      await supabase.from('saves').delete().eq('post_id', postId).eq('user_id', currentUser.id);
      userSavedPosts.delete(postId);
      saveBtn.classList.remove('saved');
      saveBtn.innerHTML = ICONS.bookmark;
      showToast('Удалено из избранного');
    } else {
      await supabase.from('saves').insert({ post_id: postId, user_id: currentUser.id });
      userSavedPosts.add(postId);
      saveBtn.classList.add('saved');
      saveBtn.innerHTML = ICONS.bookmarkFill;
      showToast('Сохранено в избранное');
    }
  }

  async function deleteComment(commentId, commentEl) {
    const { error } = await supabase.from('comments').delete().eq('id', commentId);
    if (!error) commentEl.remove();
  }

  feed.addEventListener('submit', async (e) => {
    if (!e.target.classList.contains('comment-form')) return;
    e.preventDefault();
    if (!currentUser) { showAuthModal('signin'); return; }
    const input = e.target.querySelector('input');
    const text = input.value.trim();
    if (!text) return;
    const post = e.target.closest('.post');
    const contentEl = post.querySelector('.content');
    showLoader(contentEl);
    const { error } = await supabase.from('comments').insert({
      post_id: post.dataset.postId,
      user_id: currentUser.id,
      text
    });
    hideLoader(contentEl);
    if (!error) input.value = '';
    else showToast('Ошибка добавления комментария');
  });

  // ============================================
  // EDIT COMMENT
  // ============================================
  const editCommentModal = document.getElementById('edit-comment-modal');
  const editCommentText = document.getElementById('edit-comment-text');
  let currentEditCommentId = null;

  function openEditCommentModal(commentId, text) {
    currentEditCommentId = commentId;
    editCommentText.value = text;
    editCommentModal.classList.add('open');
    editCommentText.focus();
  }

  document.getElementById('cancel-edit-btn').addEventListener('click', () => {
    editCommentModal.classList.remove('open');
    currentEditCommentId = null;
  });

  document.getElementById('save-edit-btn').addEventListener('click', async () => {
    if (!currentEditCommentId) return;
    const text = editCommentText.value.trim();
    if (!text) return;
    const btn = document.getElementById('save-edit-btn');
    btn.disabled = true;
    btn.textContent = 'Сохранение...';
    const { error } = await supabase.from('comments').update({ text }).eq('id', currentEditCommentId);
    if (!error) {
      editCommentModal.classList.remove('open');
      currentEditCommentId = null;
      showToast('Комментарий обновлён');
    } else {
      showToast('Ошибка обновления');
    }
    btn.disabled = false;
    btn.textContent = 'Сохранить';
  });

  // ============================================
  // SHARE
  // ============================================
  const shareModal = document.getElementById('share-modal');
  let currentSharePostId = null;

  function openShareModal(postId) {
    currentSharePostId = postId;
    shareModal.classList.add('open');
    const shareUrl = `${window.location.origin}${window.location.pathname}?post=${postId}`;
    const shareText = 'Посмотри пост в Codify!';
    shareModal.querySelectorAll('.share-btn').forEach(btn => {
      const type = btn.dataset.share;
      if (type === 'copy') return;
      let url = '';
      if (type === 'telegram') url = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
      else if (type === 'twitter') url = `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`;
      else if (type === 'vk') url = `https://vk.com/share.php?url=${encodeURIComponent(shareUrl)}`;
      else if (type === 'whatsapp') url = `https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`;
      btn.href = url;
    });
  }

  document.getElementById('close-share-btn').addEventListener('click', () => {
    shareModal.classList.remove('open');
  });

  shareModal.addEventListener('click', (e) => {
    if (e.target === shareModal) shareModal.classList.remove('open');
  });

  shareModal.querySelectorAll('.share-btn[data-share="copy"]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const shareUrl = `${window.location.origin}${window.location.pathname}?post=${currentSharePostId}`;
      try {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Ссылка скопирована');
        shareModal.classList.remove('open');
      } catch (err) {
        showToast('Не удалось скопировать');
      }
    });
  });

  // ============================================
  // EDIT PROFILE
  // ============================================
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
    avatarPreviewImg.src = currentUser.avatar_url || `https://ui-avatars.com/api/?background=0070f3&color=fff&name=${encodeURIComponent(currentUser.username || 'U')}`;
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
  editProfileModal.addEventListener('click', (e) => {
    if (e.target === editProfileModal) closeEditProfileModal();
  });

  bioTextarea.addEventListener('input', updateBioCounter);

  function updateBioCounter() {
    const len = bioTextarea.value.length;
    bioCounter.textContent = `${len} / 150`;
    bioCounter.style.color = len > 140 ? 'var(--pink)' : 'var(--muted)';
  }

  avatarInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      editErrorEl.textContent = 'Аватар не должен превышать 5МБ';
      return;
    }
    if (!file.type.startsWith('image/')) {
      editErrorEl.textContent = 'Можно загружать только изображения';
      return;
    }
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

    if (newUsername.length < 3) {
      editErrorEl.textContent = 'Имя пользователя должно быть минимум 3 символа';
      return;
    }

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
          if (oldPath) {
            await supabase.storage.from('avatars').remove([oldPath]);
          }
        }

        const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, newAvatarFile, { upsert: true });
        if (uploadError) throw uploadError;

        const { data: urlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
        avatarUrl = urlData.publicUrl;
      }

      if (newUsername !== currentUser.username) {
        const { data: existing } = await supabase
          .from('profiles')
          .select('id')
          .eq('username', newUsername)
          .maybeSingle();

        if (existing) {
          editErrorEl.textContent = 'Это имя пользователя уже занято';
          return;
        }
      }

      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          username: newUsername,
          bio: newBio,
          avatar_url: avatarUrl
        })
        .eq('id', currentUser.id);

      if (updateError) throw updateError;

      currentUser.username = newUsername;
      currentUser.bio = newBio;
      currentUser.avatar_url = avatarUrl;

      updateProfileUI();
      closeEditProfileModal();
      showToast('Профиль обновлён');
      await loadPosts();
    } catch (error) {
      console.error('Ошибка обновления профиля:', error);
      editErrorEl.textContent = error.message || 'Ошибка сохранения';
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Сохранить';
    }
  });

  // ============================================
  // CREATE POST
  // ============================================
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

  document.getElementById('open-create-btn').addEventListener('click', (e) => {
    e.preventDefault();
    if (!currentUser) { showAuthModal('signin'); return; }
    createModal.classList.add('open');
  });

  document.getElementById('close-modal-btn').addEventListener('click', () => {
    createModal.classList.remove('open');
    resetUpload();
  });

  chooseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    fileInput.click();
  });

  uploadPlaceholder.addEventListener('click', () => fileInput.click());

  uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
  });

  uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
  });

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
      if (file.size > MAX_FILE_SIZE) {
        uploadInfo.textContent = `Файл "${file.name}" больше 10МБ`;
        uploadInfo.classList.add('error');
        continue;
      }
      if (file.type.startsWith('image/') && !selectedImage) {
        selectedImage = file;
      } else if (selectedFiles.length < MAX_EXTRA_FILES) {
        selectedFiles.push(file);
      } else {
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
        item.innerHTML = `<img src="${e.target.result}" alt=""><button type="button" class="remove-preview">✕</button>`;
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
        <button type="button" class="remove-preview">✕</button>
      `;
      uploadPreview.appendChild(item);
      item.querySelector('.remove-preview').addEventListener('click', (ev) => {
        ev.stopPropagation();
        selectedFiles.splice(idx, 1);
        updatePreview();
        updatePublishButton();
      });
    });

    const count = selectedFiles.length;
    uploadInfo.textContent = count > 0 ? `Файлов: ${count} / ${MAX_EXTRA_FILES}` : '';
  }

  function updatePublishButton() {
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
    createForm.reset();
    updatePublishButton();
  }

  createForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) { showAuthModal('signin'); return; }
    const caption = document.getElementById('post-caption').value.trim();

    if (!selectedImage && selectedFiles.length === 0) {
      uploadInfo.textContent = 'Добавь фото или хотя бы один файл';
      uploadInfo.classList.add('error');
      return;
    }

    publishBtn.disabled = true;
    publishBtn.textContent = 'Публикация...';
    showLoader(createModal);

    try {
      const { data: postData, error: postError } = await supabase
        .from('posts')
        .insert({
          user_id: currentUser.id,
          caption,
          image_url: 'placeholder'
        })
        .select()
        .single();

      if (postError) throw postError;

      const filesToSave = [];

      if (selectedImage) {
        const ext = selectedImage.name.split('.').pop();
        const filePath = `${currentUser.id}/${postData.id}/image_${Date.now()}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('posts').upload(filePath, selectedImage);
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from('posts').getPublicUrl(filePath);
        filesToSave.push({
          post_id: postData.id,
          file_url: urlData.publicUrl,
          file_name: selectedImage.name,
          file_type: 'image',
          file_size: selectedImage.size,
          mime_type: selectedImage.type,
          sort_order: 0
        });
      }

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const ext = file.name.split('.').pop();
        const filePath = `${currentUser.id}/${postData.id}/file_${Date.now()}_${i}.${ext}`;
        const { error: uploadError } = await supabase.storage.from('posts').upload(filePath, file);
        if (uploadError) throw uploadError;
        const { data: urlData } = supabase.storage.from('posts').getPublicUrl(filePath);
        filesToSave.push({
          post_id: postData.id,
          file_url: urlData.publicUrl,
          file_name: file.name,
          file_type: 'file',
          file_size: file.size,
          mime_type: file.type,
          sort_order: i + 1
        });
      }

      if (filesToSave.length > 0) {
        const { error: filesError } = await supabase.from('post_files').insert(filesToSave);
        if (filesError) throw filesError;
      }

      const imageFile = filesToSave.find(f => f.file_type === 'image');
      await supabase.from('posts').update({
        image_url: imageFile ? imageFile.file_url : (filesToSave[0]?.file_url || '')
      }).eq('id', postData.id);

      resetUpload();
      createModal.classList.remove('open');
      showToast('Пост опубликован');
    } catch (error) {
      console.error('Ошибка публикации:', error);
      showToast('Ошибка публикации поста');
    } finally {
      publishBtn.disabled = false;
      publishBtn.textContent = 'Опубликовать';
      hideLoader(createModal);
    }
  });

  updatePublishButton();

  // ============================================
  // STORIES
  // ============================================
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
  storyModal.addEventListener('click', (e) => {
    if (e.target === storyModal) closeStory();
  });

  // ============================================
  // CAROUSEL
  // ============================================
  const bannersTrack = document.getElementById('banners-track');
  if (bannersTrack) {
    const bannerCards = bannersTrack.querySelectorAll('.banner-card');
    const prevBtn = document.getElementById('carousel-prev');
    const nextBtn = document.getElementById('carousel-next');
    const dotsContainer = document.getElementById('carousel-dots');
    let currentBanner = 0;
    let autoplayInterval;

    bannerCards.forEach((_, idx) => {
      const dot = document.createElement('button');
      dot.className = 'carousel-dot' + (idx === 0 ? ' active' : '');
      dot.addEventListener('click', () => {
        goToBanner(idx);
        resetAutoplay();
      });
      dotsContainer.appendChild(dot);
    });

    function updateUI() {
      dotsContainer.querySelectorAll('.carousel-dot').forEach((dot, idx) => {
        dot.classList.toggle('active', idx === currentBanner);
      });
      prevBtn.disabled = currentBanner === 0;
      nextBtn.disabled = currentBanner === bannerCards.length - 1;
    }

    function goToBanner(index) {
      if (index < 0 || index >= bannerCards.length) return;
      currentBanner = index;
      bannersTrack.style.transform = `translateX(-${currentBanner * 100}%)`;
      updateUI();
    }

    function nextBanner() {
      if (currentBanner < bannerCards.length - 1) goToBanner(currentBanner + 1);
      else goToBanner(0);
    }

    function prevBanner() {
      if (currentBanner > 0) goToBanner(currentBanner - 1);
      else goToBanner(bannerCards.length - 1);
    }

    prevBtn.addEventListener('click', () => { prevBanner(); resetAutoplay(); });
    nextBtn.addEventListener('click', () => { nextBanner(); resetAutoplay(); });

    function startAutoplay() {
      autoplayInterval = setInterval(nextBanner, 5000);
    }

    function resetAutoplay() {
      clearInterval(autoplayInterval);
      startAutoplay();
    }

    let touchStartX = 0;
    bannersTrack.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    bannersTrack.addEventListener('touchend', (e) => {
      const diff = touchStartX - e.changedTouches[0].screenX;
      if (Math.abs(diff) < 50) return;
      if (diff > 0) nextBanner();
      else prevBanner();
      resetAutoplay();
    }, { passive: true });

    updateUI();
    startAutoplay();
  }

  // ============================================
  // INIT
  // ============================================
  try {
    await initAuth();
  } catch (err) {
    console.error('Ошибка инициализации:', err);
  }
});
