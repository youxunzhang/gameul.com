(function () {
  'use strict';

  const menuButton = document.querySelector('[data-menu-button]');
  const primaryNav = document.querySelector('[data-primary-nav]');

  if (menuButton && primaryNav) {
    const closeMenu = () => {
      primaryNav.classList.remove('open');
      menuButton.setAttribute('aria-expanded', 'false');
      document.body.classList.remove('menu-open');
    };

    menuButton.addEventListener('click', () => {
      const isOpen = primaryNav.classList.toggle('open');
      menuButton.setAttribute('aria-expanded', String(isOpen));
      document.body.classList.toggle('menu-open', isOpen);
    });

    primaryNav.addEventListener('click', event => {
      if (event.target.closest('a')) closeMenu();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 760) closeMenu();
    });
  }

  document.querySelectorAll('[data-current-year]').forEach(node => {
    node.textContent = String(new Date().getFullYear());
  });

  document.querySelectorAll('[data-gd-embed]').forEach(frame => {
    const gameId = frame.dataset.gdGameId;
    if (!gameId || !/^https?:$/.test(window.location.protocol)) return;
    const pageUrl = `${window.location.origin}${window.location.pathname}`;
    frame.src = `https://html5.gamedistribution.com/${gameId}/?gd_sdk_referrer_url=${encodeURIComponent(pageUrl)}`;
  });

  const searchForms = document.querySelectorAll('[data-game-search-form]');
  searchForms.forEach(form => {
    form.addEventListener('submit', event => {
      event.preventDefault();
      const input = form.querySelector('input[type="search"]');
      const query = input ? input.value.trim() : '';
      const target = query ? `/games.html?q=${encodeURIComponent(query)}` : '/games.html';

      if (document.querySelector('[data-game-library]')) {
        const localInput = document.querySelector('[data-library-search]');
        if (localInput) {
          localInput.value = query;
          localInput.dispatchEvent(new Event('input', { bubbles: true }));
          localInput.focus();
          return;
        }
      }

      window.location.href = target;
    });
  });

  const library = document.querySelector('[data-game-library]');
  if (library) {
    const cards = Array.from(library.querySelectorAll('[data-game-card]'));
    const input = document.querySelector('[data-library-search]');
    const filterButtons = Array.from(document.querySelectorAll('[data-category-filter]'));
    const countNode = document.querySelector('[data-results-count]');
    const emptyNode = document.querySelector('[data-empty-state]');
    const deviceSelect = library.querySelector('[data-device-filter]');
    const clearButton = library.querySelector('[data-clear-filters]');
    let category = 'all';
    let device = 'all';

    const normalize = value => value.toLowerCase().trim();

    const updateButtons = () => filterButtons.forEach(button => {
      button.setAttribute('aria-pressed', String(normalize(button.dataset.categoryFilter || 'all') === category));
    });

    const syncUrl = mode => {
      if (mode === 'none') return;
      const url = new URL(window.location.href);
      const query = input ? input.value.trim() : '';
      if (query) url.searchParams.set('q', query); else url.searchParams.delete('q');
      if (category !== 'all') url.searchParams.set('category', category); else url.searchParams.delete('category');
      if (device !== 'all') url.searchParams.set('device', device); else url.searchParams.delete('device');
      if (url.href !== window.location.href) window.history[mode === 'push' ? 'pushState' : 'replaceState'](null, '', url);
    };

    const applyFilters = (historyMode = 'none') => {
      const query = normalize(input ? input.value : '');
      let visible = 0;

      cards.forEach(card => {
        const cardCategory = normalize(card.dataset.category || '');
        const haystack = normalize([
          card.dataset.title,
          card.dataset.tags,
          card.textContent
        ].filter(Boolean).join(' '));
        const categoryMatch = category === 'all' ||
          (category === 'popular' ? card.dataset.popular === 'true' : cardCategory === category);
        const queryMatch = !query || haystack.includes(query);
        const deviceMatch = device === 'all' || (device === 'mobile' ? card.dataset.mobile === 'true' : card.dataset.mobile === 'false');
        const show = categoryMatch && queryMatch && deviceMatch;
        card.hidden = !show;
        if (show) visible += 1;
      });

      if (countNode) {
        countNode.textContent = `${visible} ${visible === 1 ? 'game' : 'games'}`;
      }
      if (emptyNode) emptyNode.hidden = visible !== 0;
      updateButtons();
      syncUrl(historyMode);
    };

    const readUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const requestedCategory = normalize(params.get('category') || 'all');
      category = filterButtons.some(button => normalize(button.dataset.categoryFilter || 'all') === requestedCategory) ? requestedCategory : 'all';
      device = ['mobile', 'desktop'].includes(params.get('device')) ? params.get('device') : 'all';
      if (input) input.value = params.get('q') || '';
      if (deviceSelect) deviceSelect.value = device;
      applyFilters();
    };

    if (input) input.addEventListener('input', () => applyFilters('replace'));

    filterButtons.forEach(button => {
      button.addEventListener('click', () => {
        category = normalize(button.dataset.categoryFilter || 'all');
        applyFilters('push');
      });
    });

    if (deviceSelect) deviceSelect.addEventListener('change', () => {
      device = deviceSelect.value;
      applyFilters('push');
    });
    if (clearButton) clearButton.addEventListener('click', () => {
      category = 'all';
      device = 'all';
      if (input) input.value = '';
      if (deviceSelect) deviceSelect.value = 'all';
      applyFilters('push');
      if (input) input.focus();
    });
    window.addEventListener('popstate', readUrl);
    readUrl();
  }

  const fullscreenButton = document.querySelector('[data-fullscreen]');
  const gameShell = document.querySelector('[data-game-shell]');
  if (fullscreenButton && gameShell && document.fullscreenEnabled) {
    fullscreenButton.addEventListener('click', async () => {
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        } else {
          await gameShell.requestFullscreen();
        }
      } catch (error) {
        console.warn('Fullscreen is unavailable.', error);
      }
    });
    document.addEventListener('fullscreenchange', () => {
      fullscreenButton.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
    });
  } else if (fullscreenButton) {
    fullscreenButton.hidden = true;
  }
})();
