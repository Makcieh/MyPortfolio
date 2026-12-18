(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const VALID_ROUTES = ['home', 'projects', 'experience', 'about'];
  const SCHEME_STORAGE_KEY = 'makci-color-scheme';
  const REPOS_CACHE_KEY = 'makci-starred-repos-v1';
  const REPOS_CACHE_TTL_MS = 5 * 60 * 1000;
  const REPOS_MAX_PAGES = 3;
  const data = window.PORTFOLIO_DATA || {};
  const assets = window.SKETCH_ASSETS || {};

  const root = document.documentElement;
  const body = document.body;
  body.classList.add('is-preload');

  /**
   * Mount crisp inline SVG artwork into every [data-sketch] slot.
   */
  function mountSketches() {
    const slots = document.querySelectorAll('[data-sketch]');
    slots.forEach((slot) => {
      const key = slot.getAttribute('data-sketch');
      const asset = assets[key];
      if (!asset) return;

      const svg = document.createElementNS(SVG_NS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${asset.w} ${asset.h}`);
      svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
      svg.setAttribute('aria-hidden', 'true');
      svg.setAttribute('focusable', 'false');

      const path = document.createElementNS(SVG_NS, 'path');
      path.setAttribute('d', asset.d);

      if (asset.s) {
        // Single-stroke asset (e.g. hand-drawn heading underline)
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', 'currentColor');
      } else {
        path.setAttribute('fill', 'currentColor');
        path.setAttribute('fill-rule', 'evenodd');
      }

      svg.appendChild(path);
      slot.appendChild(svg);

      if (asset.s && typeof path.getTotalLength === 'function') {
        const len = Math.ceil(path.getTotalLength());
        path.style.setProperty('--path-len', String(len));
      }
    });
  }

  let lastRenderedReposKey = '';

  function normalizeDescription(text) {
    if (typeof text !== 'string') return '';
    return text.replace(/^"+|"+$/g, '').trim();
  }

  function isSafeHttpsUrl(url) {
    return typeof url === 'string' && /^https:\/\//i.test(url);
  }

  function readCachedRepos(username) {
    try {
      const raw = window.localStorage.getItem(REPOS_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || parsed.username !== username || !Array.isArray(parsed.repos)) {
        return null;
      }
      return {
        repos: parsed.repos,
        fresh: typeof parsed.ts === 'number' && (Date.now() - parsed.ts) < REPOS_CACHE_TTL_MS,
      };
    } catch {
      return null;
    }
  }

  function writeCachedRepos(username, repos) {
    try {
      window.localStorage.setItem(REPOS_CACHE_KEY, JSON.stringify({
        username,
        ts: Date.now(),
        repos,
      }));
    } catch {
      // Ignore storage errors (e.g. restricted file:// or private browsing)
    }
  }

  /**
   * Render repo links and labels into the 6 hand-drawn sketch boxes.
   * Unused slots remain blank to preserve the original 6-box sketch.
   */
  function renderRepos(repos) {
    const list = Array.isArray(repos) ? repos : [];
    const cards = document.querySelectorAll('[data-repo-index]');
    const normalized = Array.from({ length: cards.length }, (_, i) => {
      const r = list[i];
      if (!r || !r.title || !isSafeHttpsUrl(r.url)) return ['', '', '', ''];
      return [r.title, r.url, r.language || '', normalizeDescription(r.description)];
    });
    const key = JSON.stringify(normalized);
    if (key === lastRenderedReposKey) return;
    lastRenderedReposKey = key;
    cards.forEach((card) => {
      const index = Number(card.getAttribute('data-repo-index'));
      const repo = list[index];
      const content = card.querySelector('.repo-content');
      const hasRepo = Boolean(repo && repo.title && isSafeHttpsUrl(repo.url));

      if (content) content.textContent = '';

      if (hasRepo && content) {
        const nameEl = document.createElement('span');
        nameEl.className = 'repo-name';
        if (repo.title.length > 20) {
          nameEl.setAttribute('data-length', 'xlong');
        } else if (repo.title.length > 13) {
          nameEl.setAttribute('data-length', 'long');
        }
        nameEl.textContent = repo.title;
        content.appendChild(nameEl);

        if (repo.language) {
          const langEl = document.createElement('span');
          langEl.className = 'repo-lang';
          langEl.textContent = repo.language;
          content.appendChild(langEl);
        }

        const desc = normalizeDescription(repo.description);
        const summaryParts = [repo.title];
        if (desc) summaryParts.push(desc);
        const tooltip = summaryParts.join(' — ') + (repo.language ? ` (${repo.language})` : '');
        card.setAttribute('aria-label', `${tooltip} — opens on GitHub`);
        card.setAttribute('title', tooltip);
        card.setAttribute('href', repo.url);
        card.setAttribute('target', '_blank');
        card.setAttribute('rel', 'noopener noreferrer');
        card.removeAttribute('tabindex');
        card.removeAttribute('data-empty');
      } else {
        card.removeAttribute('href');
        card.removeAttribute('target');
        card.removeAttribute('rel');
        card.removeAttribute('title');
        card.setAttribute('aria-label', `GitHub repository slot ${index + 1}`);
        card.setAttribute('tabindex', '-1');
        card.setAttribute('data-empty', 'true');
      }
    });
  }

  /**
   * Fetch repositories owned and starred by githubUsername (newest starred first).
   */
  async function fetchOwnedStarredRepos(username, limit) {
    if (!username || typeof window.fetch !== 'function') return null;
    const ownerLower = username.toLowerCase();
    const collected = [];

    for (let page = 1; page <= REPOS_MAX_PAGES && collected.length < limit; page++) {
      const endpoint = `https://api.github.com/users/${encodeURIComponent(username)}/starred?per_page=100&sort=created&direction=desc&page=${page}`;
      const res = await window.fetch(endpoint, {
        headers: { Accept: 'application/vnd.github+json' },
      });
      if (!res.ok) return null;

      const items = await res.json();
      if (!Array.isArray(items) || items.length === 0) break;

      for (const item of items) {
        if (!item || item.private || !item.owner || typeof item.owner.login !== 'string') continue;
        if (item.owner.login.toLowerCase() !== ownerLower) continue;
        if (!item.name || !isSafeHttpsUrl(item.html_url)) continue;

        collected.push({
          title: item.name,
          url: item.html_url,
          description: normalizeDescription(item.description),
          language: typeof item.language === 'string' ? item.language : '',
        });
        if (collected.length >= limit) break;
      }

      if (items.length < 100) break;
    }

    return collected;
  }

  async function refreshRepos({ force = false } = {}) {
    const username = typeof data.githubUsername === 'string' ? data.githubUsername.trim() : '';
    const limit = document.querySelectorAll('[data-repo-index]').length || 6;
    if (!username) return;

    if (!force) {
      const cached = readCachedRepos(username);
      if (cached && cached.fresh) return;
    }

    try {
      const live = await fetchOwnedStarredRepos(username, limit);
      if (live) {
        writeCachedRepos(username, live);
        renderRepos(live);
      }
    } catch {
      // Keep cached or fallback repos silently when offline or rate-limited
    }
  }

  function bindRepos() {
    const username = typeof data.githubUsername === 'string' ? data.githubUsername.trim() : '';
    const cards = document.querySelectorAll('[data-repo-index]');

    cards.forEach((card) => {
      card.addEventListener('click', (event) => {
        if (card.hasAttribute('href')) return;
        event.preventDefault();
        // Subtle tactile bounce when a blank sketch slot is clicked
        card.classList.remove('is-popping');
        void card.offsetWidth;
        card.classList.add('is-popping');
        window.setTimeout(() => card.classList.remove('is-popping'), 130);
      });
    });

    const cached = username ? readCachedRepos(username) : null;
    const initial = cached ? cached.repos : (Array.isArray(data.repos) ? data.repos : []);
    renderRepos(initial);

    if (!cached || !cached.fresh) {
      refreshRepos();
    }
  }

  function parseRouteFromHash() {
    const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
    return VALID_ROUTES.includes(raw) ? raw : 'home';
  }

  function setRoute(route, { updateHash = true } = {}) {
    const next = VALID_ROUTES.includes(route) ? route : 'home';
    const prev = body.getAttribute('data-route');

    body.setAttribute('data-route', next);

    if (data.routes && data.routes[next] && data.routes[next].title) {
      document.title = data.routes[next].title;
    }

    // Update nav aria-current and tab order
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      const target = btn.getAttribute('data-nav');
      const isCurrent = target === next;
      btn.setAttribute('aria-current', isCurrent ? 'page' : 'false');

      if (next === 'home') {
        btn.removeAttribute('tabindex');
        btn.setAttribute('aria-label', btn.querySelector('.label')?.textContent || target);
        btn.removeAttribute('title');
      } else if (isCurrent) {
        btn.removeAttribute('tabindex');
        btn.setAttribute('aria-label', `${btn.querySelector('.label')?.textContent || target} — back to home`);
        btn.setAttribute('title', 'Back to home');
      } else {
        btn.setAttribute('tabindex', '-1');
      }
    });

    // Update home signature button accessibility state
    const homeBtn = document.querySelector('[data-home-btn]');
    if (homeBtn) {
      if (next === 'home') {
        homeBtn.setAttribute('aria-label', 'Makci');
        homeBtn.removeAttribute('title');
        homeBtn.setAttribute('tabindex', '-1');
      } else {
        homeBtn.setAttribute('aria-label', 'Makci — back to home');
        homeBtn.setAttribute('title', 'Back to home');
        homeBtn.removeAttribute('tabindex');
      }
    }

    // Toggle visible view sections
    VALID_ROUTES.forEach((name) => {
      const el = document.getElementById(`view-${name}`);
      if (!el) return;
      const active = name === next;
      el.classList.toggle('is-active', active);
      el.hidden = !active;
    });

    if (updateHash) {
      const targetHash = next === 'home' ? '' : `#${next}`;
      if (window.location.hash !== targetHash) {
        try {
          if (next === 'home') {
            window.history.pushState({ route: next }, '', window.location.pathname + window.location.search);
          } else {
            window.history.pushState({ route: next }, '', targetHash);
          }
        } catch {
          window.location.hash = next === 'home' ? '#home' : targetHash;
        }
      }
    }

    if (prev && prev !== next && next === 'home') {
      const returnBtn = document.querySelector(`[data-nav="${prev}"]`);
      if (returnBtn && document.activeElement === document.body) {
        returnBtn.focus({ preventScroll: true });
      }
    }
  }

  function bindNavigation() {
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-nav');
        const current = body.getAttribute('data-route');
        // Clicking the active subpage heading returns to Home
        setRoute(current === target ? 'home' : target);
      });
    });

    const homeBtn = document.querySelector('[data-home-btn]');
    if (homeBtn) {
      homeBtn.addEventListener('click', () => {
        if (body.getAttribute('data-route') !== 'home') {
          setRoute('home');
        }
      });
    }

    window.addEventListener('popstate', () => {
      setRoute(parseRouteFromHash(), { updateHash: false });
    });

    window.addEventListener('hashchange', () => {
      setRoute(parseRouteFromHash(), { updateHash: false });
    });

    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && body.getAttribute('data-route') !== 'home') {
        setRoute('home');
      }
    });
  }

  function getColorScheme() {
    return root.getAttribute('data-color-scheme') === 'dark' ? 'dark' : 'light';
  }

  function setColorScheme(scheme, { persist = true } = {}) {
    const next = scheme === 'dark' ? 'dark' : 'light';
    root.setAttribute('data-color-scheme', next);

    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', next === 'dark' ? '#16181a' : '#ffffff');
    }

    const toggle = document.querySelector('[data-theme-toggle]');
    if (toggle) {
      const isDark = next === 'dark';
      toggle.setAttribute('aria-pressed', String(isDark));
      toggle.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
      toggle.setAttribute('title', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      const label = toggle.querySelector('.label');
      if (label) label.textContent = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    }

    if (persist) {
      try {
        window.localStorage.setItem(SCHEME_STORAGE_KEY, next);
      } catch {
        // Ignore storage errors (e.g. restricted file:// or private browsing)
      }
    }
  }

  function toggleColorScheme() {
    setColorScheme(getColorScheme() === 'dark' ? 'light' : 'dark');
  }

  function bindThemeToggle() {
    const toggle = document.querySelector('[data-theme-toggle]');
    if (toggle) {
      toggle.addEventListener('click', toggleColorScheme);
    }
    setColorScheme(getColorScheme(), { persist: false });
  }

  // Expose minimal hooks for the future hidden professional-mode toggle
  window.MakciPortfolio = {
    navigate: (route) => setRoute(route),
    getRoute: () => body.getAttribute('data-route'),
    setColorScheme,
    toggleColorScheme,
    getColorScheme,
    refreshRepos: () => refreshRepos({ force: true }),
  };

  mountSketches();
  bindRepos();
  bindNavigation();
  bindThemeToggle();
  setRoute(parseRouteFromHash(), { updateHash: false });

  // Enable transitions after first painted frame
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      body.classList.remove('is-preload');
    });
  });
})();
