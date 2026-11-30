// ==================== PULSE SOCIAL NETWORK ====================
// Red social simple creada desde cero - Vanilla JS + localStorage

const STORAGE_KEYS = {
  USERS: 'pulse_users',
  POSTS: 'pulse_posts',
  CURRENT_USER: 'pulse_current_user',
  THEME: 'pulse_theme'
};

// ==================== UTILITIES ====================

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function getAvatar(name) {
  // Genera un avatar con iniciales usando UI Avatars
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=0ea5e9&color=fff&size=128&bold=true`;
}

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (seconds < 60) return 'ahora';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(dateStr).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

function showToast(message, duration = 2500) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.remove('opacity-0');
  toast.classList.add('opacity-100');
  setTimeout(() => {
    toast.classList.remove('opacity-100');
    toast.classList.add('opacity-0');
  }, duration);
}

// ==================== DATA LAYER ====================

function getUsers() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]');
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
}

function getPosts() {
  return JSON.parse(localStorage.getItem(STORAGE_KEYS.POSTS) || '[]');
}

function savePosts(posts) {
  localStorage.setItem(STORAGE_KEYS.POSTS, JSON.stringify(posts));
}

function getCurrentUser() {
  const id = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
  if (!id) return null;
  return getUsers().find(u => u.id === id) || null;
}

function setCurrentUser(userId) {
  if (userId) {
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER, userId);
  } else {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
  }
}

// ==================== AUTH ====================

function register(name, username, password) {
  const users = getUsers();
  username = username.toLowerCase().trim();
  
  if (users.find(u => u.username === username)) {
    return { success: false, error: 'Ese usuario ya existe' };
  }
  
  if (username.length < 3) {
    return { success: false, error: 'El usuario debe tener al menos 3 caracteres' };
  }
  
  const user = {
    id: generateId(),
    name: name.trim(),
    username,
    password, // En producción esto debería estar hasheado
    avatar: getAvatar(name),
    createdAt: new Date().toISOString()
  };
  
  users.push(user);
  saveUsers(users);
  setCurrentUser(user.id);
  return { success: true, user };
}

function login(username, password) {
  const users = getUsers();
  const user = users.find(u => u.username === username.toLowerCase().trim() && u.password === password);
  
  if (!user) {
    return { success: false, error: 'Usuario o contraseña incorrectos' };
  }
  
  setCurrentUser(user.id);
  return { success: true, user };
}

function logout() {
  setCurrentUser(null);
  render();
}

// ==================== POSTS ====================

function createPost(content) {
  const user = getCurrentUser();
  if (!user || !content.trim()) return;
  
  const posts = getPosts();
  const post = {
    id: generateId(),
    userId: user.id,
    content: content.trim(),
    likes: [],
    comments: [],
    createdAt: new Date().toISOString()
  };
  
  posts.unshift(post);
  savePosts(posts);
  return post;
}

function toggleLike(postId) {
  const user = getCurrentUser();
  if (!user) return;
  
  const posts = getPosts();
  const post = posts.find(p => p.id === postId);
  if (!post) return;
  
  const idx = post.likes.indexOf(user.id);
  if (idx === -1) {
    post.likes.push(user.id);
  } else {
    post.likes.splice(idx, 1);
  }
  
  savePosts(posts);
  renderFeed();
}

function addComment(postId, text) {
  const user = getCurrentUser();
  if (!user || !text.trim()) return;
  
  const posts = getPosts();
  const post = posts.find(p => p.id === postId);
  if (!post) return;
  
  post.comments.push({
    id: generateId(),
    userId: user.id,
    text: text.trim(),
    createdAt: new Date().toISOString()
  });
  
  savePosts(posts);
  renderFeed();
}

function deletePost(postId) {
  const user = getCurrentUser();
  if (!user) return;
  
  let posts = getPosts();
  const post = posts.find(p => p.id === postId);
  if (!post || post.userId !== user.id) return;
  
  posts = posts.filter(p => p.id !== postId);
  savePosts(posts);
  renderFeed();
  showToast('Publicación eliminada');
}

// ==================== RENDER ====================

function render() {
  const user = getCurrentUser();
  
  if (user) {
    document.getElementById('auth-section').classList.add('hidden');
    document.getElementById('app-section').classList.remove('hidden');
    document.getElementById('nav-user').classList.remove('hidden');
    document.getElementById('nav-user').classList.add('flex');
    document.getElementById('mobile-nav').classList.remove('hidden');
    
    document.getElementById('nav-avatar').src = user.avatar;
    document.getElementById('nav-username').textContent = '@' + user.username;
    document.getElementById('create-avatar').src = user.avatar;
    
    renderFeed();
  } else {
    document.getElementById('auth-section').classList.remove('hidden');
    document.getElementById('app-section').classList.add('hidden');
    document.getElementById('nav-user').classList.add('hidden');
    document.getElementById('nav-user').classList.remove('flex');
    document.getElementById('mobile-nav').classList.add('hidden');
  }
}

function renderFeed() {
  const feed = document.getElementById('feed');
  const empty = document.getElementById('empty-feed');
  const posts = getPosts();
  const users = getUsers();
  const currentUser = getCurrentUser();
  
  if (posts.length === 0) {
    feed.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  
  empty.classList.add('hidden');
  
  feed.innerHTML = posts.map(post => {
    const author = users.find(u => u.id === post.userId) || { name: 'Usuario eliminado', username: 'unknown', avatar: getAvatar('?') };
    const isLiked = currentUser && post.likes.includes(currentUser.id);
    const isOwner = currentUser && post.userId === currentUser.id;
    
    return `
      <article class="post-card bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-4 fade-in" data-id="${post.id}">
        <div class="flex items-start gap-3">
          <img src="${author.avatar}" alt="${author.name}" class="w-10 h-10 rounded-full object-cover flex-shrink-0" />
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-semibold text-sm">${author.name}</span>
              <span class="text-gray-400 text-sm">@${author.username}</span>
              <span class="text-gray-400 text-xs">· ${timeAgo(post.createdAt)}</span>
              ${isOwner ? `
                <button onclick="deletePost('${post.id}')" class="ml-auto text-gray-400 hover:text-red-500 transition text-sm" title="Eliminar">
                  <i class="fas fa-trash-alt"></i>
                </button>
              ` : ''}
            </div>
            <p class="mt-1 text-[15px] leading-relaxed whitespace-pre-wrap break-words">${escapeHtml(post.content)}</p>
            
            <!-- Actions -->
            <div class="flex items-center gap-6 mt-3">
              <button onclick="toggleLike('${post.id}')" class="like-btn flex items-center gap-1.5 text-sm ${isLiked ? 'liked text-red-500' : 'text-gray-500 dark:text-gray-400'} hover:text-red-500 transition">
                <i class="${isLiked ? 'fas' : 'far'} fa-heart"></i>
                <span>${post.likes.length || ''}</span>
              </button>
              <button onclick="toggleComments('${post.id}')" class="flex items-center gap-1.5 text-sm text-gray-500 dark:text-gray-400 hover:text-primary-500 transition">
                <i class="far fa-comment"></i>
                <span>${post.comments.length || ''}</span>
              </button>
            </div>
            
            <!-- Comments Section -->
            <div id="comments-${post.id}" class="mt-3 hidden">
              <div class="space-y-2 mb-3">
                ${post.comments.map(c => {
                  const cAuthor = users.find(u => u.id === c.userId) || { name: '?', avatar: getAvatar('?') };
                  return `
                    <div class="flex gap-2 text-sm">
                      <img src="${cAuthor.avatar}" class="w-6 h-6 rounded-full flex-shrink-0" />
                      <div class="bg-gray-100 dark:bg-gray-700 rounded-xl px-3 py-1.5 flex-1">
                        <span class="font-medium text-xs">${cAuthor.name}</span>
                        <p class="text-[13px]">${escapeHtml(c.text)}</p>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
              <div class="flex gap-2">
                <input type="text" id="comment-input-${post.id}" placeholder="Escribe un comentario..."
                  class="flex-1 px-3 py-2 text-sm rounded-full border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-primary-500"
                  onkeydown="if(event.key==='Enter') submitComment('${post.id}')" />
                <button onclick="submitComment('${post.id}')"
                  class="px-3 py-2 rounded-full bg-primary-500 text-white text-sm hover:bg-primary-600 transition">
                  <i class="fas fa-paper-plane"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function toggleComments(postId) {
  const el = document.getElementById(`comments-${postId}`);
  el.classList.toggle('hidden');
}

function submitComment(postId) {
  const input = document.getElementById(`comment-input-${postId}`);
  const text = input.value.trim();
  if (!text) return;
  addComment(postId, text);
  showToast('Comentario agregado');
}

// ==================== THEME ====================

function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEYS.THEME);
  if (saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
    document.documentElement.classList.add('dark');
  }
}

function toggleTheme() {
  document.documentElement.classList.toggle('dark');
  const isDark = document.documentElement.classList.contains('dark');
  localStorage.setItem(STORAGE_KEYS.THEME, isDark ? 'dark' : 'light');
}

// ==================== EVENT LISTENERS ====================

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  render();
  
  // Theme toggle
  document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
  
  // Auth tabs
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  
  tabLogin.addEventListener('click', () => {
    tabLogin.classList.add('bg-white', 'dark:bg-gray-600', 'shadow-sm');
    tabLogin.classList.remove('text-gray-500', 'dark:text-gray-400');
    tabRegister.classList.remove('bg-white', 'dark:bg-gray-600', 'shadow-sm');
    tabRegister.classList.add('text-gray-500', 'dark:text-gray-400');
    loginForm.classList.remove('hidden');
    registerForm.classList.add('hidden');
    document.getElementById('auth-error').classList.add('hidden');
  });
  
  tabRegister.addEventListener('click', () => {
    tabRegister.classList.add('bg-white', 'dark:bg-gray-600', 'shadow-sm');
    tabRegister.classList.remove('text-gray-500', 'dark:text-gray-400');
    tabLogin.classList.remove('bg-white', 'dark:bg-gray-600', 'shadow-sm');
    tabLogin.classList.add('text-gray-500', 'dark:text-gray-400');
    registerForm.classList.remove('hidden');
    loginForm.classList.add('hidden');
    document.getElementById('auth-error').classList.add('hidden');
  });
  
  // Login
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;
    const result = login(username, password);
    
    if (result.success) {
      showToast('¡Bienvenido de nuevo!');
      render();
    } else {
      const err = document.getElementById('auth-error');
      err.textContent = result.error;
      err.classList.remove('hidden');
    }
  });
  
  // Register
  registerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const username = document.getElementById('reg-username').value;
    const password = document.getElementById('reg-password').value;
    const result = register(name, username, password);
    
    if (result.success) {
      showToast('¡Cuenta creada con éxito!');
      render();
    } else {
      const err = document.getElementById('auth-error');
      err.textContent = result.error;
      err.classList.remove('hidden');
    }
  });
  
  // Logout
  document.getElementById('logout-btn').addEventListener('click', () => {
    logout();
    showToast('Sesión cerrada');
  });
  
  // Create post
  const postContent = document.getElementById('post-content');
  const postBtn = document.getElementById('post-btn');
  const charCount = document.getElementById('char-count');
  
  postContent.addEventListener('input', () => {
    const len = postContent.value.length;
    charCount.textContent = `${len}/500`;
    postBtn.disabled = len === 0 || len > 500;
  });
  
  postBtn.addEventListener('click', () => {
    const content = postContent.value;
    if (!content.trim()) return;
    createPost(content);
    postContent.value = '';
    charCount.textContent = '0/500';
    postBtn.disabled = true;
    renderFeed();
    showToast('¡Publicado!');
  });
  
  // Mobile create button focuses the textarea
  document.getElementById('mobile-create')?.addEventListener('click', () => {
    postContent.focus();
    postContent.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  
  // Seed demo data if empty
  if (getUsers().length === 0) {
    seedDemoData();
  }
});

// ==================== DEMO DATA ====================

function seedDemoData() {
  const demoUsers = [
    { id: 'demo1', name: 'Ana García', username: 'ana', password: 'demo', avatar: getAvatar('Ana García'), createdAt: new Date().toISOString() },
    { id: 'demo2', name: 'Carlos Ruiz', username: 'carlos', password: 'demo', avatar: getAvatar('Carlos Ruiz'), createdAt: new Date().toISOString() },
    { id: 'demo3', name: 'María López', username: 'maria', password: 'demo', avatar: getAvatar('María López'), createdAt: new Date().toISOString() }
  ];
  
  saveUsers(demoUsers);
  
  const now = Date.now();
  const demoPosts = [
    {
      id: 'p1',
      userId: 'demo1',
      content: '¡Hola a todos! 👋 Acabo de unirme a Pulse. Esta red social se ve genial 🔥',
      likes: ['demo2', 'demo3'],
      comments: [
        { id: 'c1', userId: 'demo2', text: '¡Bienvenida Ana!', createdAt: new Date(now - 3600000).toISOString() }
      ],
      createdAt: new Date(now - 7200000).toISOString()
    },
    {
      id: 'p2',
      userId: 'demo2',
      content: '¿Alguien más está emocionado con los nuevos proyectos de IA? El futuro se ve increíble 🤖✨',
      likes: ['demo1'],
      comments: [],
      createdAt: new Date(now - 14400000).toISOString()
    },
    {
      id: 'p3',
      userId: 'demo3',
      content: 'Tip del día: toma agua, estírate y recuerda que el progreso no siempre es lineal. ¡Tú puedes! 💪',
      likes: ['demo1', 'demo2'],
      comments: [
        { id: 'c2', userId: 'demo1', text: 'Necesitaba leer esto hoy ❤️', createdAt: new Date(now - 1800000).toISOString() }
      ],
      createdAt: new Date(now - 28800000).toISOString()
    }
  ];
  
  savePosts(demoPosts);
}
