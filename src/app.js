(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const VALID_ROUTES = ['home', 'projects', 'experience', 'about'];
  const SCHEME_STORAGE_KEY = 'makci-color-scheme';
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

  /**
   * Populate pinned repo links and labels from PORTFOLIO_DATA.
   * Empty entries stay blank to match the original hand-drawn boxes.
   */
  function bindRepos() {
    const repos = Array.isArray(data.repos) ? data.repos : [];
    const cards = document.querySelectorAll('[data-repo-index]');

    cards.forEach((card) => {
      const index = Number(card.getAttribute('data-repo-index'));
      const repo = repos[index];
      const content = card.querySelector('.repo-content');

      if (repo && repo.title && content) {
        content.textContent = '';

        const nameEl = document.createElement('span');
        nameEl.className = 'repo-name';
        nameEl.textContent = repo.title;
        content.appendChild(nameEl);

        if (repo.language) {
          const langEl = document.createElement('span');
          langEl.className = 'repo-lang';
          langEl.textContent = repo.language;
          content.appendChild(langEl);
        }

        const summaryParts = [repo.title];
        if (repo.description) summaryParts.push(repo.description);
        const tooltip = summaryParts.join(' — ') + (repo.language ? ` (${repo.language})` : '');
        card.setAttribute('aria-label', `${tooltip} — opens on GitHub`);
        card.setAttribute('title', tooltip);
      }

      if (repo && repo.url) {
        card.setAttribute('href', repo.url);
        card.setAttribute('target', '_blank');
        card.setAttribute('rel', 'noopener noreferrer');
      } else {
        card.removeAttribute('href');
        card.setAttribute('tabindex', '0');
        card.addEventListener('click', (event) => {
          event.preventDefault();
          // Subtle tactile bounce when a blank sketch slot is clicked
          card.classList.remove('is-popping');
          void card.offsetWidth;
          card.classList.add('is-popping');
          window.setTimeout(() => card.classList.remove('is-popping'), 130);
        });
      }
    });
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
