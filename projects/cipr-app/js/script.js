/* ==========================================================================
   ЦИПР iOS 27.0 — Логика приложения и рендер экранов (script.js)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  initClock();
  initNavigation();
  initFiltersAndSearch();
  initModals();
  initSettings();
  initAppIosKeyboard();
  renderAll();
  updateSegmentThumb();
  updateProgramDayThumb();
});

/* ==================== ХЕЛПЕРЫ ==================== */
function t(key) {
  return (I18N[APP_STATE.lang] && I18N[APP_STATE.lang][key]) || key;
}

function showToast(text) {
  const toast = document.getElementById('iosToast');
  const toastText = document.getElementById('iosToastText');
  toastText.textContent = text;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 2200);
}

function isBlocked(memberId) {
  return Boolean(memberId && APP_STATE.blockedIds.includes(memberId));
}

function initClock() {
  const clockEl = document.getElementById('iosClock');
  const update = () => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    clockEl.textContent = `${hh}:${mm}`;
  };
  update();
  setInterval(update, 15000);
}

/* ==================== НАВИГАЦИЯ И ПЛАВАЮЩИЙ ТАБ-БАР ==================== */
function initNavigation() {
  const tabButtons = document.querySelectorAll('.tab-item');
  const mainScroll = document.getElementById('mainScroll');
  const topNavBar = document.getElementById('topNavBar');
  const backBtn = document.getElementById('navBackBtn');
  const infoBtn = document.getElementById('openInfoBtn');
  const profileInfoBtn = document.getElementById('profileInfoTrigger');
  const questsBtn = document.getElementById('openQuestsScreenBtn');

  tabButtons.forEach((btn, index) => {
    btn.addEventListener('click', () => switchScreen(btn.dataset.target, index));
  });

  if (backBtn) {
    backBtn.addEventListener('click', () => {
      hideAppIosKeyboard();
      if (APP_STATE.screen === 'chat-room') {
        switchScreen('chats', 3);
      } else {
        switchScreen(APP_STATE.prevScreen || 'program');
      }
    });
  }

  if (infoBtn) {
    infoBtn.addEventListener('click', () => {
      hideAppIosKeyboard();
      if (APP_STATE.screen === 'info') {
        switchScreen('feed', 0);
      } else {
        switchScreen('info');
      }
    });
  }

  if (profileInfoBtn) {
    profileInfoBtn.addEventListener('click', () => switchScreen('info'));
  }

  if (questsBtn) {
    questsBtn.addEventListener('click', () => switchScreen('quests'));
  }

  mainScroll.addEventListener('scroll', () => {
    topNavBar.classList.toggle('scrolled', mainScroll.scrollTop > 8);
  });
}

function switchScreen(screenName, tabIndex) {
  const isNewScreen = APP_STATE.screen !== screenName;
  if (screenName !== 'chat-room') {
    hideAppIosKeyboard();
  }

  if (screenName !== 'session-detail' && APP_STATE.liveExpanded) {
    toggleFullscreenLivePlayer(false);
  }

  if (screenName === 'session-detail' || screenName === 'quests' || screenName === 'chat-room') {
    if (APP_STATE.screen !== 'session-detail' && APP_STATE.screen !== 'quests' && APP_STATE.screen !== 'chat-room') {
      APP_STATE.prevScreen = APP_STATE.screen;
    }
  }

  APP_STATE.screen = screenName;

  document.querySelectorAll('.screen').forEach((sec) => {
    sec.classList.toggle('active', sec.dataset.screen === screenName);
  });

  const mainScroll = document.getElementById('mainScroll');
  const tabDock = document.getElementById('liquidTabDock');
  const isChatRoom = screenName === 'chat-room';

  if (mainScroll) {
    mainScroll.classList.toggle('in-chat-room', isChatRoom);
  }
  if (tabDock) {
    tabDock.classList.toggle('hidden', isChatRoom);
  }

  const tabButtons = Array.from(document.querySelectorAll('.tab-item'));
  const pill = document.getElementById('tabActivePill');
  const highlightedTab =
    screenName === 'session-detail'
      ? 'program'
      : screenName === 'quests'
        ? 'profile'
        : screenName === 'chat-room'
          ? 'chats'
          : screenName;
  const activeIdx =
    typeof tabIndex === 'number'
      ? tabIndex
      : tabButtons.findIndex((b) => b.dataset.target === highlightedTab);

  tabButtons.forEach((btn, idx) => {
    const isActive = idx === activeIdx;
    btn.classList.toggle('active', isActive);
    btn.setAttribute('aria-selected', String(isActive));
  });

  if (pill) {
    if (activeIdx >= 0) {
      pill.style.opacity = '1';
      pill.style.transform = `translateX(${activeIdx * 100}%)`;
    } else {
      pill.style.opacity = '0';
    }
  }

  const infoBtn = document.getElementById('openInfoBtn');
  if (infoBtn) {
    infoBtn.classList.toggle('active-btn', screenName === 'info');
  }

  updateTopBarHeader();
  if (mainScroll) {
    if (isNewScreen) mainScroll.scrollTo({ top: 0, behavior: 'instant' });
    else mainScroll.scrollTop = 0;
  }

  if (screenName === 'exchange') updateSegmentThumb();
  if (screenName === 'program') updateProgramDayThumb();
}

function updateTopBarHeader() {
  const screenName = APP_STATE.screen;
  const titleEl = document.getElementById('screenTitle');
  const subEl = document.getElementById('screenSubtitle');
  const backBtn = document.getElementById('navBackBtn');
  const brandMark = document.getElementById('ciprBrandMark');

  if (screenName === 'session-detail') {
    const session = PROGRAM_SESSIONS.find((s) => s.id === APP_STATE.activeSessionId);
    backBtn.classList.remove('hidden');
    brandMark.classList.add('hidden');
    titleEl.textContent = APP_STATE.lang === 'ru' ? 'Программа' : 'Program';
    subEl.textContent = session
      ? (APP_STATE.lang === 'ru' ? session.dayLabelRu : session.dayLabelEn).toUpperCase()
      : t('nav.location');
    return;
  }

  if (screenName === 'quests') {
    backBtn.classList.remove('hidden');
    brandMark.classList.add('hidden');
    titleEl.textContent = t('tabs.quests');
    subEl.textContent = `${APP_STATE.gamiPoints} ${t('gami.pointsUnit')}`;
    return;
  }

  if (screenName === 'chat-room') {
    backBtn.classList.remove('hidden');
    brandMark.classList.add('hidden');
    titleEl.textContent = t('tabs.chats');
    subEl.textContent = APP_STATE.lang === 'ru' ? 'ЛИЧНЫЙ ДИАЛОГ • ЦИПР' : 'DIRECT MESSAGE • CIPR';
    return;
  }

  backBtn.classList.add('hidden');
  brandMark.classList.remove('hidden');
  titleEl.textContent = t(`tabs.${screenName}`);
  subEl.textContent = t('nav.location');
}

/* ==================== ФИЛЬТРЫ, ПОИСК И СЕГМЕНТЫ ==================== */
function initFiltersAndSearch() {
  document.querySelectorAll('#feedFilters .filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      APP_STATE.feedFilter = chip.dataset.feedFilter;
      document.querySelectorAll('#feedFilters .filter-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      renderNewsFeed();
    });
  });

  const bookmarkBtn = document.getElementById('bookmarkFeaturedBtn');
  bookmarkBtn.addEventListener('click', () => {
    APP_STATE.featuredSaved = !APP_STATE.featuredSaved;
    const plenary = PROGRAM_SESSIONS.find((s) => s.id === 's1');
    if (plenary) plenary.favorite = APP_STATE.featuredSaved;
    updateFeaturedBookmarkBtn();
    renderProgramSessions();
    showToast(
      APP_STATE.featuredSaved
        ? (APP_STATE.lang === 'ru' ? 'Добавлено в расписание' : 'Added to schedule')
        : (APP_STATE.lang === 'ru' ? 'Удалено из расписания' : 'Removed from schedule')
    );
  });

  const watchPlenaryBtn = document.getElementById('watchPlenaryLiveBtn');
  if (watchPlenaryBtn) {
    watchPlenaryBtn.addEventListener('click', () => {
      APP_STATE.livePaused = false;
      APP_STATE.liveOffline = false;
      openSessionPage('s1');
    });
  }

  document.querySelectorAll('#programDaySegmented .segment-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      APP_STATE.programDay = btn.dataset.day;
      document.querySelectorAll('#programDaySegmented .segment-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      updateProgramDayThumb();
      renderProgramSessions();
    });
  });

  document.querySelectorAll('#programTrackFilters .filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      APP_STATE.programTrack = chip.dataset.track;
      document.querySelectorAll('#programTrackFilters .filter-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      renderProgramSessions();
    });
  });

  const progSearch = document.getElementById('programSearchInput');
  const clearProgBtn = document.getElementById('clearProgramSearchBtn');
  progSearch.addEventListener('input', (e) => {
    APP_STATE.programSearch = e.target.value.trim().toLowerCase();
    clearProgBtn.classList.toggle('hidden', APP_STATE.programSearch.length === 0);
    renderProgramSessions();
  });
  clearProgBtn.addEventListener('click', () => {
    progSearch.value = '';
    APP_STATE.programSearch = '';
    clearProgBtn.classList.add('hidden');
    renderProgramSessions();
  });

  document.querySelectorAll('#exchangeSegmented .segment-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      APP_STATE.exchangeSegment = btn.dataset.segment;
      document.querySelectorAll('#exchangeSegmented .segment-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      updateSegmentThumb();
      document.getElementById('industryFilters').classList.toggle('hidden', APP_STATE.exchangeSegment !== 'catalog');
      renderExchange();
    });
  });

  document.querySelectorAll('#industryFilters .filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      APP_STATE.exchangeIndustry = chip.dataset.industry;
      document.querySelectorAll('#industryFilters .filter-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      renderExchange();
    });
  });

  const exSearch = document.getElementById('exchangeSearchInput');
  const clearBtn = document.getElementById('clearSearchBtn');
  exSearch.addEventListener('input', (e) => {
    APP_STATE.exchangeSearch = e.target.value.trim().toLowerCase();
    clearBtn.classList.toggle('hidden', APP_STATE.exchangeSearch.length === 0);
    renderExchange();
  });
  clearBtn.addEventListener('click', () => {
    exSearch.value = '';
    APP_STATE.exchangeSearch = '';
    clearBtn.classList.add('hidden');
    renderExchange();
  });

  const chatSearch = document.getElementById('chatSearchInput');
  chatSearch.addEventListener('input', (e) => {
    APP_STATE.chatSearch = e.target.value.trim().toLowerCase();
    renderChats();
  });

  document.getElementById('openMapSheetBtn').addEventListener('click', () => {
    openVenueFloorplan('pav1', 'p1-hall1');
  });

  document.getElementById('openSupportChatBtn').addEventListener('click', () => {
    openChatRoom('c-support');
  });
}

function updateProgramDayThumb() {
  const thumb = document.getElementById('programDayThumb');
  if (!thumb) return;
  const days = ['day1', 'day2', 'day3', 'favorites'];
  const idx = Math.max(0, days.indexOf(APP_STATE.programDay));
  thumb.style.transform = `translateX(${idx * 100}%)`;
}

function updateSegmentThumb() {
  const thumb = document.getElementById('exchangeSegmentThumb');
  if (!thumb) return;
  const order = ['catalog', 'requests', 'meetings'];
  const idx = Math.max(0, order.indexOf(APP_STATE.exchangeSegment));
  thumb.style.transform = `translateX(${idx * 100}%)`;
}

function updateFeaturedBookmarkBtn() {
  const btn = document.getElementById('bookmarkFeaturedBtn');
  btn.classList.toggle('saved', APP_STATE.featuredSaved);
  btn.querySelector('span').textContent = APP_STATE.featuredSaved ? t('feed.inSchedule') : t('feed.addSchedule');
}

/* ==================== РЕНДЕР ВСЕХ РАЗДЕЛОВ ==================== */
function renderAll() {
  applyLocalization();
  renderNewsFeed();
  renderProgramSessions();
  if (APP_STATE.activeSessionId) renderSessionDetail(APP_STATE.activeSessionId);
  renderExchange();
  renderChats();
  if (APP_STATE.activeChatId) {
    const activeChat = CHATS_DATA.find((c) => c.id === APP_STATE.activeChatId);
    if (activeChat) {
      document.getElementById('chatRoomName').textContent =
        APP_STATE.lang === 'ru' ? activeChat.nameRu : activeChat.nameEn;
      document.getElementById('chatRoomSub').textContent =
        APP_STATE.lang === 'ru' ? activeChat.subRu : activeChat.subEn;
      renderChatMessages(activeChat);
    }
  }
  renderFaq();
  renderQuestsScreen();
  renderBlockedUsers();
  ensureProfileLogoutButton();
  updateBadgesAndSync();
  if (typeof renderAppIosKeyboard === 'function') {
    APP_KB_STATE.layout = APP_STATE.lang === 'en' ? 'en' : 'ru';
    renderAppIosKeyboard();
  }
}

