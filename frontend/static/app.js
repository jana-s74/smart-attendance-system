// ============================================================
// app.js — FaceTrack AI · LibraAI-Style Top Nav Shell
// ============================================================

const PAGES = {
  dashboard: { module: () => DashboardPage, label: 'Dashboard',   icon: '📊' },
  live:      { module: () => LivePage,      label: 'Live Camera', icon: '📹' },
  students:  { module: () => StudentsPage,  label: 'Students',    icon: '👥' },
  analytics: { module: () => AnalyticsPage, label: 'Analytics',   icon: '📈' },
  admin:     { module: () => AdminPage,     label: 'Admin',       icon: '⚙️', hidden: true },
};

const App = {
  _current: null,
  _page:    'dashboard',

  init() {
    const hash = location.hash.replace('#','') || 'dashboard';
    this._page = PAGES[hash] ? hash : 'dashboard';
    this._renderShell();
    this._navigate(this._page);
    window.addEventListener('hashchange', () => {
      const p = location.hash.replace('#','');
      if (PAGES[p] && p !== this._page) this._navigate(p);
    });
  },

  _renderShell() {
    const app = document.getElementById('app');
    app.innerHTML = `
      <!-- Top Navigation Bar -->
      <nav class="topnav" id="topnav">

        <!-- Logo -->
        <a class="nav-logo" href="#dashboard" onclick="App.navigate('dashboard')">
          <div class="nav-logo-icon">🛡</div>
          <div class="nav-logo-text">Face<span>Track</span> AI</div>
        </a>

        <!-- Backend status -->
        <div class="nav-status" id="nav-status">
          <div class="nav-status-dot"></div>
          <span>System Online</span>
        </div>

        <!-- Nav Tabs -->
        <div class="nav-tabs" id="nav-tabs">
          ${Object.entries(PAGES).filter(([_, p]) => !p.hidden).map(([key, p]) => `
            <button class="nav-tab" id="nav-${key}" onclick="App.navigate('${key}')">
              ${key === 'live' ? '<span class="nav-tab-live"></span>' : ''}
              ${p.label}
            </button>
          `).join('')}
        </div>

        <!-- User -->
        <div class="nav-user">
          <div class="nav-avatar">A</div>
          <div class="nav-user-info">
            <div class="nav-user-name">Administrator</div>
            <div class="nav-user-role">Admin</div>
          </div>
        </div>

      </nav>

      <!-- Page Root -->
      <div class="page-wrapper" id="page-root"></div>

      <!-- Toast -->
      <div id="toast-container"></div>
    `;
  },

  navigate(pageKey) {
    location.hash = pageKey;
    this._navigate(pageKey);
  },

  _navigate(pageKey) {
    if (!PAGES[pageKey]) return;
    if (this._current?.unmount) this._current.unmount();

    this._page    = pageKey;
    this._current = PAGES[pageKey].module();

    Object.keys(PAGES).forEach(k => {
      const el = document.getElementById('nav-' + k);
      if (el) el.classList.toggle('active', k === pageKey);
    });

    const root = document.getElementById('page-root');
    if (root) {
      root.innerHTML = this._current.render();
      if (this._current.mount) this._current.mount();
    }
    window.scrollTo(0, 0);
  },

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const icons = { success: '✓', error: '✕', info: 'ℹ' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span style="font-size:15px;flex-shrink:0;">${icons[type]||'ℹ'}</span><span>${message}</span>`;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity='0'; toast.style.transform='translateX(16px)'; toast.style.transition='all .3s';
      setTimeout(()=>toast.remove(),300);
    }, 3500);
  },
};

document.addEventListener('DOMContentLoaded', () => App.init());
