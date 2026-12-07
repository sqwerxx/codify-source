document.addEventListener('DOMContentLoaded', async () => {
  const splashScreen = document.getElementById('splash-screen');
  const SPLASH_DURATION = 2000; // ровно 2 секунды

  const STORAGE_KEY = 'gramapp_auth_state';

  function saveAuthState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        ...state,
        timestamp: Date.now()
      }));
    } catch (e) {
      console.warn('Не удалось сохранить состояние:', e);
    }
  }

  function getAuthState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }

  function clearAuthState() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }

  function hideSplash() {
    splashScreen.classList.add('hide');
    setTimeout(() => splashScreen.remove(), 500);
  }

  const splashTimeout = setTimeout(hideSplash, SPLASH_DURATION);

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
    video.setAttribute('disablepictureinpicture', '');
    video.setAttribute('controlslist', 'nodownload nofullscreen noremoteplayback');
    video.setAttribute('x-webkit-airplay', 'deny');
    video.setAttribute('preload', 'auto');
    container.appendChild(video);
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
  // ИКОНКИ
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
    if (msg.includes('Email not confirmed')) return 'Email не подтверждён. Проверь почту';
    if (msg.includes('User already registered')) return 'Пользователь с таким email уже существует';
    if (msg.includes('Password should be')) return 'Пароль должен быть минимум 6 символов';
    if (msg.includes('duplicate key')) return 'Это имя пользователя уже занято';
    if (msg.includes('rate limit')) return 'Слишком много попыток, подождите';
    if (msg.includes('email')) return 'Проверьте правильность email';
    return msg;
  }

  // ============================================
  // reCAPTCHA
  // ============================================
  let signinCaptchaWidget = null;
  let signupCaptchaWidget = null;
  const RECAPTCHA_SITE_KEY = '6LdQRz4uAAAAAHOtiGQZRdCt7eVPJqNywsx7y47g'; // ← Вставь свой Site Key

  window.onRecaptchaLoad = function() {
    const signinContainer = document.getElementById('signin-captcha');
    const signupContainer = document.getElementById('signup-captcha');

    if (signinContainer && window.grecaptcha) {
      signinCaptchaWidget = grecaptcha.render(signinContainer, {
        sitekey: RECAPTCHA_SITE_KEY,
        theme: 'light'
      });
    }
    if (signupContainer && window.grecaptcha) {
      signupCaptchaWidget = grecaptcha.render(signupContainer, {
        sitekey: RECAPTCHA_SITE_KEY,
        theme: 'light'
      });
    }
  };

  // ============================================
  // АВТОРИЗАЦИЯ
  // ============================================
  async function initAuth() {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session && session.user) {
      currentUser = session.user;
      console.log('✅ Сессия восстановлена:', currentUser.id);
      
      const { data: profile } = await supabase
        .from('profiles').select('username')
        .eq('id', currentUser.id).single();
      
      if (profile) currentUser.username = profile.username;
      
      await loadUserData();
      document.getElementById('auth-modal')?.classList.remove('open');
      return;
    }

    const authState = getAuthState();
    
    if (authState && authState.pendingVerification) {
      console.log('⏳ Ожидается подтверждение email');
      showAuthModal('signup');
      showToast('Проверь почту для подтверждения аккаунта');
      return;
    }

    console.log('🔐 Пользователь не авторизован');
    showAuthModal('signin');
  }

  async function loadUserData() {
    if (!currentUser.username) {
      const { data: profile } = await supabase
        .from('profiles').select('username')
        .eq('id', currentUser.id).single();

      if (profile) currentUser.username = profile.username;
    }
    
    const usernameEl = document.getElementById('profile-username');
    if (usernameEl && currentUser.username) {
      usernameEl.textContent = currentUser.username;
    }

    await loadSavedStatuses();
    await loadPosts();
    await loadStories();
    hydrateIcons();
    setupRealtimeSubscriptions();
  }

  async function loadSavedStatuses() {
    if (!currentUser) return;
    const { data: saves } = await supabase
      .from('saves').select('post_id')
      .eq('user_id', currentUser.id);
    if (saves) userSavedPosts = new Set(saves.map(s => s.post_id));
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
    }
  }

  function hideAuthModal() {
    document.getElementById('auth-modal')?.classList.remove('open');
  }

  // Слушатель смены состояния авторизации
  supabase.auth.onAuthStateChange((event, session) => {
    console.log('🔄 Auth state changed:', event, session?.user?.id);
    
    if (event === 'SIGNED_IN' && session) {
      currentUser = session.user;
      const state = getAuthState();
      if (state && state.pendingVerification) {
        clearAuthState();
      }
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
      ['signin-error', 'signup-error'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '';
      });
    });
  });

  // ВХОД
  document.getElementById('signin-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('signin-email').value.trim();
    const password = document.getElementById('signin-password').value;
    const errorEl = document.getElementById('signin-error');
    const submitBtn = e.target.querySelector('.auth-submit');

    let captchaToken = '';
    if (window.grecaptcha && signinCaptchaWidget !== null) {
      captchaToken = grecaptcha.getResponse(signinCaptchaWidget);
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
        .from('profiles').select('username')
        .eq('id', currentUser.id).single();
      if (profile) currentUser.username = profile.username;
      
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

  // РЕГИСТРАЦИЯ с автоматическим подтверждением email
  document.getElementById('signup-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('signup-username').value.trim().toLowerCase();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const errorEl = document.getElementById('signup-error');
    const submitBtn = e.target.querySelector('.auth-submit');

    let captchaToken = '';
    if (window.grecaptcha && signupCaptchaWidget !== null) {
      captchaToken = grecaptcha.getResponse(signupCaptchaWidget);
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
      // 1. Создаём пользователя
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: { data: { username } }
      });
      if (error) throw error;
      if (!data.user) throw new Error('Не удалось создать пользователя');

      // 2. Автоматически подтверждаем email через Edge Function
      try {
        await fetch(`${supabase.supabaseUrl}/functions/v1/auto-confirm-signup`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabase.supabaseKey}`
          },
          body: JSON.stringify({ userId: data.user.id })
        });
        console.log('✅ Email автоматически подтверждён');
      } catch (confirmErr) {
        console.warn('Не удалось подтвердить email автоматически:', confirmErr);
      }

      // 3. Создаём профиль
      await supabase.from('profiles').upsert({ 
        id: data.user.id, 
        username 
      });

      // 4. Логиним пользователя
      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email, password
      });

      if (signInError) {
        // Если не получилось войти — email не подтверждён
        errorEl.textContent = 'Проверь почту для подтверждения аккаунта';
        errorEl.style.color = 'var(--accent)';
        grecaptcha.reset(signupCaptchaWidget);
        submitBtn.disabled = false;
        submitBtn.textContent = 'Зарегистрироваться';
        saveAuthState({ pendingVerification: true, email, username });
        return;
      }

      currentUser = signInData.user;
      currentUser.username = username;

      hideAuthModal();
      grecaptcha.reset(signupCaptchaWidget);
      showToast('Аккаунт создан!');
      await loadUserData();
    } catch (error) {
      console.error('Ошибка регистрации:', error);
      errorEl.textContent = translateAuthError(error);
      grecaptcha.reset(signupCaptchaWidget);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Зарегистрироваться';
    }
  });

  // ВЫХОД
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await supabase.auth.signOut();
      currentUser = null;
      userSavedPosts.clear();
      clearAuthState();
      showToast('Вы вышли из аккаунта');
      document.querySelectorAll('.post').forEach(p => p.remove());
      storiesBar.innerHTML = '';
      showAuthModal('signin');
    });
  }

  // ============================================
  // ПОСТЫ
  // ============================================
  async function loadPosts() {
    showLoader(feed);
    const { data: posts, error } = await supabase
      .from('posts')
      .select(`
        *,
        profiles!posts_user_id_fkey (username),
        likes (user_id),
        comments (*, profiles!comments_user_id_fkey (username))
      `)
      .order('created_at', { ascending: false });

    hideLoader(feed);

    if (error) {
      console.error('Ошибка загрузки постов:', error);
      return;
    }

    document.querySelectorAll('.post').forEach(p => p.remove());
    posts.forEach(post => renderPost(post));
  }

  function renderPost(post) {
    const likesCount = post.likes ? post.likes.length : 0;
    const isLiked = post.likes && post.likes.some(like => like.user_id === currentUser?.id);
    const isSaved = userSavedPosts.has(post.id);
    const authorName = post.profiles?.username || post.user_id.substring(0, 8);

    const article = document.createElement('article');
    article.className = 'post tab-switch-anim';
    article.dataset.postId = post.id;
    article.dataset.author = authorName;
    
    article.innerHTML = `
      <header>
        <div class="author-info">
          <img src="https://unsplash.com" alt="">
          <span>${escapeHTML(authorName)}</span>
        </div>
        <button class="more-btn">•••</button>
      </header>
      <div class="media-wrap">
        <img src="${escapeHTML(post.image_url)}" alt="">
        <svg class="big-heart" width="76" height="76" fill="currentColor" viewBox="0 0 16 16"><path fill-rule="evenodd" d="M8 1.314C12.438-3.248 23.534 4.735 8 15-7.534 4.736 3.562-3.248 8 1.314"/></svg>
      </div>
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
        <p class="caption"><strong>${escapeHTML(authorName)}</strong> ${escapeHTML(post.caption || '')}</p>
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
        const commentEl = document.createElement('div');
        commentEl.className = 'comment-item';
        commentEl.dataset.commentId = comment.id;
        commentEl.innerHTML = `<span><strong>${escapeHTML(commentAuthor)}</strong> ${escapeHTML(comment.text)}</span>${comment.user_id === currentUser?.id ? '<button class="del-comment">✕</button>' : ''}`;
        commentsList.appendChild(commentEl);
      });
    }

    storiesBar.after(article);
  }

  // ============================================
  // СТОРИС
  // ============================================
  async function loadStories() {
    showLoader(storiesBar);
    const { data: stories, error } = await supabase
      .from('stories').select('*')
      .order('created_at', { ascending: false })
      .limit(10);

    hideLoader(storiesBar);

    if (error) {
      console.error('Ошибка загрузки сторис:', error);
      return;
    }

    storiesBar.innerHTML = '';
    stories.forEach(story => {
      const img = document.createElement('img');
      img.src = story.image_url;
      img.dataset.user = story.username;
      img.dataset.story = story.image_url;
      img.alt = '';
      storiesBar.appendChild(img);
    });
  }

  // ============================================
  // REALTIME
  // ============================================
  function setupRealtimeSubscriptions() {
    supabase
      .channel('posts-channel')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'posts' },
        async (payload) => {
          if (payload.eventType === 'INSERT') {
            const { data: post } = await supabase
              .from('posts')
              .select(`*, profiles!posts_user_id_fkey (username), likes (user_id), comments (*)`)
              .eq('id', payload.new.id).single();
            if (post) renderPost(post);
          } else if (payload.eventType === 'DELETE') {
            const postEl = document.querySelector(`[data-post-id="${payload.old.id}"]`);
            if (postEl) postEl.remove();
          }
        }
      )
      .subscribe();

    supabase
      .channel('likes-channel')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'likes' },
        async (payload) => {
          const postId = payload.new?.post_id || payload.old?.post_id;
          if (!postId) return;
          const { count } = await supabase
            .from('likes').select('*', { count: 'exact', head: true })
            .eq('post_id', postId);
          const postEl = document.querySelector(`[data-post-id="${postId}"]`);
          if (postEl) {
            const countEl = postEl.querySelector('.likes-count span');
            if (countEl) countEl.textContent = count || 0;
          }
        }
      )
      .subscribe();

    supabase
      .channel('comments-channel')
      .on('postgres_changes',
        { event: '*', schema: 'public', table: 'comments' },
        async (payload) => {
          const postId = payload.new?.post_id || payload.old?.post_id;
          if (!postId) return;
          const postEl = document.querySelector(`[data-post-id="${postId}"]`);
          if (!postEl) return;
          const commentsList = postEl.querySelector('.comments-list');

          if (payload.eventType === 'INSERT') {
            let commentAuthor = payload.new.user_id.substring(0, 8);
            const { data: profile } = await supabase
              .from('profiles').select('username')
              .eq('id', payload.new.user_id).single();
            if (profile) commentAuthor = profile.username;

            const commentEl = document.createElement('div');
            commentEl.className = 'comment-item';
            commentEl.dataset.commentId = payload.new.id;
            commentEl.innerHTML = `<span><strong>${escapeHTML(commentAuthor)}</strong> ${escapeHTML(payload.new.text)}</span>${payload.new.user_id === currentUser?.id ? '<button class="del-comment">✕</button>' : ''}`;
            commentsList.appendChild(commentEl);
          } else if (payload.eventType === 'DELETE') {
            const commentEl = commentsList.querySelector(`[data-comment-id="${payload.old.id}"]`);
            if (commentEl) commentEl.remove();
          }
        }
      )
      .subscribe();
  }

  // ============================================
  // НАВИГАЦИЯ
  // ============================================
  document.querySelectorAll('.nav-item').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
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
        contentElements.forEach(el => {
          el.style.opacity = '1';
          el.style.transition = '';
        });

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
  // ПОИСК
  // ============================================
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.toLowerCase().trim();
    document.querySelectorAll('.post').forEach(post => {
      const match = post.dataset.author.toLowerCase().includes(q) ||
                    post.querySelector('.caption').textContent.toLowerCase().includes(q);
      post.hidden = !match;
    });
  });

  document.getElementById('clear-search').addEventListener('click', () => {
    searchInput.value = '';
    document.querySelectorAll('.post').forEach(p => (p.hidden = false));
    searchInput.focus();
  });

  // ============================================
  // ДЕЙСТВИЯ С ПОСТАМИ
  // ============================================
  feed.addEventListener('click', async (e) => {
    const post = e.target.closest('.post');
    if (!post) return;
    if (!currentUser) {
      showAuthModal('signin');
      return;
    }

    const postId = post.dataset.postId;

    if (e.target.closest('.like-btn')) await toggleLike(postId, post);
    if (e.target.closest('.focus-comment-btn')) post.querySelector('.comment-form input').focus();
    if (e.target.closest('.share-btn')) {
      navigator.clipboard?.writeText(window.location.href);
      showToast('Ссылка скопирована');
    }

    const saveBtn = e.target.closest('.save-btn');
    if (saveBtn) await toggleSave(postId, saveBtn);

    if (e.target.closest('.more-btn')) showToast(`Автор: @${post.dataset.author}`);
    
    if (e.target.closest('.del-comment')) {
      const commentId = e.target.closest('.comment-item').dataset.commentId;
      await deleteComment(commentId, e.target.closest('.comment-item'));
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
    setTimeout(() => heart.classList.remove('pop'), 650);
  });

  async function toggleLike(postId, postEl) {
    const btn = postEl.querySelector('.like-btn');
    const isLiked = btn.classList.contains('liked');

    if (isLiked) {
      const { error } = await supabase.from('likes').delete()
        .eq('post_id', postId).eq('user_id', currentUser.id);
      if (error) return;
      btn.classList.remove('liked');
      btn.innerHTML = ICONS.heart;
    } else {
      const { error } = await supabase.from('likes').insert({ post_id: postId, user_id: currentUser.id });
      if (error) return;
      btn.classList.add('liked');
      btn.innerHTML = ICONS.heartFill;
    }
  }

  async function toggleSave(postId, saveBtn) {
    const isSaved = userSavedPosts.has(postId);

    if (isSaved) {
      const { error } = await supabase.from('saves').delete()
        .eq('post_id', postId).eq('user_id', currentUser.id);
      if (error) return;
      userSavedPosts.delete(postId);
      saveBtn.classList.remove('saved');
      saveBtn.innerHTML = ICONS.bookmark;
      showToast('Удалено из избранного');
    } else {
      const { error } = await supabase.from('saves').insert({ post_id: postId, user_id: currentUser.id });
      if (error) return;
      userSavedPosts.add(postId);
      saveBtn.classList.add('saved');
      saveBtn.innerHTML = ICONS.bookmarkFill;
      showToast('Сохранено в избранное');
    }
  }

  feed.addEventListener('submit', async (e) => {
    if (!e.target.classList.contains('comment-form')) return;
    e.preventDefault();
    if (!currentUser) {
      showAuthModal('signin');
      return;
    }
    
    const input = e.target.querySelector('input');
    const text = input.value.trim();
    if (!text) return;

    const post = e.target.closest('.post');
    const postId = post.dataset.postId;
    const contentEl = post.querySelector('.content');

    showLoader(contentEl);
    const { error } = await supabase.from('comments').insert({ 
      post_id: postId, user_id: currentUser.id, text 
    });
    hideLoader(contentEl);

    if (error) {
      showToast('Ошибка добавления комментария');
      return;
    }
    input.value = '';
  });

  async function deleteComment(commentId, commentEl) {
    const { error } = await supabase.from('comments').delete().eq('id', commentId);
    if (error) return;
    commentEl.remove();
  }

  // ============================================
  // СОЗДАНИЕ ПОСТА
  // ============================================
  const createModal = document.getElementById('create-modal');
  const createForm = document.getElementById('create-post-form');
  const imgUrlInput = document.getElementById('post-img-url');
  const previewBox = document.getElementById('preview-box');

  const openCreateBtn = document.getElementById('open-create-btn');
  if (openCreateBtn) {
    openCreateBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (!currentUser) {
        showAuthModal('signin');
        return;
      }
      createModal.classList.add('open');
    });
  }

  const closeModalBtn = document.getElementById('close-modal-btn');
  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', () => createModal.classList.remove('open'));
  }

  if (imgUrlInput) {
    imgUrlInput.addEventListener('input', () => {
      const url = imgUrlInput.value.trim();
      previewBox.innerHTML = url
        ? `<img src="${escapeHTML(url)}" onerror="this.parentElement.innerHTML='<span>Некорректная ссылка</span>'">`
        : '<span>Предпросмотр фото</span>';
    });
  }

  if (createForm) {
    createForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!currentUser) {
        showAuthModal('signin');
        return;
      }
      
      const imgUrl = imgUrlInput.value.trim();
      const caption = document.getElementById('post-caption').value.trim();

      showLoader(createModal);
      const { error } = await supabase.from('posts').insert({
        user_id: currentUser.id,
        image_url: imgUrl,
        caption: caption
      });
      hideLoader(createModal);

      if (error) {
        showToast('Ошибка создания поста');
        return;
      }

      createForm.reset();
      previewBox.innerHTML = '<span>Предпросмотр фото</span>';
      createModal.classList.remove('open');
      showToast('Пост опубликован');
    });
  }

  // ============================================
  // ИСТОРИИ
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
  
  const closeStoryBtn = document.getElementById('close-story-btn');
  if (closeStoryBtn) closeStoryBtn.addEventListener('click', closeStory);
  storyModal.addEventListener('click', (e) => { if (e.target === storyModal) closeStory(); });

  // ============================================
  // КАРУСЕЛЬ БАННЕРОВ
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
      dot.setAttribute('aria-label', `Перейти к баннеру ${idx + 1}`);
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
    let touchEndX = 0;

    bannersTrack.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    }, { passive: true });

    bannersTrack.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      handleSwipe();
      resetAutoplay();
    }, { passive: true });

    function handleSwipe() {
      const diff = touchStartX - touchEndX;
      if (Math.abs(diff) < 50) return;
      if (diff > 0) nextBanner();
      else prevBanner();
    }

    document.addEventListener('keydown', (e) => {
      if (!bannersTrack.offsetParent) return;
      if (e.key === 'ArrowLeft') { prevBanner(); resetAutoplay(); }
      if (e.key === 'ArrowRight') { nextBanner(); resetAutoplay(); }
    });

    updateUI();
    startAutoplay();
  }

  // ============================================
  // ЗАПУСК
  // ============================================
  try {
    await initAuth();
  } catch (err) {
    console.error('Ошибка инициализации:', err);
  }
});