function applyLocalization() {
  document.documentElement.lang = APP_STATE.lang;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (I18N[APP_STATE.lang][key]) {
      el.textContent = I18N[APP_STATE.lang][key];
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (I18N[APP_STATE.lang][key]) {
      el.setAttribute('placeholder', I18N[APP_STATE.lang][key]);
    }
  });

  const profileNameEl = document.querySelector('.profile-name-main');
  if (profileNameEl) profileNameEl.textContent = t('profile.fullName');

  const qrHolderEl = document.querySelector('.qr-holder-name');
  if (qrHolderEl) qrHolderEl.textContent = t('profile.qrHolderName');

  const qrPkgEl = document.querySelector('.qr-package-pill');
  if (qrPkgEl) qrPkgEl.textContent = t('profile.packageTag');

  const companyInput = document.getElementById('badgeCompanyInput');
  if (companyInput) {
    const knownCompanies = [I18N.ru['profile.companyValue'], I18N.en['profile.companyValue']];
    if (knownCompanies.includes(companyInput.value.trim())) {
      companyInput.value = t('profile.companyValue');
    }
  }

  const roleInput = document.getElementById('badgeRoleInput');
  if (roleInput) {
    const knownRoles = [I18N.ru['profile.roleValue'], I18N.en['profile.roleValue']];
    if (knownRoles.includes(roleInput.value.trim())) {
      roleInput.value = t('profile.roleValue');
    }
  }

  const bioInput = document.getElementById('profileBioInput');
  if (bioInput) {
    const knownBios = [I18N.ru['profile.bioValue'], I18N.en['profile.bioValue']];
    if (knownBios.includes(bioInput.value.trim())) {
      bioInput.value = t('profile.bioValue');
    }
  }

  updateTopBarHeader();
  updateFeaturedBookmarkBtn();
}

function renderNewsFeed() {
  const list = document.getElementById('newsFeedList');
  const items = NEWS_DATA.filter((item) => {
    if (APP_STATE.feedFilter === 'all') return true;
    if (APP_STATE.feedFilter === 'pinned') return item.pinned;
    return item.category === APP_STATE.feedFilter;
  });

  list.innerHTML = items
    .map((item) => {
      const cat = APP_STATE.lang === 'ru' ? item.catRu : item.catEn;
      const time = APP_STATE.lang === 'ru' ? item.timeRu : item.timeEn;
      const title = APP_STATE.lang === 'ru' ? item.titleRu : item.titleEn;
      const excerpt = APP_STATE.lang === 'ru' ? item.excerptRu : item.excerptEn;
      const readLabel = APP_STATE.lang === 'ru' ? 'Читать →' : 'Read →';

      return `
        <article class="news-card ${item.pinned ? 'pinned' : ''}" data-news-id="${item.id}">
          <div class="news-meta">
            <div class="news-tag-group">
              ${item.pinned ? '<span class="pin-badge">★</span>' : ''}
              <span class="news-cat">${cat}</span>
            </div>
            <span>${time}</span>
          </div>
          <h3 class="news-title">${title}</h3>
          <p class="news-excerpt">${excerpt}</p>
          <div class="news-footer">
            <span>${item.readTime}</span>
            <span class="read-more-link">${readLabel}</span>
          </div>
        </article>
      `;
    })
    .join('');

  list.querySelectorAll('.news-card').forEach((card) => {
    card.addEventListener('click', () => openArticleModal(card.dataset.newsId));
  });
}

/* ==================== ДЕЛОВАЯ ПРОГРАММА И ОТДЕЛЬНАЯ СТРАНИЦА СЕССИИ ==================== */
function renderProgramSessions() {
  const list = document.getElementById('programSessionsList');
  if (!list) return;

  const favCount = PROGRAM_SESSIONS.filter((s) => s.favorite).length;
  const favCounterEl = document.getElementById('favoritesCounter');
  if (favCounterEl) favCounterEl.textContent = String(favCount);

  const filtered = PROGRAM_SESSIONS.filter((s) => {
    if (APP_STATE.programDay === 'favorites') {
      if (!s.favorite) return false;
    } else if (s.day !== APP_STATE.programDay) {
      return false;
    }

    if (APP_STATE.programTrack !== 'all' && s.track !== APP_STATE.programTrack) {
      return false;
    }

    if (APP_STATE.programSearch) {
      const hay = `${s.titleRu} ${s.titleEn} ${s.speakersRu} ${s.speakersEn} ${s.hallRu} ${s.hallEn}`.toLowerCase();
      if (!hay.includes(APP_STATE.programSearch)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    const emptyText =
      APP_STATE.programDay === 'favorites'
        ? (APP_STATE.lang === 'ru'
            ? 'В избранном пока нет сессий. Нажмите ★ на карточке выступления.'
            : 'No saved sessions yet. Tap ★ on any session card.')
        : (APP_STATE.lang === 'ru' ? 'Сессии по запросу не найдены' : 'No matching sessions found');
    list.innerHTML = `<div class="sheet-bio-box" style="text-align:center;">${emptyText}</div>`;
    return;
  }

  list.innerHTML = filtered
    .map((s) => {
      const track = APP_STATE.lang === 'ru' ? s.trackRu : s.trackEn;
      const title = APP_STATE.lang === 'ru' ? s.titleRu : s.titleEn;
      const speakers = APP_STATE.lang === 'ru' ? s.speakersRu : s.speakersEn;
      const hall = APP_STATE.lang === 'ru' ? s.hallRu : s.hallEn;
      const dayBadge =
        APP_STATE.programDay === 'favorites'
          ? `<span class="session-day-tag">• ${APP_STATE.lang === 'ru' ? s.dayLabelRu.split('•')[0].trim() : s.dayLabelEn.split('•')[0].trim()}</span>`
          : '';
      const liveTag = s.isLive
        ? `<span class="session-day-tag" style="font-weight:800;">● LIVE</span>`
        : '';

      return `
        <article class="session-card ${s.favorite ? 'is-favorite' : ''}" data-session-id="${s.id}">
          <div class="session-top-row">
            <div class="session-time-pill">
              <span>${s.time}</span>
              ${dayBadge}
              ${liveTag}
            </div>
            <button type="button" class="fav-star-btn ${s.favorite ? 'active' : ''}" data-fav-session="${s.id}" aria-label="В избранное">
              <svg viewBox="0 0 24 24" fill="${s.favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </button>
          </div>
          <span class="session-track-kicker">${track}</span>
          <h3 class="session-title">${title}</h3>
          <p class="session-speakers-line">${speakers}</p>
          <div class="session-bottom-bar">
            <span class="session-hall">📍 ${hall}</span>
            <span class="read-more-link">${APP_STATE.lang === 'ru' ? 'Подробнее →' : 'Details →'}</span>
          </div>
        </article>
      `;
    })
    .join('');

  list.querySelectorAll('.session-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('[data-fav-session]')) return;
      openSessionPage(card.dataset.sessionId);
    });
  });

  list.querySelectorAll('[data-fav-session]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSessionFavorite(btn.dataset.favSession);
    });
  });
}

function toggleSessionFavorite(sessionId) {
  const session = PROGRAM_SESSIONS.find((s) => s.id === sessionId);
  if (!session) return;
  session.favorite = !session.favorite;

  if (session.id === 's1') {
    APP_STATE.featuredSaved = session.favorite;
    updateFeaturedBookmarkBtn();
  }

  renderProgramSessions();
  if (APP_STATE.screen === 'session-detail' && APP_STATE.activeSessionId === sessionId) {
    renderSessionDetail(sessionId);
  }

  showToast(
    session.favorite
      ? (APP_STATE.lang === 'ru' ? 'Сессия добавлена в избранное' : 'Saved to schedule')
      : (APP_STATE.lang === 'ru' ? 'Убрано из избранного' : 'Removed from saved')
  );
}

function openSessionPage(sessionId) {
  APP_STATE.activeSessionId = sessionId;
  renderSessionDetail(sessionId);
  switchScreen('session-detail');
}

function getPlayerIconsSvg() {
  return {
    pause: `<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1.2"/><rect x="14" y="4" width="4" height="16" rx="1.2"/></svg>`,
    play: `<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>`,
    expand: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`,
    collapse: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 14 10 14 10 20"/><polyline points="20 10 14 10 14 4"/><line x1="14" y1="10" x2="21" y2="3"/><line x1="3" y1="21" x2="10" y2="14"/></svg>`
  };
}

