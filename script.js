document.addEventListener('DOMContentLoaded', async () => {
  if (!window.supabaseClient) {
    console.error('❌ Supabase не инициализирован! Проверь supabase.js');
    return;
  }

  const supabase = window.supabaseClient;

  const ICONS = {
    heart: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="m8 2.748-.717-.737C5.6.281 2.514.878 1.4 3.053c-.523 1.023-.641 2.5.314 4.385.92 1.815 2.834 3.989 6.286 6.357 3.452-2.368 5.365-4.542 6.286-6.357.955-1.886.838-3.362.314-4.385C13.486.878 10.4.28 8.717 2.01zM8 15C-7.333 4.868 3.279-3.04 7.824 1.143q.09.083.176.171a3 3 0 0 1 .176-.17c1.26-1.032 3.064-1.734 4.625-1.821 1.522-.085 2.869.423 3.68 1.3 1.115 1.202 1.4 2.978.353 5.07-1.047 2.092-3.119 4.432-6.319 6.727z"/></svg>',
    heartFill: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path fill-rule="evenodd" d="M8 1.314C12.438-3.248 23.534 4.735 8 15-7.534 4.736 3.562-3.248 8 1.314"/></svg>',
    chat: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M2.678 11.894a1 1 0 0 1 .287.801 11 11 0 0 1-.398 2c1.395-.323 2.247-.697 2.634-.893a1 1 0 0 1 .71-.074A8 8 0 0 0 8 14c3.996 0 7-2.807 7-6s-3.004-6-7-6-7 2.808-7 6c0 1.468.617 2.83 1.678 3.894m-.493 3.905a22 22 0 0 1-.713.129c-.2.032-.352-.176-.273-.362a10 10 0 0 0 .244-.637l.003-.01c.248-.72.45-1.548.524-2.319C.743 11.37 0 9.76 0 8c0-3.866 3.582-7 8-7s8 3.134 8 7-3.582 7-8 7a9 9 0 0 1-2.347-.306c-.52.263-1.639.742-3.468 1.105"/></svg>',
    send: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M15.854.146a.5.5 0 0 1 .11.54l-5.819 14.547a.75.75 0 0 1-1.329.124l-3.178-4.995L.643 7.184a.75.75 0 0 1 .124-1.33L15.314.037a.5.5 0 0 1 .54.11ZM6.636 10.07l2.761 4.338L14.13 2.576zm6.787-8.201L1.591 6.602l4.339 2.76z"/></svg>',
    bookmark: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M2 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v13.5a.5.5 0 0 1-.777.416L8 13.101l-5.223 2.815A.5.5 0 0 1 2 15.5zm2-1a1 1 0 0 0-1 1v12.566l4.723-2.482a.5.5 0 0 1 .554 0L13 14.566V2a1 1 0 0 0-1-1z"/></svg>',
    bookmarkFill: '<svg width="20" height="20" fill="currentColor" viewBox="0 0 16 16"><path d="M2 2v13.5a.5.5 0 0 0 .74.439L8 13.069l5.26 2.87A.5.5 0 0 0 14 15.5V2a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2"/></svg>'
  };

  function hydrateIcons(root = document) {
    root.querySelectorAll('.like-btn').forEach(b => (b.innerHTML = ICONS.heart));
    root.querySelectorAll('.focus-comment-btn').forEach(b => (b.innerHTML = ICONS.chat));
    root.querySelectorAll('.share-btn').forEach(b => (b.innerHTML = ICONS.send));
    root.querySelectorAll('.save-btn').forEach(b => (b.innerHTML = ICONS.bookmark));
  }

  const feed = document.getElementById('feed');
  const searchBar = document.getElementById('search-bar');
  const searchInput = document.getElementById('search-input');
  const storiesBar = document.getElementById('stories-bar');
  const profileView = document.getElementById('profile-view');
  const profileGrid = document.getElementById('profile-grid');
  const toast = document.getElementById('toast');

  let currentUser = null;
  let toastTimer;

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

  // ============================================
  // АВТОРИЗАЦИЯ
  // ============================================
  async function initAuth() {
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
      currentUser = session.user;
      console.log('✅ Пользователь авторизован:', currentUser.id);
      await loadUserData();
      document.getElementById('auth-modal')?.classList.remove('open');
    } else {
      console.log('🔐 Пользователь не авторизован');
      showAuthModal();
    }
  }

  async function loadUserData() {
    const { data: profile } = await supabase
      .from('profiles')
      .select('username')
      .eq('id', currentUser.id)
      .single();

    if (profile) {
      currentUser.username = profile.username;
      const usernameEl = document.getElementById('profile-username');
      if (usernameEl) usernameEl.textContent = profile.username;
    }

    await loadSavedStatuses();
    await loadPosts();
    await loadStories();
    hydrateIcons();
    setupRealtimeSubscriptions();
  }

  // Загружаем какие посты сохранены у пользователя
  let userSavedPosts = new Set();
  async function loadSavedStatuses() {
    const { data: saves } = await supabase
      .from('saves')
      .select('post_id')
      .eq('user_id', currentUser.id);
    
    if (saves) {
      userSavedPosts = new Set(saves.map(s => s.post_id));
    }
  }

  function showAuthModal() {
    document.getElementById('auth-modal')?.classList.add('open');
  }

  function hideAuthModal() {
    document.getElementById('auth-modal')?.classList.remove('open');
  }

  // Переключение вкладок
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      const target = tab.dataset.tab;
      const signinForm = document.getElementById('signin-form');
      const signupForm = document.getElementById('signup-form');
      const verifyForm = document.getElementById('verify-form');
      
      if (signinForm) signinForm.classList.toggle('hidden', target !== 'signin');
      if (signupForm) signupForm.classList.toggle('hidden', target !== 'signup');
      if (verifyForm) verifyForm.classList.add('hidden');
      
      ['signin-error', 'signup-error', 'verify-error'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '';
      });
    });
  });

  // Вход
  const signinForm = document.getElementById('signin-form');
  if (signinForm) {
    signinForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const email = document.getElementById('signin-email').value.trim();
      const password = document.getElementById('signin-password').value;
      const captchaToken = window.grecaptcha ? grecaptcha.getResponse() : '';
      const errorEl = document.getElementById('signin-error');
      const submitBtn = e.target.querySelector('.auth-submit');

      if (!captchaToken) {
        if (errorEl) errorEl.textContent = 'Пожалуйста, подтвердите что вы не робот';
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Вход...';
      if (errorEl) errorEl.textContent = '';

      try {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;

        currentUser = data.user;
        hideAuthModal();
        if (window.grecaptcha) grecaptcha.reset();
        showToast('Добро пожаловать!');
        await loadUserData();
      } catch (error) {
        if (errorEl) errorEl.textContent = error.message;
        if (window.grecaptcha) grecaptcha.reset();
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Войти';
      }
    });
  }

  // Регистрация
  const signupForm = document.getElementById('signup-form');
  if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const username = document.getElementById('signup-username').value.trim().toLowerCase();
      const email = document.getElementById('signup-email').value.trim();
      const password = document.getElementById('signup-password').value;
      const captchaToken = window.grecaptcha ? grecaptcha.getResponse() : '';
      const errorEl = document.getElementById('signup-error');
      const submitBtn = e.target.querySelector('.auth-submit');

      if (!captchaToken) {
        if (errorEl) errorEl.textContent = 'Пожалуйста, подтвердите что вы не робот';
        return;
      }

      if (username.length < 3) {
        if (errorEl) errorEl.textContent = 'Имя пользователя должно быть минимум 3 символа';
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Регистрация...';
      if (errorEl) errorEl.textContent = '';

      try {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { username } }
        });

        if (error) throw error;

        if (data.user && !data.session) {
          // Требуется подтверждение email
          document.getElementById('verify-email').textContent = email;
          document.getElementById('signup-form').classList.add('hidden');
          document.getElementById('verify-form').classList.remove('hidden');
          
          // Сохраняем данные для подтверждения
          window._pendingVerify = { email, password, username };
          
          if (window.grecaptcha) grecaptcha.reset();
          showToast('Код подтверждения отправлен на email');
        } else {
          currentUser = data.user;
          await createProfile(currentUser.id, username);
          hideAuthModal();
          if (window.grecaptcha) grecaptcha.reset();
          showToast('Аккаунт создан!');
          await loadUserData();
        }
      } catch (error) {
        if (errorEl) errorEl.textContent = error.message;
        if (window.grecaptcha) grecaptcha.reset();
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Зарегистрироваться';
      }
    });
  }

  async function createProfile(userId, username) {
    const { error } = await supabase
      .from('profiles')
      .upsert({ id: userId, username });
    
    if (error) console.error('Ошибка создания профиля:', error);
  }

  // Верификация email
  const verifyForm = document.getElementById('verify-form');
  if (verifyForm) {
    verifyForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = document.getElementById('verify-code').value.trim();
      const errorEl = document.getElementById('verify-error');
      const submitBtn = e.target.querySelector('.auth-submit');
      const pending = window._pendingVerify;

      if (!pending) {
        if (errorEl) errorEl.textContent = 'Сессия истекла, начните заново';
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
        await createProfile(currentUser.id, pending.username);
        delete window._pendingVerify;

        hideAuthModal();
        showToast('Email подтверждён!');
        await loadUserData();
      } catch (error) {
        if (errorEl) errorEl.textContent = error.message;
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Подтвердить';
      }
    });
  }

  // Повторная отправка кода
  const resendBtn = document.getElementById('resend-btn');
  if (resendBtn) {
    resendBtn.addEventListener('click', async () => {
      const pending = window._pendingVerify;
      if (!pending) return;

      resendBtn.disabled = true;
      resendBtn.textContent = 'Отправляем...';

      try {
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email: pending.email
        });

        if (error) throw error;
        showToast('Код отправлен повторно');
      } catch (error) {
        showToast('Ошибка: ' + error.message);
      } finally {
        resendBtn.disabled = false;
        resendBtn.textContent = 'Отправить код повторно';
      }
    });
  }

  // Выход
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await supabase.auth.signOut();
      currentUser = null;
      userSavedPosts.clear();
      showToast('Вы вышли из аккаунта');
      
      document.querySelectorAll('.post').forEach(p => p.remove());
      storiesBar.innerHTML = '';
      showAuthModal();
    });
  }

  // ============================================
  // ЗАГРУЗКА ПОСТОВ
  // ============================================
  async function loadPosts() {
    const { data: posts, error } = await supabase
      .from('posts')
      .select(`
        *,
        profiles!posts_user_id_fkey (username),
        likes (user_id),
        comments (*, profiles!comments_user_id_fkey (username))
      `)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Ошибка загрузки постов:', error);
      return;
    }

    const existingPosts = document.querySelectorAll('.post');
    existingPosts.forEach(p => p.remove());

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
  // ЗАГРУЗКА СТОРИС
  // ============================================
  async function loadStories() {
    const { data: stories, error } = await supabase
      .from('stories')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);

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
  // REALTIME ПОДПИСКА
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
              .eq('id', payload.new.id)
              .single();
            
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
            .from('likes')
            .select('*', { count: 'exact', head: true })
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
              .from('profiles')
              .select('username')
              .eq('id', payload.new.user_id)
              .single();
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
      const oldActive = document.querySelector('.nav-item.active');
      document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
      link.classList.add('active');

      const tab = link.dataset.tab;
      const posts = Array.from(document.querySelectorAll('.post'));

      const contentElements = [searchBar, storiesBar, profileView, document.querySelector('.banners-carousel'), ...posts].filter(el => el && !el.hidden);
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
        const bannersCarousel = document.querySelector('.banners-carousel');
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
      showAuthModal();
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
      showAuthModal();
      return;
    }
    
    const input = e.target.querySelector('input');
    const text = input.value.trim();
    if (!text) return;

    const post = e.target.closest('.post');
    const postId = post.dataset.postId;

    const { error } = await supabase.from('comments').insert({ 
      post_id: postId, user_id: currentUser.id, text 
    });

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
        showAuthModal();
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
        showAuthModal();
        return;
      }
      
      const imgUrl = imgUrlInput.value.trim();
      const caption = document.getElementById('post-caption').value.trim();

      const { error } = await supabase.from('posts').insert({
        user_id: currentUser.id,
        image_url: imgUrl,
        caption: caption
      });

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
    const banners = bannersTrack.querySelectorAll('.banner-card');
    const prevBtn = document.getElementById('carousel-prev');
    const nextBtn = document.getElementById('carousel-next');
    const dotsContainer = document.getElementById('carousel-dots');
    let currentBanner = 0;
    let autoplayInterval;

    banners.forEach((_, idx) => {
      const dot = document.createElement('div');
      dot.className = 'carousel-dot' + (idx === 0 ? ' active' : '');
      dot.addEventListener('click', () => {
        goToBanner(idx);
        resetAutoplay();
      });
      dotsContainer.appendChild(dot);
    });

    function updateDots() {
      dotsContainer.querySelectorAll('.carousel-dot').forEach((dot, idx) => {
        dot.classList.toggle('active', idx === currentBanner);
      });
    }

    function goToBanner(index) {
      currentBanner = index;
      const offset = -index * (banners[0].offsetWidth + 16);
      bannersTrack.style.transform = `translateX(${offset}px)`;
      updateDots();
    }

    function nextBanner() {
      currentBanner = (currentBanner + 1) % banners.length;
      goToBanner(currentBanner);
    }

    function prevBanner() {
      currentBanner = (currentBanner - 1 + banners.length) % banners.length;
      goToBanner(currentBanner);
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

    startAutoplay();

    let touchStartX = 0;
    let touchEndX = 0;

    bannersTrack.addEventListener('touchstart', (e) => {
      touchStartX = e.changedTouches[0].screenX;
    });

    bannersTrack.addEventListener('touchend', (e) => {
      touchEndX = e.changedTouches[0].screenX;
      handleSwipe();
      resetAutoplay();
    });

    function handleSwipe() {
      if (touchEndX < touchStartX - 50) nextBanner();
      if (touchEndX > touchStartX + 50) prevBanner();
    }
  }

  function escapeHTML(str) {
    return str.replace(/[&<>'"]/g, tag => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      "'": '&#39;',
      '"': '&quot;'
    }[tag]));
  }

  // ============================================
  // ЗАПУСК
  // ============================================
  initAuth();
});