function renderPlayerStageHtml(session, isFullscreen) {
  const icons = getPlayerIconsSvg();
  const hall = APP_STATE.lang === 'ru' ? session.hallRu : session.hallEn;
  const title = APP_STATE.lang === 'ru' ? session.titleRu : session.titleEn;

  return `
    <div class="live-player-stage ${APP_STATE.livePaused ? 'paused' : ''}">
      <div class="player-top-hud">
        <div>
          <span class="player-live-badge">
            <span class="pulse-dot"></span>
            <span>LIVE • ${APP_STATE.liveQuality}</span>
          </span>
          ${isFullscreen ? `<div class="fullscreen-live-title">${title}</div>` : ''}
        </div>
        <span class="player-viewers-chip">👁 ${t('live.viewers')}</span>
      </div>

      <div class="player-center-visual">
        <div class="audio-equalizer">
          <span class="eq-bar"></span>
          <span class="eq-bar"></span>
          <span class="eq-bar"></span>
          <span class="eq-bar"></span>
          <span class="eq-bar"></span>
        </div>
        <span class="player-feed-caption">${hall.toUpperCase()} • ${session.time}</span>
      </div>

      <div class="player-bottom-controls">
        <div style="display:flex; align-items:center; gap:6px;">
          <button type="button" class="player-icon-btn" data-player-pause aria-label="${APP_STATE.livePaused ? t('live.play') : t('live.pause')}">
            ${APP_STATE.livePaused ? icons.play : icons.pause}
          </button>
          <button type="button" class="player-icon-btn" data-player-expand aria-label="${isFullscreen ? t('live.collapse') : t('live.expand')}">
            ${isFullscreen ? icons.collapse : icons.expand}
          </button>
        </div>
        <div class="player-quality-group">
          ${['1080p', '720p', 'Auto']
            .map(
              (q) =>
                `<button type="button" class="quality-pill ${APP_STATE.liveQuality === q ? 'active' : ''}" data-player-quality="${q}">${q}</button>`
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function bindPlayerControls(rootEl, sessionId) {
  if (!rootEl) return;

  rootEl.querySelectorAll('[data-player-pause]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      APP_STATE.livePaused = !APP_STATE.livePaused;
      renderSessionDetail(sessionId);
      if (APP_STATE.liveExpanded) renderFullscreenLivePlayer(sessionId);
    });
  });

  rootEl.querySelectorAll('[data-player-expand]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleFullscreenLivePlayer(!APP_STATE.liveExpanded, sessionId);
    });
  });

  rootEl.querySelectorAll('[data-player-quality]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      APP_STATE.liveQuality = btn.dataset.playerQuality;
      renderSessionDetail(sessionId);
      if (APP_STATE.liveExpanded) renderFullscreenLivePlayer(sessionId);
      showToast(`${APP_STATE.lang === 'ru' ? 'Качество потока:' : 'Stream quality:'} ${APP_STATE.liveQuality}`);
    });
  });
}

function toggleFullscreenLivePlayer(expandState, sessionId) {
  const frame = document.getElementById('iosDeviceFrame');
  APP_STATE.liveExpanded = Boolean(expandState);
  const targetId = sessionId || APP_STATE.activeSessionId || 's1';

  if (frame) {
    frame.classList.toggle('landscape-player', APP_STATE.liveExpanded);
  }

  if (APP_STATE.liveExpanded) {
    renderFullscreenLivePlayer(targetId);
  } else {
    const existing = document.getElementById('fullscreenLiveOverlay');
    if (existing) existing.remove();
    if (APP_STATE.activeSessionId) {
      renderSessionDetail(APP_STATE.activeSessionId);
    }
  }
}

function renderFullscreenLivePlayer(sessionId) {
  const frame = document.getElementById('iosDeviceFrame');
  const s = PROGRAM_SESSIONS.find((item) => item.id === sessionId) || PROGRAM_SESSIONS[0];
  if (!frame || !s) return;

  let overlay = document.getElementById('fullscreenLiveOverlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'fullscreenLiveOverlay';
    overlay.className = 'fullscreen-live-overlay';
    frame.appendChild(overlay);
  }

  overlay.innerHTML = renderPlayerStageHtml(s, true);
  bindPlayerControls(overlay, s.id);
}

function renderSessionDetail(sessionId) {
  const s = PROGRAM_SESSIONS.find((item) => item.id === sessionId);
  const container = document.getElementById('sessionDetailContent');
  if (!s || !container) return;

  const track = APP_STATE.lang === 'ru' ? s.trackRu : s.trackEn;
  const title = APP_STATE.lang === 'ru' ? s.titleRu : s.titleEn;
  const desc = APP_STATE.lang === 'ru' ? s.descRu : s.descEn;
  const hall = APP_STATE.lang === 'ru' ? s.hallRu : s.hallEn;
  const speakersList = s.speakersList || [];
  const theses = APP_STATE.lang === 'ru' ? (s.thesesRu || []) : (s.thesesEn || []);
  const matTitle = APP_STATE.lang === 'ru' ? s.materialRu : s.materialEn;

  const liveEmbedHtml = s.isLive ? renderPlayerStageHtml(s, false) : '';

  const thesesHtml =
    theses.length > 0
      ? `
      <div class="session-about-card">
        <span class="section-label">${t('program.thesesHeading')}</span>
        <ul class="session-theses-list">
          ${theses.map((item) => `<li>${item}</li>`).join('')}
        </ul>
      </div>
    `
      : '';

  const materialsHtml = matTitle
    ? `
      <div class="session-materials-card">
        <div class="session-materials-info">
          <span class="session-track-kicker">${t('program.materialsHeading')}</span>
          <div class="session-materials-title">${matTitle}</div>
          <div class="session-materials-meta">${s.materialMeta || 'PDF • CIPR 2027'}</div>
        </div>
        <button type="button" class="accent-pill-btn" id="detailDownloadMatBtn">
          ${t('program.downloadMaterialsBtn')}
        </button>
      </div>
    `
    : '';

  const speakersHtml = speakersList
    .map((sp) => {
      const spName = APP_STATE.lang === 'ru' ? sp.nameRu : sp.nameEn;
      const spOrg = APP_STATE.lang === 'ru' ? sp.orgRu : sp.orgEn;
      const spRole = sp.roleRu === 'МОДЕРАТОР' ? t('program.roleModerator') : t('program.roleSpeaker');

      return `
        <article class="speaker-detail-card">
          <div class="speaker-photo-placeholder" aria-hidden="true">
            <svg class="speaker-silhouette" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
              <circle cx="12" cy="8" r="3.6" />
              <path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" />
            </svg>
          </div>
          <div class="speaker-detail-info">
            <span class="speaker-role-pill">${spRole}</span>
            <h4 class="speaker-detail-name">${spName}</h4>
            <p class="speaker-detail-org">${spOrg}</p>
          </div>
        </article>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="session-detail-page">
      <div class="session-hero-card">
        <div class="session-top-row">
          <span class="session-track-kicker">${track}</span>
          <button type="button" class="fav-star-btn ${s.favorite ? 'active' : ''}" id="detailPageStarBtn" aria-label="Избранное">
            <svg viewBox="0 0 24 24" fill="${s.favorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
            </svg>
          </button>
        </div>

        <h2 class="session-detail-title">${title}</h2>

        ${liveEmbedHtml}

        <div class="session-meta-grid">
          <div class="session-meta-tile">
            <span class="meta-tile-label">${APP_STATE.lang === 'ru' ? 'ВРЕМЯ' : 'TIME'}</span>
            <span class="meta-tile-value">${s.time}</span>
          </div>
          <div class="session-meta-tile">
            <span class="meta-tile-label">${APP_STATE.lang === 'ru' ? 'ПЛОЩАДКА' : 'LOCATION'}</span>
            <span class="meta-tile-value">📍 ${hall}</span>
          </div>
        </div>

        <div class="session-detail-actions">
          <button type="button" class="primary-qr-btn" id="detailFavToggleBtn">
            ${s.favorite ? `★ ${t('program.inFav')}` : `☆ ${t('program.addFav')}`}
          </button>
        </div>

        <button type="button" class="secondary-action-btn" id="detailShowOnMapBtn" style="width:100%;">
          ${t('program.showOnMap')}
        </button>
      </div>

      <div class="session-about-card">
        <span class="section-label">${t('program.aboutHeading')}</span>
        <p class="session-about-text">${desc}</p>
      </div>

      ${thesesHtml}

      ${materialsHtml}

      <div class="speakers-section-header">
        <span class="section-label">${t('program.speakersHeading')}</span>
        <span class="section-label">${speakersList.length}</span>
      </div>

      <div class="speakers-cards-stack">
        ${speakersHtml}
      </div>
    </div>
  `;

  document.getElementById('detailPageStarBtn').addEventListener('click', () => toggleSessionFavorite(s.id));
  document.getElementById('detailFavToggleBtn').addEventListener('click', () => toggleSessionFavorite(s.id));
  bindPlayerControls(container, s.id);

  const matBtn = document.getElementById('detailDownloadMatBtn');
  if (matBtn) {
    matBtn.addEventListener('click', () => {
      showToast(
        APP_STATE.lang === 'ru'
          ? 'Презентация сессии сохранена в загрузки'
          : 'Session presentation saved to downloads'
      );
    });
  }

  const mapBtn = document.getElementById('detailShowOnMapBtn');
  if (mapBtn) {
    mapBtn.addEventListener('click', () => openVenueFloorplanByZone(s.mapZoneId || 'p1-hall1'));
  }
}

/* ==================== ПРЯМОЙ ЭФИР (LIVE STREAM PLAYER) ==================== */
function openLiveStream(sessionId) {
  APP_STATE.activeLiveSessionId = sessionId || 's1';
  APP_STATE.livePaused = false;
  APP_STATE.liveOffline = false;
  renderLiveStreamSheet();
  openSheet('liveStreamSheet');
}

function renderLiveStreamSheet() {
  const s = PROGRAM_SESSIONS.find((item) => item.id === APP_STATE.activeLiveSessionId) || PROGRAM_SESSIONS[0];
  const body = document.getElementById('liveStreamSheetBody');
  if (!body || !s) return;

  const title = APP_STATE.lang === 'ru' ? s.titleRu : s.titleEn;
  const hall = APP_STATE.lang === 'ru' ? s.hallRu : s.hallEn;
  const speakers = APP_STATE.lang === 'ru' ? s.speakersRu : s.speakersEn;
  const icons = getPlayerIconsSvg();

  body.innerHTML = `
    <div class="live-player-stage ${APP_STATE.livePaused ? 'paused' : ''}">
      <div class="player-top-hud">
        <span class="player-live-badge">
          <span class="pulse-dot"></span>
          <span>LIVE • ${APP_STATE.liveQuality}</span>
        </span>
        <span class="player-viewers-chip">👁 ${t('live.viewers')}</span>
      </div>

      <div class="player-center-visual">
        <div class="audio-equalizer">
          <span class="eq-bar"></span>
          <span class="eq-bar"></span>
          <span class="eq-bar"></span>
          <span class="eq-bar"></span>
          <span class="eq-bar"></span>
        </div>
        <span class="player-feed-caption">${hall.toUpperCase()} • ${s.time}</span>
      </div>

      <div class="player-bottom-controls">
        <div style="display:flex; align-items:center; gap:6px;">
          <button type="button" class="player-icon-btn" id="livePauseToggleBtn" aria-label="${APP_STATE.livePaused ? t('live.play') : t('live.pause')}">
            ${APP_STATE.livePaused ? icons.play : icons.pause}
          </button>
          <button type="button" class="player-icon-btn" id="liveExpandToggleBtn" aria-label="${t('live.expand')}">
            ${icons.expand}
          </button>
        </div>
        <div class="player-quality-group">
          ${['1080p', '720p', 'Auto']
            .map(
              (q) =>
                `<button type="button" class="quality-pill ${APP_STATE.liveQuality === q ? 'active' : ''}" data-live-quality="${q}">${q}</button>`
            )
            .join('')}
        </div>
      </div>

      ${
        APP_STATE.liveOffline
          ? `
        <div class="player-offline-overlay">
          <strong style="font-size:13px;">${t('live.offlineTitle')}</strong>
          <p style="font-size:11px; color:#A1A1AA; max-width:260px;">${t('live.offlineDesc')}</p>
          <button type="button" class="accent-pill-btn" id="liveRetryConnBtn">${t('live.retryBtn')}</button>
        </div>
      `
          : ''
      }
    </div>

    <div style="display:flex; flex-direction:column; gap:6px;">
      <h3 class="article-sheet-title">${title}</h3>
      <p class="article-sheet-date">📍 ${hall} • ${speakers}</p>
    </div>

    <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
      <button type="button" class="btn-meeting-sm" id="liveSimulateWeakNetBtn">⚡ ${t('live.testNet')}</button>
      <button type="button" class="btn-meeting-sm" id="liveOpenSessionPageBtn">${APP_STATE.lang === 'ru' ? 'Страница сессии →' : 'Session Page →'}</button>
    </div>
  `;

  document.getElementById('livePauseToggleBtn').addEventListener('click', () => {
    APP_STATE.livePaused = !APP_STATE.livePaused;
    renderLiveStreamSheet();
  });

  document.getElementById('liveExpandToggleBtn').addEventListener('click', () => {
    closeAllSheets();
    openSessionPage(s.id);
    toggleFullscreenLivePlayer(true, s.id);
  });

  body.querySelectorAll('[data-live-quality]').forEach((btn) => {
    btn.addEventListener('click', () => {
      APP_STATE.liveQuality = btn.dataset.liveQuality;
      renderLiveStreamSheet();
      showToast(`${APP_STATE.lang === 'ru' ? 'Качество потока:' : 'Stream quality:'} ${APP_STATE.liveQuality}`);
    });
  });

  document.getElementById('liveSimulateWeakNetBtn').addEventListener('click', () => {
    APP_STATE.liveOffline = true;
    renderLiveStreamSheet();
  });

  const retryBtn = document.getElementById('liveRetryConnBtn');
  if (retryBtn) {
    retryBtn.addEventListener('click', () => {
      APP_STATE.liveOffline = false;
      renderLiveStreamSheet();
      showToast(APP_STATE.lang === 'ru' ? 'Трансляция восстановлена' : 'Stream reconnected');
    });
  }

  document.getElementById('liveOpenSessionPageBtn').addEventListener('click', () => {
    closeAllSheets();
    openSessionPage(s.id);
  });
}

/* ==================== ГЕЙМИФИКАЦИЯ (КВЕСТЫ, ОПРОСЫ, QR-СКАНЕР И БАЛЛЫ) ==================== */
function renderQuestsScreen() {
  const container = document.getElementById('questsScreenContent');
  if (!container) return;

  const completedCount = GAMIFICATION_QUESTS.filter((q) => q.completed).length;
  const totalCount = GAMIFICATION_QUESTS.length;
  const progressPct = Math.round((completedCount / totalCount) * 100);

  const profileScoreEl = document.getElementById('profilePointsCounter');
  if (profileScoreEl) profileScoreEl.textContent = String(APP_STATE.gamiPoints);
  const profileProgEl = document.getElementById('gamiCompletedCount');
  if (profileProgEl) profileProgEl.textContent = `${completedCount}/${totalCount}`;

  let contentHtml = '';
  if (APP_STATE.questFilter === 'history') {
    contentHtml = GAMIFICATION_HISTORY.map((h) => {
      const title = APP_STATE.lang === 'ru' ? h.titleRu : h.titleEn;
      const time = APP_STATE.lang === 'ru' ? h.timeRu : h.timeEn;
      return `
        <div class="history-row-card">
          <div style="display:flex; flex-direction:column; gap:3px;">
            <strong style="font-size:12px;">${title}</strong>
            <span style="font-size:10px; color:var(--text-secondary);">${time}</span>
          </div>
          <span class="quest-reward-pill">${h.points}</span>
        </div>
      `;
    }).join('');
  } else {
    const filteredQuests = GAMIFICATION_QUESTS.filter((q) => {
      if (APP_STATE.questFilter === 'qr') return q.type === 'qr';
      if (APP_STATE.questFilter === 'quiz') return q.type === 'quiz';
      return true;
    });

    contentHtml = filteredQuests
      .map((q) => {
        const typeLabel = APP_STATE.lang === 'ru' ? q.typeRu : q.typeEn;
        const title = APP_STATE.lang === 'ru' ? q.titleRu : q.titleEn;
        const desc = APP_STATE.lang === 'ru' ? q.descRu : q.descEn;
        const loc = q.locationRu
          ? (APP_STATE.lang === 'ru' ? q.locationRu : q.locationEn)
          : (APP_STATE.lang === 'ru' ? 'Онлайн в приложении' : 'In-app poll');

        return `
          <article class="quest-card ${q.completed ? 'completed' : ''}">
            <div class="quest-top-row">
              <span class="quest-type-tag">${typeLabel}</span>
              <span class="quest-reward-pill">+${q.points}</span>
            </div>
            <h3 class="quest-title">${title}</h3>
            <p class="quest-desc">${desc}</p>
            <div class="quest-footer-row">
              <span>📍 ${loc}</span>
              ${
                q.completed
                  ? `<span style="color:var(--accent); font-weight:800;">${t('gami.doneBtn')}</span>`
                  : `<button type="button" class="accent-pill-btn" data-run-quest="${q.id}">${t('gami.startBtn')}</button>`
              }
            </div>
          </article>
        `;
      })
      .join('');
  }

  container.innerHTML = `
    <div class="quests-page-wrap">
      <div class="quests-hero-card">
        <div class="quests-balance-top">
          <div>
            <span class="gami-kicker">${t('gami.pointsUnit')}</span>
            <div class="quests-big-score">${APP_STATE.gamiPoints}</div>
          </div>
          <span class="quests-rank-pill">${t('gami.rankLabel')}</span>
        </div>

        <div class="quests-progress-bar">
          <div class="quests-progress-fill" style="width:${progressPct}%;"></div>
        </div>

        <div class="quests-hero-cta">
          <button type="button" class="primary-qr-btn" id="openQrScannerBtn">${t('gami.scanQrBtn')}</button>
          <button type="button" class="secondary-action-btn" id="openContactQrCardBtn">${t('gami.myCardBtn')}</button>
        </div>
      </div>

      <div class="editorial-filters" id="questFilterChips">
        <button class="filter-chip ${APP_STATE.questFilter === 'all' ? 'active' : ''}" data-qfilter="all">${t('gami.tabAll')}</button>
        <button class="filter-chip ${APP_STATE.questFilter === 'qr' ? 'active' : ''}" data-qfilter="qr">${t('gami.tabQuests')}</button>
        <button class="filter-chip ${APP_STATE.questFilter === 'quiz' ? 'active' : ''}" data-qfilter="quiz">${t('gami.tabQuizzes')}</button>
        <button class="filter-chip ${APP_STATE.questFilter === 'history' ? 'active' : ''}" data-qfilter="history">${t('gami.tabHistory')}</button>
      </div>

      <div class="feed-list">
        ${contentHtml}
      </div>
    </div>
  `;

  container.querySelectorAll('[data-qfilter]').forEach((chip) => {
    chip.addEventListener('click', () => {
      APP_STATE.questFilter = chip.dataset.qfilter;
      renderQuestsScreen();
    });
  });

  container.querySelectorAll('[data-run-quest]').forEach((btn) => {
    btn.addEventListener('click', () => openQuestInteractive(btn.dataset.runQuest));
  });

  document.getElementById('openQrScannerBtn').addEventListener('click', () => openQrScannerModal('q3'));
  document.getElementById('openContactQrCardBtn').addEventListener('click', () => openContactVCardModal());
}

function openQuestInteractive(questId) {
  const q = GAMIFICATION_QUESTS.find((item) => item.id === questId);
  if (!q) return;

  if (q.type === 'qr') {
    openQrScannerModal(q.id);
    return;
  }

  APP_STATE.selectedQuizOption = 0;
  const kicker = document.getElementById('questSheetKicker');
  const body = document.getElementById('questSheetBody');
  kicker.textContent = APP_STATE.lang === 'ru' ? q.typeRu : q.typeEn;

  const question = APP_STATE.lang === 'ru' ? q.questionRu : q.questionEn;
  const options = APP_STATE.lang === 'ru' ? q.optionsRu : q.optionsEn;

  body.innerHTML = `
    <h3 class="article-sheet-title">${question}</h3>
    <div style="display:flex; flex-direction:column; gap:8px;" id="quizOptionsStack">
      ${options
        .map(
          (opt, idx) =>
            `<button type="button" class="quiz-option-btn ${idx === 0 ? 'selected' : ''}" data-quiz-idx="${idx}">${opt}</button>`
        )
        .join('')}
    </div>
    <button type="button" class="sheet-btn-primary" style="width:100%;" id="submitQuizBtn">
      ${APP_STATE.lang === 'ru' ? `Отправить ответ (+${q.points} баллов)` : `Submit Answer (+${q.points} pts)`}
    </button>
  `;

  body.querySelectorAll('[data-quiz-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      APP_STATE.selectedQuizOption = Number(btn.dataset.quizIdx);
      body.querySelectorAll('[data-quiz-idx]').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });

  document.getElementById('submitQuizBtn').addEventListener('click', () => {
    completeQuestAndReward(q.id);
    closeAllSheets();
  });

  openSheet('questActionSheet');
}

function openQrScannerModal(questId) {
  const q = GAMIFICATION_QUESTS.find((item) => item.id === questId) || GAMIFICATION_QUESTS.find((item) => !item.completed);
  const kicker = document.getElementById('questSheetKicker');
  const body = document.getElementById('questSheetBody');
  kicker.textContent = APP_STATE.lang === 'ru' ? 'QR-СКАНЕР ПЛОЩАДКИ' : 'VENUE QR SCANNER';

  const targetTitle = q ? (APP_STATE.lang === 'ru' ? q.titleRu : q.titleEn) : 'QR-визитка участника';
  const reward = q ? q.points : 150;

  body.innerHTML = `
    <div class="qr-scanner-frame">
      <div class="scanner-reticle">
        <div class="scanner-laser"></div>
      </div>
    </div>
    <p class="article-sheet-text" style="text-align:center;">
      ${
        APP_STATE.lang === 'ru'
          ? 'Наведите камеру на QR-метку стенда или QR-визитку другого участника (пропускные бейджи не участвуют в сканировании).'
          : 'Point camera at a booth QR marker or another delegate’s Contact QR (access badges are excluded).'
      }
    </p>
    <button type="button" class="sheet-btn-primary" style="width:100%;" id="simulateQrScanSuccessBtn">
      ${
        APP_STATE.lang === 'ru'
          ? `Симулировать сканирование: «${targetTitle}» (+${reward})`
          : `Simulate Scan: "${targetTitle}" (+${reward})`
      }
    </button>
  `;

  document.getElementById('simulateQrScanSuccessBtn').addEventListener('click', () => {
    if (q && !q.completed) {
      completeQuestAndReward(q.id);
    } else {
      showToast(APP_STATE.lang === 'ru' ? 'Этот QR-код уже был отсканирован ранее' : 'This QR code has already been scanned');
    }
    closeAllSheets();
  });

  openSheet('questActionSheet');
}

function openContactVCardModal() {
  const kicker = document.getElementById('questSheetKicker');
  const body = document.getElementById('questSheetBody');
  kicker.textContent = APP_STATE.lang === 'ru' ? 'ЦИФРОВАЯ ВИЗИТКА УЧАСТНИКА' : 'DELEGATE CONTACT QR';

  const company = document.getElementById('badgeCompanyInput').value || t('profile.companyValue');

  body.innerHTML = `
    <div class="qr-pass-card">
      <div class="qr-pass-top">
        <span>CIPR VCARD • NETWORKING</span>
        <span class="qr-package-pill">+150 PTS</span>
      </div>
      <div class="qr-matrix-box">
        ${generateQrSvg('CIPR-VCARD-8492-NETWORKING')}
      </div>
      <h3 class="qr-holder-name">${t('profile.qrHolderName')}</h3>
      <p class="qr-holder-org">${company}</p>
      <div class="qr-pass-footer">
        <span>VCARD-8492</span>
        <span class="qr-status-live">${APP_STATE.lang === 'ru' ? 'ДЛЯ ОБМЕНА КОНТАКТАМИ' : 'FOR CONTACT EXCHANGE'}</span>
      </div>
    </div>
  `;

  openSheet('questActionSheet');
}

function completeQuestAndReward(questId) {
  const q = GAMIFICATION_QUESTS.find((item) => item.id === questId);
  if (!q || q.completed) return;

  q.completed = true;
  APP_STATE.gamiPoints += q.points;

  GAMIFICATION_HISTORY.unshift({
    id: 'h-' + Date.now(),
    titleRu: q.titleRu,
    titleEn: q.titleEn,
    timeRu: 'Только что',
    timeEn: 'Just now',
    points: `+${q.points}`
  });

  renderQuestsScreen();
  updateTopBarHeader();
  showToast(APP_STATE.lang === 'ru' ? `Начислено +${q.points} баллов ЦИПР!` : `Earned +${q.points} CIPR points!`);
}

/* ==================== БИРЖА ДЕЛОВЫХ КОНТАКТОВ И ВСТРЕЧИ ==================== */
function renderExchange() {
  const list = document.getElementById('exchangeList');
  const incomingCount = MEMBERS_DATA.filter((m) => m.status === 'incoming' && !isBlocked(m.id)).length;
  document.getElementById('requestsCounter').textContent = String(incomingCount);
  const meetingsCounter = document.getElementById('meetingsCounter');
  if (meetingsCounter) {
    meetingsCounter.textContent = String(MEETINGS_DATA.filter((mt) => !isBlocked(mt.memberId)).length);
  }

  if (APP_STATE.exchangeSegment === 'meetings') {
    renderMeetingsList(list);
    return;
  }

  const filtered = MEMBERS_DATA.filter((m) => {
    if (isBlocked(m.id)) return false;

    if (APP_STATE.exchangeSegment === 'requests') {
      return m.status === 'incoming' || m.status === 'outgoing';
    }
    if (APP_STATE.exchangeIndustry !== 'all' && m.industry !== APP_STATE.exchangeIndustry) {
      return false;
    }
    if (APP_STATE.exchangeSearch) {
      const hay = `${m.nameRu} ${m.nameEn} ${m.companyRu} ${m.companyEn} ${m.roleRu} ${m.roleEn} ${m.tagsRu.join(' ')} ${m.tagsEn.join(' ')}`.toLowerCase();
      if (!hay.includes(APP_STATE.exchangeSearch)) return false;
    }
    return true;
  });

  if (filtered.length === 0) {
    list.innerHTML = `<div class="sheet-bio-box" style="text-align:center;">${
      APP_STATE.lang === 'ru' ? 'Участники не найдены' : 'No delegates found'
    }</div>`;
    return;
  }

  list.innerHTML = filtered
    .map((m) => {
      const name = APP_STATE.lang === 'ru' ? m.nameRu : m.nameEn;
      const role = APP_STATE.lang === 'ru' ? m.roleRu : m.roleEn;
      const company = APP_STATE.lang === 'ru' ? m.companyRu : m.companyEn;
      const tags = APP_STATE.lang === 'ru' ? m.tagsRu : m.tagsEn;

      let actionHtml = '';
      if (m.status === 'none') {
        actionHtml = `
          <div class="request-btn-group">
            <button class="btn-meeting-sm" data-schedule-meeting="${m.id}">${t('meeting.scheduleBtn')}</button>
            <button class="btn-connect" data-action="connect" data-id="${m.id}">${
              APP_STATE.lang === 'ru' ? '+ Контакт' : '+ Connect'
            }</button>
          </div>
        `;
      } else if (m.status === 'outgoing') {
        actionHtml = `<button class="btn-connect pending" data-action="cancel" data-id="${m.id}">${
          APP_STATE.lang === 'ru' ? 'Запрос отправлен' : 'Requested'
        }</button>`;
      } else if (m.status === 'incoming') {
        actionHtml = `
          <div class="request-btn-group">
            <button class="btn-decline" data-action="decline" data-id="${m.id}">✕</button>
            <button class="btn-connect" data-action="accept" data-id="${m.id}">${
              APP_STATE.lang === 'ru' ? 'Принять' : 'Accept'
            }</button>
          </div>
        `;
      } else if (m.status === 'connected') {
        actionHtml = `
          <div class="request-btn-group">
            <button class="btn-meeting-sm" data-schedule-meeting="${m.id}">${t('meeting.scheduleBtn')}</button>
            <button class="btn-connect connected" data-action="chat" data-id="${m.id}">${
              APP_STATE.lang === 'ru' ? 'Написать' : 'Message'
            }</button>
          </div>
        `;
      }

      return `
        <article class="member-card" data-member-id="${m.id}">
          <div class="member-top">
            <div class="member-avatar">
              ${m.initials}
              ${m.online ? '<span class="online-indicator"></span>' : ''}
            </div>
            <div class="member-info">
              <h3 class="member-name">${name}</h3>
              <p class="member-role"><span class="member-company">${company}</span> • ${role}</p>
            </div>
          </div>
          <div class="member-tags">
            ${tags.map((tag) => `<span class="skill-tag">${tag}</span>`).join('')}
          </div>
          <div class="member-actions-row">
            <span class="match-label">${
              m.status === 'incoming'
                ? (APP_STATE.lang === 'ru' ? 'Входящий запрос' : 'Incoming request')
                : (APP_STATE.lang === 'ru' ? 'Релевантный профиль' : 'Recommended')
            }</span>
            ${actionHtml}
          </div>
        </article>
      `;
    })
    .join('');

  list.querySelectorAll('.member-card').forEach((card) => {
    card.addEventListener('click', (e) => {
      if (e.target.closest('button')) return;
      openParticipantModal(card.dataset.memberId);
    });
  });

  list.querySelectorAll('[data-schedule-meeting]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      openMeetingModal(btn.dataset.scheduleMeeting);
    });
  });

  list.querySelectorAll('button[data-action]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      handleExchangeAction(btn.dataset.action, btn.dataset.id);
    });
  });
}

function renderMeetingsList(list) {
  const visibleMeetings = MEETINGS_DATA.filter((mt) => !isBlocked(mt.memberId));
  if (visibleMeetings.length === 0) {
    list.innerHTML = `<div class="sheet-bio-box" style="text-align:center;">${
      APP_STATE.lang === 'ru'
        ? 'Назначенных встреч пока нет. Нажмите «📅 Встреча» в карточке участника или в чате.'
        : 'No scheduled meetings yet. Tap "📅 Meet" on any delegate card or chat.'
    }</div>`;
    return;
  }

  list.innerHTML = visibleMeetings
    .map((mt) => {
      const member = MEMBERS_DATA.find((m) => m.id === mt.memberId);
      const room = MEETING_ROOMS.find((r) => r.id === mt.roomId) || MEETING_ROOMS[0];
      const peerName = member ? (APP_STATE.lang === 'ru' ? member.nameRu : member.nameEn) : 'Участник';
      const peerCompany = member ? (APP_STATE.lang === 'ru' ? member.companyRu : member.companyEn) : '';
      const roomName = APP_STATE.lang === 'ru' ? room.nameRu : room.nameEn;
      const roomMeta = APP_STATE.lang === 'ru' ? room.metaRu : room.metaEn;
      const topic = APP_STATE.lang === 'ru' ? mt.topicRu : mt.topicEn;
      const dayLabel = t(`program.${mt.day}`);

      const statusText =
        mt.status === 'confirmed'
          ? t('meeting.statusConfirmed')
          : mt.status === 'declined'
            ? t('meeting.statusDeclined')
            : t('meeting.statusPending');

      return `
        <article class="meeting-card ${mt.status}">
          <div class="meeting-card-top">
            <span class="session-time-pill">${dayLabel} • ${mt.slot}</span>
            <span class="meeting-status-pill ${mt.status}">${statusText}</span>
          </div>
          <div>
            <h3 class="member-name">${peerName}</h3>
            <p class="member-role"><span class="member-company">${peerCompany}</span></p>
          </div>
          <div class="meeting-room-box">
            <span class="meeting-room-title">📍 ${roomName}</span>
            <span class="room-option-meta">${roomMeta}</span>
          </div>
          ${topic ? `<p class="meeting-topic-text">${topic}</p>` : ''}
          <div class="member-actions-row">
            <span class="match-label">ID: ${mt.id.toUpperCase()}</span>
            <div class="request-btn-group">
              <button class="btn-meeting-sm" data-open-peer-chat="${mt.memberId}">
                ${APP_STATE.lang === 'ru' ? 'Перейти в чат' : 'Open Chat'}
              </button>
              ${
                mt.status !== 'declined'
                  ? `<button class="btn-decline" data-cancel-meeting="${mt.id}">${
                      APP_STATE.lang === 'ru' ? 'Отменить' : 'Cancel'
                    }</button>`
                  : ''
              }
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  list.querySelectorAll('[data-open-peer-chat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      handleExchangeAction('chat', btn.dataset.openPeerChat);
    });
  });

  list.querySelectorAll('[data-cancel-meeting]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mt = MEETINGS_DATA.find((item) => item.id === btn.dataset.cancelMeeting);
      if (mt) {
        mt.status = 'declined';
        renderExchange();
        showToast(APP_STATE.lang === 'ru' ? 'Встреча отменена' : 'Meeting cancelled');
      }
    });
  });
}

function handleExchangeAction(action, memberId) {
  const member = MEMBERS_DATA.find((m) => m.id === memberId);
  if (!member) return;

  if (action === 'connect') {
    member.status = 'outgoing';
    showToast(APP_STATE.lang === 'ru' ? 'Запрос на контакт отправлен' : 'Connection request sent');
  } else if (action === 'cancel' || action === 'decline') {
    member.status = 'none';
    showToast(APP_STATE.lang === 'ru' ? 'Запрос отклонен' : 'Request declined');
  } else if (action === 'accept') {
    member.status = 'connected';
    ensureChatForMember(member);
    showToast(APP_STATE.lang === 'ru' ? 'Контакт установлен! Чат открыт' : 'Connected! Chat unlocked');
  } else if (action === 'chat') {
    const chat = ensureChatForMember(member);
    openChatRoom(chat.id);
    return;
  }

  renderExchange();
  renderChats();
}

function ensureChatForMember(member) {
  let chat = CHATS_DATA.find((c) => c.memberId === member.id);
  if (!chat) {
    chat = {
      id: 'c-' + member.id,
      memberId: member.id,
      pinned: false,
      initials: member.initials,
      nameRu: member.nameRu,
      nameEn: member.nameEn,
      subRu: member.companyRu,
      subEn: member.companyEn,
      unread: 0,
      time: 'Сейчас',
      messages: [
        {
          from: 'in',
          textRu: 'Контакт установлен на Бирже ЦИПР. Буду рад(а) пообщаться!',
          textEn: 'Connected via CIPR Networking. Looking forward to chatting!',
          time: 'Сейчас'
        }
      ]
    };
    CHATS_DATA.push(chat);
  }
  return chat;
}

/* ==================== НАЗНАЧЕНИЕ ВСТРЕЧИ И ПЕРЕГОВОРНЫХ ==================== */
function openMeetingModal(memberId) {
  const member = MEMBERS_DATA.find((m) => m.id === memberId);
  if (!member) return;

  APP_STATE.meetingTargetMemberId = member.id;
  APP_STATE.meetingDay = 'day1';
  APP_STATE.meetingSlot = '14:30';
  APP_STATE.meetingRoomId = 'room-4';

  renderMeetingSheet();
  openSheet('meetingSheet');
}

function renderMeetingSheet() {
  const member = MEMBERS_DATA.find((m) => m.id === APP_STATE.meetingTargetMemberId);
  const body = document.getElementById('meetingSheetBody');
  if (!member || !body) return;

  const peerName = APP_STATE.lang === 'ru' ? member.nameRu : member.nameEn;
  const peerCompany = APP_STATE.lang === 'ru' ? member.companyRu : member.companyEn;
  const slots = ['11:30', '13:00', '14:30', '16:00', '17:30', '19:00'];

  body.innerHTML = `
    <div class="meeting-peer-banner">
      <div class="member-avatar">${member.initials}</div>
      <div class="member-info">
        <h3 class="member-name">${peerName}</h3>
        <p class="member-role"><span class="member-company">${peerCompany}</span></p>
      </div>
    </div>

    <div class="meeting-field-block">
      <span class="meeting-block-label">${t('meeting.dateLabel')}</span>
      <div class="slot-pills-grid">
        ${['day1', 'day2', 'day3']
          .map(
            (d) =>
              `<button type="button" class="slot-pill-btn ${APP_STATE.meetingDay === d ? 'active' : ''}" data-meet-day="${d}">${t(
                `program.${d}`
              )}</button>`
          )
          .join('')}
      </div>
    </div>

    <div class="meeting-field-block">
      <span class="meeting-block-label">${t('meeting.slotLabel')}</span>
      <div class="slot-pills-grid">
        ${slots
          .map(
            (sl) =>
              `<button type="button" class="slot-pill-btn ${APP_STATE.meetingSlot === sl ? 'active' : ''}" data-meet-slot="${sl}">${sl}</button>`
          )
          .join('')}
      </div>
    </div>

    <div class="meeting-field-block">
      <span class="meeting-block-label">${t('meeting.roomLabel')}</span>
      <div class="room-selector-list">
        ${MEETING_ROOMS.map((r) => {
          const rName = APP_STATE.lang === 'ru' ? r.nameRu : r.nameEn;
          const rMeta = APP_STATE.lang === 'ru' ? r.metaRu : r.metaEn;
          const rTag = APP_STATE.lang === 'ru' ? r.tagRu : r.tagEn;
          return `
            <button type="button" class="room-option-card ${APP_STATE.meetingRoomId === r.id ? 'active' : ''}" data-meet-room="${r.id}">
              <div class="room-option-info">
                <span class="room-option-name">${rName}</span>
                <span class="room-option-meta">${rMeta}</span>
              </div>
              <span class="room-badge-tag">${rTag}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>

    <div class="meeting-field-block">
      <span class="meeting-block-label">${t('meeting.topicLabel')}</span>
      <input type="text" id="meetingTopicField" class="meeting-topic-input" placeholder="${t('meeting.topicPlaceholder')}" />
    </div>

    <button type="button" class="sheet-btn-primary" id="confirmMeetingInviteBtn" style="width:100%;">
      ${t('meeting.sendInvite')}
    </button>
  `;

  body.querySelectorAll('[data-meet-day]').forEach((btn) => {
    btn.addEventListener('click', () => {
      APP_STATE.meetingDay = btn.dataset.meetDay;
      renderMeetingSheet();
    });
  });

  body.querySelectorAll('[data-meet-slot]').forEach((btn) => {
    btn.addEventListener('click', () => {
      APP_STATE.meetingSlot = btn.dataset.meetSlot;
      renderMeetingSheet();
    });
  });

  body.querySelectorAll('[data-meet-room]').forEach((btn) => {
    btn.addEventListener('click', () => {
      APP_STATE.meetingRoomId = btn.dataset.meetRoom;
      renderMeetingSheet();
    });
  });

  document.getElementById('confirmMeetingInviteBtn').addEventListener('click', () => {
    submitMeetingInvitation();
  });
}

function submitMeetingInvitation() {
  const member = MEMBERS_DATA.find((m) => m.id === APP_STATE.meetingTargetMemberId);
  if (!member) return;

  const topicVal = document.getElementById('meetingTopicField').value.trim();
  const room = MEETING_ROOMS.find((r) => r.id === APP_STATE.meetingRoomId) || MEETING_ROOMS[0];
  const newMeeting = {
    id: 'mt-' + Date.now(),
    memberId: member.id,
    day: APP_STATE.meetingDay,
    slot: APP_STATE.meetingSlot,
    roomId: room.id,
    topicRu: topicVal || 'Деловая встреча на площадке ЦИПР',
    topicEn: topicVal || 'B2B meeting at CIPR venue',
    status: 'pending'
  };

  MEETINGS_DATA.unshift(newMeeting);

  if (member.status === 'none') {
    member.status = 'outgoing';
  }

  const chat = ensureChatForMember(member);
  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  chat.messages.push({
    from: 'invite',
    meetingId: newMeeting.id,
    time: timeStr
  });
  chat.time = timeStr;

  renderExchange();
  renderChats();
  openChatRoom(chat.id);
  showToast(APP_STATE.lang === 'ru' ? 'Приглашение на встречу отправлено' : 'Meeting invitation sent');

  setTimeout(() => {
    if (newMeeting.status === 'pending') {
      newMeeting.status = 'confirmed';
      const pNameRu = member.nameRu;
      const pNameEn = member.nameEn;
      APP_STATE.notifications.unshift({
        id: 'n-' + Date.now(),
        unread: true,
        type: 'meeting',
        time: 'Только что',
        timeEn: 'Just now',
        catRu: 'ВСТРЕЧИ',
        catEn: 'MEETINGS',
        titleRu: `${pNameRu} подтвердил(а) встречу`,
        titleEn: `${pNameEn} confirmed your meeting`,
        descRu: `${I18N.ru[`program.${newMeeting.day}`]} • ${newMeeting.slot} — ${room.nameRu}`,
        descEn: `${I18N.en[`program.${newMeeting.day}`]} • ${newMeeting.slot} — ${room.nameEn}`,
        action: { kind: 'meetings' }
      });
      updateBadgesAndSync();
      renderExchange();
      if (APP_STATE.activeChatId === chat.id) {
        renderChatMessages(chat);
      }
      showToast(APP_STATE.lang === 'ru' ? `${pNameRu} подтвердил(а) встречу!` : `${pNameEn} confirmed the meeting!`);
    }
  }, 2400);
}

/* ==================== ЧАТЫ ==================== */
function renderChats() {
  const list = document.getElementById('chatList');
  const visibleChats = CHATS_DATA.filter((c) => !isBlocked(c.memberId));
  const totalUnread = visibleChats.reduce((acc, c) => acc + c.unread, 0);
  const badge = document.getElementById('chatsUnreadBadge');
  badge.textContent = String(totalUnread);
  badge.classList.toggle('hidden', totalUnread === 0);

  const filtered = visibleChats.filter((c) => {
    if (!APP_STATE.chatSearch) return true;
    const hay = `${c.nameRu} ${c.nameEn} ${c.subRu} ${c.subEn}`.toLowerCase();
    return hay.includes(APP_STATE.chatSearch);
  });

  list.innerHTML = filtered
    .map((c) => {
      const name = APP_STATE.lang === 'ru' ? c.nameRu : c.nameEn;
      const lastMsg = c.messages[c.messages.length - 1];
      const preview = lastMsg
        ? lastMsg.from === 'invite'
          ? (APP_STATE.lang === 'ru' ? '📅 Приглашение на встречу' : '📅 Meeting invitation')
          : (APP_STATE.lang === 'ru' ? lastMsg.textRu : lastMsg.textEn)
        : '';

      return `
        <div class="chat-row ${c.pinned ? 'pinned-service' : ''}" data-chat-id="${c.id}">
          <div class="chat-avatar">${c.initials}</div>
          <div class="chat-body">
            <div class="chat-top-line">
              <span class="chat-peer-name">${name}</span>
              <span class="chat-time">${c.time}</span>
            </div>
            <div class="chat-bottom-line">
              <span class="chat-preview">${preview}</span>
              ${c.unread > 0 ? `<span class="unread-pill">${c.unread}</span>` : ''}
            </div>
          </div>
        </div>
      `;
    })
    .join('');

  list.querySelectorAll('.chat-row').forEach((row) => {
    row.addEventListener('click', () => openChatRoom(row.dataset.chatId));
  });
}

/* ==================== ИНФОЦЕНТР (FAQ) ==================== */
function renderFaq() {
  const list = document.getElementById('faqAccordionList');
  list.innerHTML = FAQ_DATA.map((item, idx) => {
    const cat = APP_STATE.lang === 'ru' ? item.catRu : item.catEn;
    const q = APP_STATE.lang === 'ru' ? item.qRu : item.qEn;
    const a = APP_STATE.lang === 'ru' ? item.aRu : item.aEn;

    return `
      <div class="faq-item ${idx === 0 ? 'open' : ''}">
        <button class="faq-trigger" type="button">
          <div class="faq-q-wrap">
            <span class="faq-cat-kicker">${cat}</span>
            <span class="faq-question">${q}</span>
          </div>
          <span class="faq-chevron">⌄</span>
        </button>
        <div class="faq-answer-panel" style="${idx === 0 ? 'max-height: 180px;' : ''}">
          <div class="faq-answer-inner">${a}</div>
        </div>
      </div>
    `;
  }).join('');

  list.querySelectorAll('.faq-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const item = trigger.parentElement;
      const panel = item.querySelector('.faq-answer-panel');
      const isOpen = item.classList.contains('open');
      item.classList.toggle('open', !isOpen);
      panel.style.maxHeight = !isOpen ? panel.scrollHeight + 'px' : '0px';
    });
  });
}

/* ==================== ПРОФИЛЬ, СИНХРОНИЗАЦИЯ И БЕЗОПАСНОСТЬ ==================== */
function initSettings() {
  document.querySelectorAll('#themeSelector .mini-seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      APP_STATE.theme = btn.dataset.themeVal;
      document.documentElement.setAttribute('data-theme', APP_STATE.theme);
      document.querySelectorAll('#themeSelector .mini-seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.querySelectorAll('#accentSelector .accent-swatch').forEach((btn) => {
    btn.addEventListener('click', () => {
      APP_STATE.accent = btn.dataset.accentVal;
      document.documentElement.setAttribute('data-accent', APP_STATE.accent);
      document.querySelectorAll('#accentSelector .accent-swatch').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  document.querySelectorAll('#langSelector .mini-seg-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      APP_STATE.lang = btn.dataset.langVal;
      document.querySelectorAll('#langSelector .mini-seg-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      renderAll();
    });
  });

  const companyInput = document.getElementById('badgeCompanyInput');
  const roleInput = document.getElementById('badgeRoleInput');
  const syncBadge = () => {
    const indicator = document.getElementById('badgeSyncStatus');
    const syncText = document.getElementById('badgeSyncText');
    indicator.classList.add('syncing');
    syncText.textContent = 'SYNCING...';
    updateBadgesAndSync();

    clearTimeout(syncBadge._timer);
    syncBadge._timer = setTimeout(() => {
      indicator.classList.remove('syncing');
      syncText.textContent = 'SYNCED';
      showToast(APP_STATE.lang === 'ru' ? 'Данные бейджа обновлены' : 'Badge credentials synced');
    }, 650);
  };

  companyInput.addEventListener('input', syncBadge);
  roleInput.addEventListener('input', syncBadge);

  document.getElementById('exchangeVisibilityToggle').addEventListener('change', (e) => {
    showToast(
      e.target.checked
        ? (APP_STATE.lang === 'ru' ? 'Профиль виден на Бирже' : 'Profile visible in directory')
        : (APP_STATE.lang === 'ru' ? 'Профиль скрыт из поиска' : 'Profile hidden from directory')
    );
  });

  document.getElementById('pushNotificationsToggle').addEventListener('change', (e) => {
    showToast(
      e.target.checked
        ? (APP_STATE.lang === 'ru' ? 'Уведомления включены' : 'Notifications enabled')
        : (APP_STATE.lang === 'ru' ? 'Уведомления отключены' : 'Notifications muted')
    );
  });
}

function updateBadgesAndSync() {
  const company = document.getElementById('badgeCompanyInput').value || t('profile.companyValue');
  const role = document.getElementById('badgeRoleInput').value || t('profile.roleValue');
  document.getElementById('qrPassCompany').textContent = company;
  document.getElementById('qrPassRole').textContent = role;

  const unreadNotifs = APP_STATE.notifications.filter((n) => n.unread).length;
  const dot = document.getElementById('notifDot');
  if (dot) dot.classList.toggle('hidden', unreadNotifs === 0);
}

/* ==================== ЖАЛОБЫ, БЛОКИРОВКА И ЧЕРНЫЙ СПИСОК ==================== */
function openSafetyModal(memberId) {
  const member = MEMBERS_DATA.find((m) => m.id === memberId);
  if (!member) return;

  APP_STATE.activeSafetyMemberId = member.id;
  APP_STATE.selectedSafetyReason = 'spam';
  renderSafetySheet();
  openSheet('safetyActionSheet');
}

function renderSafetySheet() {
  const member = MEMBERS_DATA.find((m) => m.id === APP_STATE.activeSafetyMemberId);
  const body = document.getElementById('safetySheetBody');
  if (!member || !body) return;

  const peerName = APP_STATE.lang === 'ru' ? member.nameRu : member.nameEn;
  const peerCompany = APP_STATE.lang === 'ru' ? member.companyRu : member.companyEn;

  const reasons = [
    { id: 'spam', label: t('safety.reasonSpam') },
    { id: 'abuse', label: t('safety.reasonAbuse') },
    { id: 'fake', label: t('safety.reasonFake') }
  ];

  body.innerHTML = `
    <div class="meeting-peer-banner">
      <div class="member-avatar">${member.initials}</div>
      <div class="member-info">
        <h3 class="member-name">${peerName}</h3>
        <p class="member-role"><span class="member-company">${peerCompany}</span></p>
      </div>
    </div>

    <div class="meeting-field-block">
      <span class="meeting-block-label">${t('safety.reasonLabel')}</span>
      <div style="display:flex; flex-direction:column; gap:7px;">
        ${reasons
          .map(
            (r) =>
              `<button type="button" class="safety-reason-btn ${APP_STATE.selectedSafetyReason === r.id ? 'active' : ''}" data-safety-reason="${r.id}">${r.label}</button>`
          )
          .join('')}
      </div>
    </div>

    <div style="display:flex; flex-direction:column; gap:8px;">
      <button type="button" class="btn-danger-ios" id="confirmBlockAndReportBtn">
        ${t('safety.blockAndReportBtn')}
      </button>
      <button type="button" class="sheet-btn-secondary" style="width:100%;" id="confirmReportOnlyBtn">
        ${t('safety.reportOnlyBtn')}
      </button>
    </div>
  `;

  body.querySelectorAll('[data-safety-reason]').forEach((btn) => {
    btn.addEventListener('click', () => {
      APP_STATE.selectedSafetyReason = btn.dataset.safetyReason;
      renderSafetySheet();
    });
  });

  document.getElementById('confirmReportOnlyBtn').addEventListener('click', () => {
    closeAllSheets();
    showToast(
      APP_STATE.lang === 'ru'
        ? 'Жалоба отправлена в службу модерации ЦИПР'
        : 'Report sent to CIPR moderation team'
    );
  });

  document.getElementById('confirmBlockAndReportBtn').addEventListener('click', () => {
    if (!APP_STATE.blockedIds.includes(member.id)) {
      APP_STATE.blockedIds.push(member.id);
    }
    member.status = 'none';
    closeAllSheets();
    if (APP_STATE.screen === 'chat-room') {
      switchScreen('chats', 3);
    }
    renderExchange();
    renderChats();
    renderBlockedUsers();
    showToast(
      APP_STATE.lang === 'ru'
        ? `${peerName} заблокирован и скрыт`
        : `${peerName} has been blocked and hidden`
    );
  });
}

function renderBlockedUsers() {
  const container = document.getElementById('blockedUsersList');
  const countLabel = document.getElementById('blockedCountLabel');
  if (!container) return;

  if (countLabel) {
    countLabel.textContent = String(APP_STATE.blockedIds.length);
  }

  if (APP_STATE.blockedIds.length === 0) {
    container.innerHTML = `
      <div class="ios-setting-row">
        <span class="row-desc">${t('safety.blockedEmpty')}</span>
      </div>
    `;
    return;
  }

  container.innerHTML = APP_STATE.blockedIds
    .map((id) => {
      const m = MEMBERS_DATA.find((item) => item.id === id);
      if (!m) return '';
      const name = APP_STATE.lang === 'ru' ? m.nameRu : m.nameEn;
      const company = APP_STATE.lang === 'ru' ? m.companyRu : m.companyEn;
      return `
        <div class="ios-setting-row">
          <div class="setting-text">
            <span class="row-title">${name}</span>
            <span class="row-desc">${company}</span>
          </div>
          <button type="button" class="btn-meeting-sm" data-unblock-id="${m.id}">
            ${t('safety.unblockBtn')}
          </button>
        </div>
      `;
    })
    .join('');

  container.querySelectorAll('[data-unblock-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.unblockId;
      APP_STATE.blockedIds = APP_STATE.blockedIds.filter((id) => id !== targetId);
      renderBlockedUsers();
      renderExchange();
      renderChats();
      showToast(APP_STATE.lang === 'ru' ? 'Участник разблокирован' : 'Delegate unblocked');
    });
  });
}

function ensureProfileLogoutButton() {
  const profileScreen = document.querySelector('.screen[data-screen="profile"]');
  if (!profileScreen) return;

  const label = APP_STATE.lang === 'en' ? 'Sign Out' : 'Выйти из аккаунта';
  let btn = document.getElementById('profileLogoutBtn');

  if (!btn) {
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'profileLogoutBtn';
    btn.className = 'btn-danger-ios';
    btn.style.marginTop = '4px';
    btn.addEventListener('click', () => {
      try {
        localStorage.removeItem('cipr_app_session');
      } catch (e) {}
      window.location.href = 'cipr.html';
    });
    profileScreen.appendChild(btn);
  }

  btn.textContent = label;
}

/* ==================== МОДАЛЬНЫЕ ШТОРКИ (iOS 27 SHEETS) ==================== */
function initModals() {
  const backdrop = document.getElementById('sheetBackdrop');
  backdrop.addEventListener('click', () => closeAllSheets());

  document.querySelectorAll('[data-close-sheet]').forEach((btn) => {
    btn.addEventListener('click', () => closeAllSheets());
  });

  const openQr = () => {
    renderQrSvg();
    openSheet('qrBadgeSheet');
  };

  document.getElementById('openQrBadgeBtn').addEventListener('click', openQr);
  document.getElementById('profileQrTrigger').addEventListener('click', openQr);

  document.getElementById('openNotificationsBtn').addEventListener('click', () => {
    renderNotificationsSheet();
    openSheet('notificationsSheet');
  });

  document.getElementById('markAllNotifReadBtn').addEventListener('click', () => {
    APP_STATE.notifications.forEach((n) => (n.unread = false));
    updateBadgesAndSync();
    renderNotificationsSheet();
    showToast(APP_STATE.lang === 'ru' ? 'Все уведомления прочитаны' : 'All notifications marked as read');
  });

  document.getElementById('chatScheduleMeetingBtn').addEventListener('click', () => {
    hideAppIosKeyboard();
    const chat = CHATS_DATA.find((c) => c.id === APP_STATE.activeChatId);
    const targetId = (chat && chat.memberId) || 'm1';
    openMeetingModal(targetId);
  });

  document.getElementById('chatSafetyMenuBtn').addEventListener('click', () => {
    hideAppIosKeyboard();
    const chat = CHATS_DATA.find((c) => c.id === APP_STATE.activeChatId);
    if (!chat || !chat.memberId) {
      showToast(
        APP_STATE.lang === 'ru'
          ? 'Официальный канал поддержки ЦИПР'
          : 'Official CIPR Support Channel'
      );
      return;
    }
    openSafetyModal(chat.memberId);
  });

  document.getElementById('chatComposerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    submitCurrentChatMessage();
  });
}

function submitCurrentChatMessage() {
  const input = document.getElementById('chatMessageInput');
  const text = input.value.trim();
  if (!text || !APP_STATE.activeChatId) return;

  const chat = CHATS_DATA.find((c) => c.id === APP_STATE.activeChatId);
  if (!chat) return;

  const now = new Date();
  const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  chat.messages.push({
    from: 'out',
    textRu: text,
    textEn: text,
    time: timeStr
  });
  chat.time = timeStr;
  input.value = '';
  renderChatMessages(chat);
  renderChats();
}

function renderNotificationsSheet() {
  const body = document.getElementById('notificationsSheetBody');
  if (!body) return;

  const iconMap = {
    meeting: '📅',
    request: '🤝',
    program: '★',
    chat: '💬'
  };

  body.innerHTML = APP_STATE.notifications
    .map((n) => {
      const cat = APP_STATE.lang === 'ru' ? n.catRu : n.catEn;
      const time = APP_STATE.lang === 'ru' ? n.time : n.timeEn;
      const title = APP_STATE.lang === 'ru' ? n.titleRu : n.titleEn;
      const desc = APP_STATE.lang === 'ru' ? n.descRu : n.descEn;
      const icon = iconMap[n.type] || '🔔';

      return `
        <button type="button" class="notif-item-card ${n.unread ? 'unread' : ''}" data-notif-id="${n.id}">
          <span class="notif-type-icon">${icon}</span>
          <div class="notif-item-content">
            <div class="notif-item-top">
              <span class="notif-item-cat">${cat}</span>
              <span class="notif-item-time">${time}</span>
            </div>
            <h4 class="notif-item-title">${title}</h4>
            <p class="notif-item-desc">${desc}</p>
          </div>
          ${n.unread ? '<span class="notif-unread-badge"></span>' : ''}
        </button>
      `;
    })
    .join('');

  body.querySelectorAll('[data-notif-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const notif = APP_STATE.notifications.find((item) => item.id === btn.dataset.notifId);
      if (!notif) return;
      notif.unread = false;
      updateBadgesAndSync();
      closeAllSheets();

      if (notif.action.kind === 'meetings') {
        APP_STATE.exchangeSegment = 'meetings';
        switchScreen('exchange', 2);
        document.querySelectorAll('#exchangeSegmented .segment-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.segment === 'meetings');
        });
        document.getElementById('industryFilters').classList.add('hidden');
        updateSegmentThumb();
        renderExchange();
      } else if (notif.action.kind === 'requests') {
        APP_STATE.exchangeSegment = 'requests';
        switchScreen('exchange', 2);
        document.querySelectorAll('#exchangeSegmented .segment-btn').forEach((b) => {
          b.classList.toggle('active', b.dataset.segment === 'requests');
        });
        document.getElementById('industryFilters').classList.add('hidden');
        updateSegmentThumb();
        renderExchange();
      } else if (notif.action.kind === 'session') {
        openSessionPage(notif.action.id);
      } else if (notif.action.kind === 'chat') {
        openChatRoom(notif.action.id);
      }
    });
  });
}

function openSheet(sheetId) {
  closeAllSheets(true);
  document.getElementById('sheetBackdrop').classList.add('visible');
  document.getElementById(sheetId).classList.add('open');
}

function closeAllSheets(keepBackdrop = false) {
  document.querySelectorAll('.ios-bottom-sheet').forEach((s) => s.classList.remove('open'));
  if (!keepBackdrop) {
    document.getElementById('sheetBackdrop').classList.remove('visible');
  }
}

function generateQrSvg(seedText) {
  const size = 21;
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }

  let rects = '';
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const inTopLeft = x < 7 && y < 7;
      const inTopRight = x >= size - 7 && y < 7;
      const inBottomLeft = x < 7 && y >= size - 7;

      let filled = false;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lx = inTopRight ? x - (size - 7) : x;
        const ly = inBottomLeft ? y - (size - 7) : y;
        filled = lx === 0 || lx === 6 || ly === 0 || ly === 6 || (lx >= 2 && lx <= 4 && ly >= 2 && ly <= 4);
      } else {
        filled = ((x * 17 + y * 31 + hash) % 7) < 3;
      }

      if (filled) {
        rects += `<rect x="${x * 10}" y="${y * 10}" width="10" height="10" rx="2" fill="#0D0D0F" />`;
      }
    }
  }

  return `<svg viewBox="0 0 210 210" xmlns="http://www.w3.org/2000/svg">${rects}</svg>`;
}

function renderQrSvg() {
  const company = document.getElementById('badgeCompanyInput').value || 'CIPR';
  document.getElementById('qrSvgContainer').innerHTML = generateQrSvg(`CIPR-8492-${company}`);
}

function openParticipantModal(memberId) {
  const m = MEMBERS_DATA.find((item) => item.id === memberId);
  if (!m) return;

  const name = APP_STATE.lang === 'ru' ? m.nameRu : m.nameEn;
  const role = APP_STATE.lang === 'ru' ? m.roleRu : m.roleEn;
  const company = APP_STATE.lang === 'ru' ? m.companyRu : m.companyEn;
  const bio = APP_STATE.lang === 'ru' ? m.bioRu : m.bioEn;
  const tags = APP_STATE.lang === 'ru' ? m.tagsRu : m.tagsEn;

  const body = document.getElementById('participantSheetBody');
  body.innerHTML = `
    <div class="sheet-profile-head">
      <div class="sheet-avatar-lg">${m.initials}</div>
      <div class="member-info">
        <h3 class="member-name">${name}</h3>
        <p class="member-role"><span class="member-company">${company}</span></p>
        <p class="member-role">${role}</p>
      </div>
    </div>
    <div class="member-tags">
      ${tags.map((tag) => `<span class="skill-tag">${tag}</span>`).join('')}
    </div>
    <div class="sheet-bio-box">${bio}</div>
    <div class="sheet-cta-row">
      <button class="sheet-btn-secondary" id="sheetScheduleMeetBtn">${t('meeting.scheduleBtn')}</button>
      <button class="sheet-btn-primary" id="sheetPrimaryActionBtn">
        ${
          m.status === 'connected'
            ? (APP_STATE.lang === 'ru' ? 'Перейти в чат' : 'Open Chat')
            : m.status === 'incoming'
              ? (APP_STATE.lang === 'ru' ? 'Принять запрос' : 'Accept Request')
              : (APP_STATE.lang === 'ru' ? 'Отправить запрос' : 'Send Request')
        }
      </button>
    </div>
    <button type="button" class="btn-danger-link" id="sheetSafetyBtn">
      ${t('safety.actionBtn')}
    </button>
  `;

  document.getElementById('sheetScheduleMeetBtn').addEventListener('click', () => {
    openMeetingModal(m.id);
  });

  document.getElementById('sheetPrimaryActionBtn').addEventListener('click', () => {
    if (m.status === 'connected') {
      closeAllSheets();
      handleExchangeAction('chat', m.id);
    } else if (m.status === 'incoming') {
      handleExchangeAction('accept', m.id);
      closeAllSheets();
    } else {
      handleExchangeAction('connect', m.id);
      closeAllSheets();
    }
  });

  document.getElementById('sheetSafetyBtn').addEventListener('click', () => {
    openSafetyModal(m.id);
  });

  openSheet('participantSheet');
}

function openArticleModal(newsId) {
  const item = NEWS_DATA.find((n) => n.id === newsId);
  if (!item) return;

  document.getElementById('articleSheetKicker').textContent = APP_STATE.lang === 'ru' ? item.catRu : item.catEn;
  document.getElementById('articleSheetBody').innerHTML = `
    <h3 class="article-sheet-title">${APP_STATE.lang === 'ru' ? item.titleRu : item.titleEn}</h3>
    <span class="article-sheet-date">${APP_STATE.lang === 'ru' ? item.timeRu : item.timeEn} • ${item.readTime}</span>
    <p class="article-sheet-text">${APP_STATE.lang === 'ru' ? item.fullRu : item.fullEn}</p>
  `;
  openSheet('articleSheet');
}

/* ==================== ИНТЕРАКТИВНАЯ SVG-СХЕМА ПАВИЛЬОНОВ ==================== */
function openVenueFloorplanByZone(zoneId) {
  let foundPav = 'pav1';
  VENUE_MAP_DATA.forEach((p) => {
    if (p.zones.some((z) => z.id === zoneId)) {
      foundPav = p.id;
    }
  });
  openVenueFloorplan(foundPav, zoneId);
}

function openVenueFloorplan(pavilionId, zoneId) {
  APP_STATE.activeMapPavilion = pavilionId || 'pav1';
  const pav = VENUE_MAP_DATA.find((p) => p.id === APP_STATE.activeMapPavilion) || VENUE_MAP_DATA[0];
  if (zoneId && pav.zones.some((z) => z.id === zoneId)) {
    APP_STATE.activeMapZone = zoneId;
  } else {
    APP_STATE.activeMapZone = pav.zones[0].id;
  }

  document.getElementById('articleSheetKicker').textContent = t('map.kicker');
  renderVenueFloorplanSheet();
  openSheet('articleSheet');
}

function renderVenueFloorplanSheet() {
  const body = document.getElementById('articleSheetBody');
  const pav = VENUE_MAP_DATA.find((p) => p.id === APP_STATE.activeMapPavilion) || VENUE_MAP_DATA[0];
  const zone = pav.zones.find((z) => z.id === APP_STATE.activeMapZone) || pav.zones[0];
  if (!body || !pav || !zone) return;

  const pavSub = APP_STATE.lang === 'ru' ? pav.subtitleRu : pav.subtitleEn;
  const zoneTitle = APP_STATE.lang === 'ru' ? zone.titleRu : zone.titleEn;
  const zoneDesc = APP_STATE.lang === 'ru' ? zone.descRu : zone.descEn;

  const zoneSessions = PROGRAM_SESSIONS.filter((s) => s.mapZoneId === zone.id);
  const zoneSessionsHtml =
    zoneSessions.length > 0
      ? `
      <div style="display:flex; flex-direction:column; gap:6px; margin-top:4px;">
        <span class="section-label">${t('map.zoneSessionsLabel')}</span>
        ${zoneSessions
          .map((s) => {
            const sTitle = APP_STATE.lang === 'ru' ? s.titleRu : s.titleEn;
            return `
              <button type="button" class="quiz-option-btn" data-map-session="${s.id}" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <span style="font-size:11px; line-height:1.35;">${s.time} • ${sTitle}</span>
                <span style="color:var(--accent); font-weight:800;">→</span>
              </button>
            `;
          })
          .join('')}
      </div>
    `
      : '';

  const rowH = 54;
  const rowGap = 10;
  const pad = 14;
  const svgH = pad * 2 + pav.zones.length * rowH + Math.max(0, pav.zones.length - 1) * rowGap;

  const svgZones = pav.zones
    .map((z, idx) => {
      const isSelected = z.id === zone.id;
      const sub = APP_STATE.lang === 'ru' ? z.subRu : z.subEn;
      const y = pad + idx * (rowH + rowGap);
      const cx = 160;
      const cy = y + rowH / 2;
      return `
        <g class="map-zone-group ${isSelected ? 'selected' : ''}" data-map-zone="${z.id}">
          <rect class="map-zone-rect" x="${pad}" y="${y}" width="${320 - pad * 2}" height="${rowH}" rx="12" />
          <text class="map-zone-code" x="${cx}" y="${cy - 4}" text-anchor="middle">${z.code}</text>
          <text class="map-zone-sub" x="${cx}" y="${cy + 11}" text-anchor="middle">${sub}</text>
        </g>
      `;
    })
    .join('');

  body.innerHTML = `
    <div class="venue-map-tabs">
      ${VENUE_MAP_DATA.map((p) => {
        const label = APP_STATE.lang === 'ru' ? p.tabRu : p.tabEn;
        return `<button type="button" class="map-pavilion-btn ${p.id === pav.id ? 'active' : ''}" data-map-pav="${p.id}">${label}</button>`;
      }).join('')}
    </div>

    <span class="article-sheet-date">${pavSub}</span>

    <div class="svg-floorplan-box">
      <svg viewBox="0 0 320 ${svgH}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${pavSub}">
        <rect x="4" y="4" width="312" height="${svgH - 8}" rx="16" fill="none" stroke="rgba(142,142,147,0.22)" stroke-dasharray="4 4" />
        ${svgZones}
      </svg>
    </div>

    <div class="map-selected-card">
      <div class="map-selected-top">
        <span class="session-track-kicker">${zone.code}</span>
        <span class="article-sheet-date">${APP_STATE.lang === 'ru' ? 'НАЖМИТЕ НА ЗОНУ НА СХЕМЕ' : 'TAP ANY ZONE ON MAP'}</span>
      </div>
      <h4 class="speaker-detail-name">${zoneTitle}</h4>
      <p class="article-sheet-text">${zoneDesc}</p>
      ${zoneSessionsHtml}
    </div>
  `;

  body.querySelectorAll('[data-map-pav]').forEach((btn) => {
    btn.addEventListener('click', () => {
      APP_STATE.activeMapPavilion = btn.dataset.mapPav;
      const nextPav = VENUE_MAP_DATA.find((p) => p.id === APP_STATE.activeMapPavilion) || VENUE_MAP_DATA[0];
      APP_STATE.activeMapZone = nextPav.zones[0].id;
      renderVenueFloorplanSheet();
    });
  });

  body.querySelectorAll('[data-map-zone]').forEach((group) => {
    group.addEventListener('click', () => {
      APP_STATE.activeMapZone = group.dataset.mapZone;
      renderVenueFloorplanSheet();
    });
  });

  body.querySelectorAll('[data-map-session]').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeAllSheets();
      openSessionPage(btn.dataset.mapSession);
    });
  });
}

/* ==================== ПОЛНОЭКРАННАЯ СТРАНИЦА ДИАЛОГА ЧАТА ==================== */
function openChatRoom(chatId) {
  const chat = CHATS_DATA.find((c) => c.id === chatId);
  if (!chat) return;

  closeAllSheets();
  APP_STATE.activeChatId = chat.id;
  chat.unread = 0;

  document.getElementById('chatRoomAvatar').textContent = chat.initials;
  document.getElementById('chatRoomName').textContent = APP_STATE.lang === 'ru' ? chat.nameRu : chat.nameEn;
  document.getElementById('chatRoomSub').textContent = APP_STATE.lang === 'ru' ? chat.subRu : chat.subEn;

  const meetBtn = document.getElementById('chatScheduleMeetingBtn');
  if (meetBtn) {
    meetBtn.classList.toggle('hidden', !chat.memberId);
  }

  const safetyBtn = document.getElementById('chatSafetyMenuBtn');
  if (safetyBtn) {
    safetyBtn.classList.toggle('hidden', !chat.memberId);
  }

  switchScreen('chat-room');
  renderChatMessages(chat);
  renderChats();
}

function renderChatMessages(chat) {
  const area = document.getElementById('chatMessagesArea');
  area.innerHTML = chat.messages
    .map((m) => {
      if (m.from === 'invite') {
        const mt = MEETINGS_DATA.find((item) => item.id === m.meetingId);
        const room = mt ? MEETING_ROOMS.find((r) => r.id === mt.roomId) : MEETING_ROOMS[0];
        const status = mt ? mt.status : 'pending';
        const statusLabel =
          status === 'confirmed'
            ? t('meeting.statusConfirmed')
            : status === 'declined'
              ? t('meeting.statusDeclined')
              : t('meeting.statusPending');
        const roomTitle = room ? (APP_STATE.lang === 'ru' ? room.nameRu : room.nameEn) : '';
        const dayStr = mt ? t(`program.${mt.day}`) : '';
        const topicStr = mt ? (APP_STATE.lang === 'ru' ? mt.topicRu : mt.topicEn) : '';

        return `
          <div class="chat-meeting-invite">
            <div class="invite-header-row">
              <span class="invite-kicker">📅 ${APP_STATE.lang === 'ru' ? 'ПРИГЛАШЕНИЕ НА ВСТРЕЧУ' : 'MEETING INVITATION'}</span>
              <span class="meeting-status-pill ${status}">${statusLabel}</span>
            </div>
            <div class="invite-details">${dayStr} • ${mt ? mt.slot : ''} — ${roomTitle}</div>
            <div class="invite-sub">${topicStr}</div>
          </div>
        `;
      }

      const text = APP_STATE.lang === 'ru' ? m.textRu : m.textEn;
      return `
        <div class="msg-bubble ${m.from === 'out' ? 'outgoing' : 'incoming'}">
          <span>${text}</span>
          <span class="msg-time">${m.time}</span>
        </div>
      `;
    })
    .join('');

  area.scrollTop = area.scrollHeight;
}

/* ==================== ЭКРАННАЯ КЛАВИАТУРА iOS 27.0 ==================== */
const APP_KB_STATE = {
  layout: 'ru',
  numeric: false,
  shift: false
};

const APP_KB_ROWS = {
  ru: [
    ['й', 'ц', 'у', 'к', 'е', 'н', 'г', 'ш', 'щ', 'з', 'х'],
    ['ф', 'ы', 'в', 'а', 'п', 'р', 'о', 'л', 'д', 'ж', 'э'],
    ['я', 'ч', 'с', 'м', 'и', 'т', 'ь', 'б', 'ю']
  ],
  en: [
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'],
    ['z', 'x', 'c', 'v', 'b', 'n', 'm']
  ],
  num: [
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
    ['-', '/', ':', ';', '(', ')', '₽', '&', '@', '"'],
    ['.', ',', '?', '!', '«', '»', '—']
  ]
};

const APP_KB_SUGGESTIONS = {
  ru: ['Добрый день!', 'Договорились', 'Встречаемся в Павильоне №1'],
  en: ['Sounds great!', 'Let’s meet', 'See you in Pavilion #1']
};

function initAppIosKeyboard() {
  const input = document.getElementById('chatMessageInput');
  const form = document.getElementById('chatComposerForm');
  const kb = document.getElementById('iosKeyboard');
  const doneBtn = document.getElementById('iosKbDoneBtn');
  const modeBtn = document.getElementById('iosKbModeSwitch');
  const globeBtn = document.getElementById('iosKbGlobeBtn');
  const spaceBtn = document.getElementById('iosKbSpaceBtn');
  const commaBtn = document.getElementById('iosKbCommaBtn');
  const returnBtn = document.getElementById('iosKbReturnBtn');

  if (!input || !kb) return;

  input.setAttribute('inputmode', 'none');

  const activateComposer = () => {
    showAppIosKeyboard();
    if (document.activeElement !== input) {
      input.focus({ preventScroll: true });
    }
  };

  input.addEventListener('focus', activateComposer);
  input.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    activateComposer();
  });

  if (form) {
    form.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button[type="submit"]')) return;
      e.stopPropagation();
      activateComposer();
    });
  }

  kb.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
  });

  if (doneBtn) {
    doneBtn.addEventListener('click', () => {
      hideAppIosKeyboard();
      input.blur();
    });
  }

  if (modeBtn) {
    modeBtn.addEventListener('click', () => {
      APP_KB_STATE.numeric = !APP_KB_STATE.numeric;
      renderAppIosKeyboard();
    });
  }

  if (globeBtn) {
    globeBtn.addEventListener('click', () => {
      APP_KB_STATE.numeric = false;
      APP_KB_STATE.layout = APP_KB_STATE.layout === 'ru' ? 'en' : 'ru';
      renderAppIosKeyboard();
    });
  }

  if (spaceBtn) {
    spaceBtn.addEventListener('click', () => appendToChatInput(' '));
  }

  if (commaBtn) {
    commaBtn.addEventListener('click', () => appendToChatInput(','));
  }

  if (returnBtn) {
    returnBtn.addEventListener('click', () => {
      submitCurrentChatMessage();
    });
  }

  document.addEventListener('pointerdown', (e) => {
    const frame = document.getElementById('iosDeviceFrame');
    if (!frame || !frame.classList.contains('kb-open')) return;
    if (e.target.closest('#iosKeyboard') || e.target.closest('#chatComposerForm')) return;
    hideAppIosKeyboard();
    input.blur();
  });

  renderAppIosKeyboard();
}

function showAppIosKeyboard() {
  const frame = document.getElementById('iosDeviceFrame');
  const form = document.getElementById('chatComposerForm');
  if (!frame) return;
  if (!frame.classList.contains('kb-open')) {
    APP_KB_STATE.layout = APP_STATE.lang === 'en' ? 'en' : 'ru';
    renderAppIosKeyboard();
    frame.classList.add('kb-open');
  }
  if (form) {
    form.style.borderColor = 'var(--accent)';
    form.style.boxShadow = '0 0 0 3px var(--accent-soft)';
  }
  const area = document.getElementById('chatMessagesArea');
  if (area) {
    setTimeout(() => {
      area.scrollTop = area.scrollHeight;
    }, 120);
  }
}

function hideAppIosKeyboard() {
  const frame = document.getElementById('iosDeviceFrame');
  const form = document.getElementById('chatComposerForm');
  if (frame) frame.classList.remove('kb-open');
  if (form) {
    form.style.borderColor = '';
    form.style.boxShadow = '';
  }
}

function appendToChatInput(str) {
  const input = document.getElementById('chatMessageInput');
  if (!input) return;
  input.value += str;
  if (document.activeElement !== input) {
    input.focus({ preventScroll: true });
  }
  if (APP_KB_STATE.shift) {
    APP_KB_STATE.shift = false;
    renderAppIosKeyboard();
  }
}

function renderAppIosKeyboard() {
  const r1 = document.getElementById('iosKbRow1');
  const r2 = document.getElementById('iosKbRow2');
  const r3 = document.getElementById('iosKbRow3');
  const suggBox = document.getElementById('iosKbSuggestions');
  const modeBtn = document.getElementById('iosKbModeSwitch');
  const spaceBtn = document.getElementById('iosKbSpaceBtn');
  const doneBtn = document.getElementById('iosKbDoneBtn');
  const returnBtn = document.getElementById('iosKbReturnBtn');

  if (!r1 || !r2 || !r3) return;

  const isRu = APP_KB_STATE.layout === 'ru';
  const rows = APP_KB_STATE.numeric ? APP_KB_ROWS.num : APP_KB_ROWS[APP_KB_STATE.layout];

  if (modeBtn) modeBtn.textContent = APP_KB_STATE.numeric ? (isRu ? 'АБВ' : 'ABC') : '123';
  if (spaceBtn) spaceBtn.textContent = isRu ? 'пробел' : 'space';
  if (doneBtn) doneBtn.textContent = APP_STATE.lang === 'en' ? 'Done' : 'Готово';
  if (returnBtn) returnBtn.textContent = APP_STATE.lang === 'en' ? 'Send' : 'Отправить';

  if (suggBox) {
    const list = APP_KB_SUGGESTIONS[APP_STATE.lang === 'en' ? 'en' : 'ru'];
    suggBox.innerHTML = list
      .map((phrase) => `<button type="button" class="ios-kb-chip">${phrase}</button>`)
      .join('');
    suggBox.querySelectorAll('.ios-kb-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const input = document.getElementById('chatMessageInput');
        if (!input) return;
        input.value = (input.value ? input.value + ' ' : '') + chip.textContent;
        input.focus({ preventScroll: true });
      });
    });
  }

  const makeKey = (ch) => {
    const label = !APP_KB_STATE.numeric && APP_KB_STATE.shift ? ch.toUpperCase() : ch;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ios-key';
    btn.textContent = label;
    btn.addEventListener('click', () => appendToChatInput(label));
    return btn;
  };

  r1.innerHTML = '';
  rows[0].forEach((ch) => r1.appendChild(makeKey(ch)));

  r2.innerHTML = '';
  rows[1].forEach((ch) => r2.appendChild(makeKey(ch)));

  r3.innerHTML = '';
  if (!APP_KB_STATE.numeric) {
    const shiftBtn = document.createElement('button');
    shiftBtn.type = 'button';
    shiftBtn.className = 'ios-key ios-key-fn' + (APP_KB_STATE.shift ? ' active' : '');
    shiftBtn.textContent = '⇧';
    shiftBtn.addEventListener('click', () => {
      APP_KB_STATE.shift = !APP_KB_STATE.shift;
      renderAppIosKeyboard();
    });
    r3.appendChild(shiftBtn);
  }

  rows[2].forEach((ch) => r3.appendChild(makeKey(ch)));

  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.className = 'ios-key ios-key-fn';
  backBtn.textContent = '⌫';
  backBtn.addEventListener('click', () => {
    const input = document.getElementById('chatMessageInput');
    if (!input) return;
    input.value = input.value.slice(0, -1);
    input.focus({ preventScroll: true });
  });
  r3.appendChild(backBtn);
}
