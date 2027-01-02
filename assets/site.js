const siteCursor = document.querySelector('.site-cursor');
const hideSiteCursor = () => document.body.classList.remove('site-cursor-active');

const resizeNotice = document.querySelector('.resize-notice');
resizeNotice?.querySelector('.resize-notice-close')?.addEventListener('click', () => {
  resizeNotice.hidden = true;
});

document.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse' || event.target.closest('iframe')) {
    hideSiteCursor();
    return;
  }
  siteCursor.style.transform = `translate(${event.clientX - 8}px, ${event.clientY - 8}px)`;
  siteCursor.classList.toggle('is-on-light',
    Boolean(event.target.closest('#project-03 .page-arrow, #project-04 .page-arrow, #project-05 .page-arrow, #project-06 .page-arrow')) ||
    (Boolean(event.target.closest('.header, .panel, .project-tile:not(.cover-tile)')) &&
      !event.target.closest('.page-arrow, #project-02 .panel, #project-04 .panel, #project-06 .panel')));
  document.body.classList.add('site-cursor-active');
}, { passive: true });

document.documentElement.addEventListener('pointerleave', hideSiteCursor);
for (const caseFrame of document.querySelectorAll('.case-frame')) {
  caseFrame.addEventListener('pointerenter', hideSiteCursor);
}
const moexMedia = document.querySelector('.moex-media');
const moexFrame = moexMedia.querySelector('.case-frame');
const moexViewport = new ResizeObserver(([entry]) => {
  const { width, height } = entry.contentRect;
  if (!width || !height) return;
  const scale = Math.min(1, width / 1024);
  moexFrame.style.width = `${width / scale}px`;
  moexFrame.style.height = `${height / scale}px`;
  moexFrame.style.transform = `scale(${scale})`;
});
moexViewport.observe(moexMedia);
window.addEventListener('blur', hideSiteCursor);

const ciprFrame = document.querySelector('#project-05 .case-frame');
const portfolioOrigin = location.protocol === 'file:' ? 'null' : location.origin;
const portfolioTargetOrigin = location.protocol === 'file:' ? '*' : location.origin;
const hexColor = /^#[0-9a-f]{6}$/i;

function connectCipr() {
  ciprFrame.contentWindow.postMessage({
    type: 'cipr-portfolio-connect',
    stageHeight: initialContentHeight
  }, portfolioTargetOrigin);
}

window.addEventListener('message', event => {
  if (event.source !== ciprFrame.contentWindow || event.origin !== portfolioOrigin) return;
  if (event.data?.type === 'cipr-portfolio-ready') {
    connectCipr();
    return;
  }
  if (event.data?.type !== 'cipr-portfolio-palette') return;

  const { accent, accentInk, stage } = event.data;
  if (![accent, accentInk, stage].every(color => hexColor.test(color))) return;
  const palette = document.documentElement.style;
  palette.setProperty('--cipr-accent', accent);
  palette.setProperty('--cipr-accent-ink', accentInk);
  palette.setProperty('--cipr-light-stage', stage);
});
ciprFrame.addEventListener('load', connectCipr);

const desktopGrid = document.querySelector('.desktop-grid');
const squareSize = 32;
const cellPitch = squareSize + 1;

function fillDesktopGrid() {
  const columns = Math.ceil(desktopGrid.clientWidth / cellPitch);
  const rows = Math.ceil(desktopGrid.clientHeight / cellPitch);
  desktopGrid.style.gridTemplateColumns = `repeat(${columns}, 32px)`;
  desktopGrid.replaceChildren(
    ...Array.from({ length: columns * rows }, () => document.createElement('span'))
  );
}

fillDesktopGrid();
window.addEventListener('resize', fillDesktopGrid);

const coverTiles = [...document.querySelectorAll('.cover-tile')];
const coverHover = matchMedia('(hover: hover)');
const coverReducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function coverShouldReveal(tile) {
  return tile.matches(':focus-visible') || (coverHover.matches && tile.matches(':hover'));
}

function playCover(tile, reveal, synchronize = false) {
  const active = tile.classList.contains('is-cover-revealed');
  if ((!active && !reveal) || coverReducedMotion.matches) {
    tile.classList.toggle('is-cover-revealed', reveal);
    return;
  }

  if (reveal) tile.classList.add('is-cover-revealed');
  const animations = tile.getAnimations({ subtree: true });
  const copy = animations.find(animation => animation.animationName === 'cover-copy-in');
  if (!copy) return;

  const direction = reveal ? 1 : -1;
  if (active && !synchronize && copy.playbackRate === direction) return;
  const duration = copy.effect.getComputedTiming().endTime;
  const elapsed = Math.min(duration, Math.max(0, copy.currentTime ?? 0));
  if (!reveal && elapsed === 0) {
    tile.classList.remove('is-cover-revealed');
    return;
  }

  for (const animation of animations) {
    if (animation.animationName === 'cover-piece-in') {
      const timing = animation.effect.getTiming();
      // Hold settled squares until the reverse wave reaches them.
      animation.effect.updateTiming({ endDelay: duration - timing.delay - timing.duration });
    } else if (animation !== copy) continue;

    animation.playbackRate = direction;
    animation.currentTime = elapsed;
    if (!reveal || elapsed < duration) animation.play();
  }
  if (!reveal) copy.finished.then(() => {
    if (copy.playbackRate === -1) tile.classList.remove('is-cover-revealed');
  }, () => {});
}

const coverPieceObserver = new ResizeObserver(entries => {
  for (const { target, contentRect: { width, height } } of entries) {
    if (!width || !height) continue;
    const columns = Math.ceil(width / squareSize);
    const rows = Math.ceil(height / squareSize);
    const count = columns * rows;
    if (columns === Number(target.style.getPropertyValue('--columns')) &&
        count === target.childElementCount) continue;
    target.style.setProperty('--columns', columns);
    const pieces = Array.from({ length: count }, (_, index) => {
      const column = index % columns;
      const row = Math.floor(index / columns);
      const diagonal = (column + row) / Math.max(1, columns + rows - 2);
      const offset = (column * 3 + row * 5) % 4;
      const piece = document.createElement('span');
      piece.style.setProperty('--piece-delay', `${Math.round(diagonal * 315 + offset * 15)}ms`);
      return piece;
    });
    target.replaceChildren(...pieces);
    const tile = target.closest('.cover-tile');
    if (tile.classList.contains('is-cover-revealed')) {
      playCover(tile, coverShouldReveal(tile), true);
    }
  }
});
for (const tile of coverTiles) {
  const pieces = tile.querySelector('.cover-tile-pieces');
  pieces.style.setProperty('--square-size', `${squareSize}px`);
  coverPieceObserver.observe(pieces);
  tile.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch' && coverHover.matches) playCover(tile, true);
  });
  tile.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'touch') playCover(tile, tile.matches(':focus-visible'));
  });
  tile.addEventListener('focus', () => playCover(tile, coverShouldReveal(tile)));
  tile.addEventListener('blur', () => playCover(tile, coverHover.matches && tile.matches(':hover')));
}
for (const media of [coverHover, coverReducedMotion]) {
  media.addEventListener('change', () => {
    for (const tile of coverTiles) playCover(tile, coverShouldReveal(tile), true);
  });
}

const frame = document.querySelector('.frame');
const projectPages = [...document.querySelectorAll('[data-project]')];
const caseScrollFrames = [...frame.querySelectorAll('.case-frame')];

function sendCaseScrollState(caseFrame) {
  const layout = caseFrame.closest('.layout');
  const stacked = !layout.hidden && getComputedStyle(layout).getPropertyValue('--portfolio-stacked').trim() === '1';
  const up = stacked ? Math.max(0, layout.scrollTop) : 0;
  const down = stacked ? Math.max(0, layout.scrollHeight - layout.clientHeight - up) : 0;
  caseFrame.contentWindow?.postMessage({ type: 'portfolio-scroll-state', up, down }, portfolioTargetOrigin);
}

function syncCaseScrollStates() {
  for (const caseFrame of caseScrollFrames) sendCaseScrollState(caseFrame);
}

const caseScrollObserver = new ResizeObserver(syncCaseScrollStates);
caseScrollObserver.observe(frame);
for (const caseFrame of caseScrollFrames) {
  caseFrame.addEventListener('load', () => sendCaseScrollState(caseFrame));
  const layout = caseFrame.closest('.layout');
  layout.addEventListener('scroll', () => sendCaseScrollState(caseFrame), { passive: true });
  caseScrollObserver.observe(layout.querySelector('.project'));
  caseScrollObserver.observe(caseFrame.closest('.media'));
}

window.addEventListener('message', event => {
  if (event.origin !== portfolioOrigin) return;
  const type = event.data?.type;
  if (type !== 'portfolio-scroll-ready' && type !== 'portfolio-scroll') return;
  const caseFrame = caseScrollFrames.find(item => event.source === item.contentWindow);
  if (!caseFrame) return;
  const layout = caseFrame.closest('.layout');
  const delta = event.data.delta;
  if (type === 'portfolio-scroll' && Number.isFinite(delta) && !layout.hidden &&
      getComputedStyle(layout).getPropertyValue('--portfolio-stacked').trim() === '1') {
    layout.scrollTop += delta;
  }
  sendCaseScrollState(caseFrame);
});

const projectGrid = document.querySelector('#projects');
const aboutPage = document.querySelector('#about-me');
const navLinks = [...document.querySelectorAll('.nav a')];
const aboutTitle = aboutPage.querySelector('.title');
const aboutAvatar = aboutPage.querySelector('.about-avatar');
const aboutCopy = aboutPage.querySelector('.project-copy');
const aboutMedia = aboutPage.querySelector('.about-media');
const aboutMain = aboutMedia.querySelector('.about-main');
const aboutProfile = aboutMain.querySelector('#about-profile');
const aboutTabs = [...aboutPage.querySelectorAll('.about-view-tabs [role="tab"]')];
const aboutTools = aboutPage.querySelector('.about-tools');
const aboutToolsTrack = aboutTools.querySelector('.about-tools-track');
const aboutToolLogos = aboutToolsTrack.querySelector('.about-tool-logos');
const aboutIcons = [...aboutPage.querySelectorAll('.about-activity-icon')];
const aboutHover = matchMedia('(hover: hover) and (pointer: fine)');
const root = document.documentElement;
const frameStyle = getComputedStyle(frame);
const initialContentHeight = frame.clientHeight
  - parseFloat(frameStyle.paddingTop) - parseFloat(frameStyle.paddingBottom)
  - frame.querySelector('.header').offsetHeight - parseFloat(frameStyle.getPropertyValue('--gap'));
root.style.setProperty('--cipr-stage-height', `${initialContentHeight}px`);
let activeTransition = null;
let revealFrame;
let toolsAnimationFrame = 0;
let toolsPosition = 0;
let toolsScrollProperty = 'scrollTop';
let toolsLastScrollPosition = 0;
let toolsLastTime = 0;
let toolsPauseUntil = 0;
let toolsLoopLength = 0;

for (let index = 0; index < 3; index++) {
  const copy = aboutToolLogos.cloneNode(true);
  copy.classList.add('about-tool-logos-copy');
  copy.setAttribute('aria-hidden', 'true');
  aboutToolsTrack.append(copy);
}

function syncAboutToolsViewport() {
  if (aboutPage.hidden) return;
  const trackStyle = getComputedStyle(aboutToolsTrack);
  const horizontal = trackStyle.flexDirection === 'row';
  const nextScrollProperty = horizontal ? 'scrollLeft' : 'scrollTop';
  const previousPhase = toolsLoopLength ? toolsPosition % toolsLoopLength : 0;
  const mediaStyle = getComputedStyle(aboutMedia);
  const availableHeight = aboutPage.clientHeight - parseFloat(mediaStyle.paddingTop) - parseFloat(mediaStyle.paddingBottom);
  const listHeight = aboutToolLogos.offsetHeight;
  aboutTools.style.height = horizontal ? '40px' : `${Math.max(40, Math.min(availableHeight, listHeight))}px`;
  toolsLoopLength = horizontal
    ? aboutToolLogos.offsetWidth + parseFloat(trackStyle.columnGap)
    : listHeight + parseFloat(trackStyle.rowGap);

  if (nextScrollProperty !== toolsScrollProperty) {
    toolsScrollProperty = nextScrollProperty;
    aboutToolsTrack.style.removeProperty('transform');
    aboutTools.scrollTop = 0;
    aboutTools.scrollLeft = 0;
    toolsPosition = toolsAnimationFrame ? toolsLoopLength + previousPhase % toolsLoopLength : 0;
    aboutTools[toolsScrollProperty] = Math.floor(toolsPosition);
    toolsLastScrollPosition = aboutTools[toolsScrollProperty];
    toolsLastTime = 0;
  }
}
const aboutToolsObserver = new ResizeObserver(syncAboutToolsViewport);
aboutToolsObserver.observe(aboutPage);

function stopAboutToolsMarquee() {
  cancelAnimationFrame(toolsAnimationFrame);
  toolsAnimationFrame = 0;
  aboutToolsTrack.style.removeProperty('transform');
}

function animateAboutTools(now) {
  if (aboutPage.hidden || activeTransition || coverReducedMotion.matches) {
    stopAboutToolsMarquee();
    return;
  }
  const elapsed = toolsLastTime ? Math.min(now - toolsLastTime, 50) : 0;
  toolsLastTime = now;
  const scrollPosition = aboutTools[toolsScrollProperty];
  if (Math.abs(scrollPosition - toolsLastScrollPosition) > 1) toolsPauseUntil = now + 1200;

  const paused = now < toolsPauseUntil || aboutTools.matches(':focus-within') ||
    (aboutHover.matches && aboutTools.matches(':hover'));
  if (paused) {
    toolsPosition = scrollPosition;
    aboutToolsTrack.style.removeProperty('transform');
  } else {
    // Keep the visible sequence in the middle copy for a seamless loop.
    toolsPosition = toolsLoopLength + toolsPosition % toolsLoopLength + elapsed * .018;
    aboutTools[toolsScrollProperty] = Math.floor(toolsPosition);
    const axis = toolsScrollProperty === 'scrollLeft' ? 'X' : 'Y';
    aboutToolsTrack.style.transform = `translate${axis}(${aboutTools[toolsScrollProperty] - toolsPosition}px)`;
  }
  toolsLastScrollPosition = aboutTools[toolsScrollProperty];
  toolsAnimationFrame = requestAnimationFrame(animateAboutTools);
}

function startAboutToolsMarquee() {
  if (toolsAnimationFrame || aboutPage.hidden || activeTransition || coverReducedMotion.matches) return;
  syncAboutToolsViewport();
  if (!toolsLoopLength) return;
  toolsPosition = toolsLoopLength + aboutTools[toolsScrollProperty] % toolsLoopLength;
  aboutTools[toolsScrollProperty] = toolsPosition;
  toolsLastScrollPosition = aboutTools[toolsScrollProperty];
  toolsLastTime = 0;
  toolsAnimationFrame = requestAnimationFrame(animateAboutTools);
}

for (const eventName of ['wheel', 'pointerdown', 'keydown']) {
  aboutTools.addEventListener(eventName, () => { toolsPauseUntil = performance.now() + 1200; }, { passive: true });
}

function syncAboutTagGap() {
  if (aboutPage.hidden) return;
  const copy = aboutCopy.getBoundingClientRect();
  const avatar = aboutAvatar.getBoundingClientRect();
  const gap = copy.left >= avatar.right ? copy.left - avatar.right : copy.top - avatar.bottom;
  aboutPage.style.setProperty('--about-avatar-gap', `${gap}px`);
}
const aboutTitleObserver = new ResizeObserver(syncAboutTagGap);
aboutTitleObserver.observe(aboutTitle);
aboutTitleObserver.observe(aboutPage.querySelector('.panel'));

function clearAboutIcon(icon) {
  icon.classList.remove('is-icon-animating');
  icon.style.removeProperty('--icon-delay');
}

function playAboutIcon(icon, delay = 0) {
  if (aboutPage.hidden || activeTransition || coverReducedMotion.matches ||
      icon.classList.contains('is-icon-animating')) return;
  icon.style.setProperty('--icon-delay', `${delay}ms`);
  icon.classList.add('is-icon-animating');
}

const aboutIconObserver = new IntersectionObserver(entries => {
  let delay = 0;
  for (const entry of entries) {
    if (entry.intersectionRatio < 0.6) continue;
    aboutIconObserver.unobserve(entry.target);
    playAboutIcon(entry.target, delay);
    delay += 100;
  }
}, { threshold: 0.6 });

function playAboutIntro() {
  if (aboutPage.hidden || activeTransition || coverReducedMotion.matches) return;
  startAboutToolsMarquee();
  if (!aboutProfile.hidden && !aboutMain.classList.contains('about-puzzle')) {
    for (const icon of aboutIcons) aboutIconObserver.observe(icon);
  }
}

for (const icon of aboutIcons) {
  icon.addEventListener('animationend', () => clearAboutIcon(icon));
  icon.closest('li').addEventListener('pointerenter', event => {
    if (event.pointerType !== 'touch' && aboutHover.matches) playAboutIcon(icon);
  });
}
coverReducedMotion.addEventListener('change', () => {
  aboutIconObserver.disconnect();
  for (const icon of aboutIcons) clearAboutIcon(icon);
  stopAboutToolsMarquee();
  if (coverReducedMotion.matches) {
    aboutTools.scrollTop = 0;
    aboutTools.scrollLeft = 0;
    if (aboutMain.classList.contains('about-puzzle')) clearReveal();
  } else {
    startAboutToolsMarquee();
  }
});

function selectAboutTab(selected) {
  if (activeTransition || selected.getAttribute('aria-selected') === 'true') return;
  clearReveal();
  aboutIconObserver.disconnect();
  for (const icon of aboutIcons) clearAboutIcon(icon);

  for (const tab of aboutTabs) {
    const active = tab === selected;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
  }
  aboutMedia.scrollTop = 0;
  if (coverReducedMotion.matches || aboutPage.hidden) return;

  aboutMain.classList.add('about-puzzle');
  revealPuzzle(aboutMain, aboutMain, () => {
    clearReveal();
    playAboutIntro();
  }, true);
}

for (const tab of aboutTabs) {
  tab.addEventListener('click', () => selectAboutTab(tab));
  tab.addEventListener('keydown', event => {
    if (activeTransition) return;
    let next;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') next = aboutTabs.find(item => item !== tab);
    else if (event.key === 'Home') next = aboutTabs[0];
    else if (event.key === 'End') next = aboutTabs.at(-1);
    if (!next) return;
    event.preventDefault();
    next.focus();
    selectAboutTab(next);
  });
}

function showPage() {
  const active = projectPages.find(page => '#' + page.id === location.hash);
  const activeSection = active === aboutPage ? '#about-me' : '#projects';
  for (const link of navLinks) {
    link.setAttribute('aria-current', link.hash === activeSection ? 'location' : 'false');
  }
  stopAboutToolsMarquee();
  aboutIconObserver.disconnect();
  for (const icon of aboutIcons) clearAboutIcon(icon);
  for (const page of projectPages) page.hidden = page !== active;
  projectGrid.hidden = Boolean(active);
  if (active) {
    for (const tile of coverTiles) tile.classList.remove('is-cover-revealed');
    active.scrollTop = 0;
    active.querySelector('.media').scrollTop = 0;
  }
  syncCaseScrollStates();
  if (active === aboutPage) {
    for (const image of aboutPage.querySelectorAll('img[data-src]')) {
      image.src = image.dataset.src;
      delete image.dataset.src;
    }
    syncAboutTagGap();
    syncAboutToolsViewport();
    aboutTools.scrollTop = 0;
    aboutTools.scrollLeft = 0;
    toolsPauseUntil = 0;
  }
  if (active === aboutPage && !activeTransition) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', playAboutIntro, { once: true });
    } else {
      playAboutIntro();
    }
  }
}

showPage();
if (!projectGrid.hidden) revealGrid();

function revealGrid() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  projectGrid.classList.add('initial-puzzle');
  revealPuzzle(projectGrid, projectGrid, clearReveal);
}

function clearReveal() {
  cancelAnimationFrame(revealFrame);
  projectGrid.classList.remove('initial-puzzle');
  projectGrid.style.removeProperty('--puzzle-clip');
  aboutMain.classList.remove('about-puzzle');
  aboutMain.style.removeProperty('--puzzle-clip');
  root.style.removeProperty('--puzzle-clip');
}

function finishTransition() {
  activeTransition = null;
  frame.classList.remove('project-transition');
  clearReveal();
}

function cancelTransition() {
  activeTransition?.skipTransition();
  finishTransition();
}

function showHistoryPage() {
  const target = projectPages.find(page => '#' + page.id === location.hash) || projectGrid;
  if (!target.hidden && !activeTransition) return;
  cancelTransition();
  showPage();
  if (target === projectGrid) revealGrid();
}

window.addEventListener('hashchange', showHistoryPage);
window.addEventListener('popstate', showHistoryPage);
window.addEventListener('resize', () => {
  activeTransition?.skipTransition();
  clearReveal();
});

function revealPuzzle(view = frame.querySelector('main:not([hidden])'), clipTarget = root, onComplete, fromLeft = false) {
  const { width, height } = view.getBoundingClientRect();
  if (!width || !height) {
    onComplete?.();
    return;
  }
  const tiles = [];
  for (let y = 0; y < height; y += squareSize) {
    for (let x = 0; x < width; x += squareSize) {
      const right = Math.min(x + squareSize, width);
      const bottom = Math.min(y + squareSize, height);
      tiles.push({
        order: 0.65 * (fromLeft ? x / width : 1 - x / width) + 0.35 * Math.random(),
        path: `M${x} ${y}H${right}V${bottom}H${x}Z`
      });
    }
  }
  tiles.sort((a, b) => a.order - b.order);

  const start = performance.now() + 140;
  let shown = 0;
  let path = '';
  function reveal(now) {
    const progress = Math.min(Math.max(0, now - start) / 1000, 1);
    const targetCount = Math.floor(tiles.length * progress ** 1.8);
    while (shown < targetCount) path += tiles[shown++].path;
    if (path) clipTarget.style.setProperty('--puzzle-clip', `path("${path}")`);
    if (progress < 1) revealFrame = requestAnimationFrame(reveal);
    else onComplete?.();
  }
  revealFrame = requestAnimationFrame(reveal);
}

frame.addEventListener('click', event => {
  const link = event.target.closest('.page-arrow, .project-tile[href], .nav a, .brand[href]');
  if (!link || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey) return;

  const hash = link.hash;
  if (link.matches('.brand')) {
    if (activeTransition) cancelTransition();
    selectAboutTab(aboutTabs[0]);
    if (hash === location.hash) {
      event.preventDefault();
      playAboutIntro();
      return;
    }
  }
  if (activeTransition) {
    event.preventDefault();
    cancelTransition();
    if (location.hash !== hash) {
      history.pushState(null, '', hash);
      showPage();
      if (!projectGrid.hidden) revealGrid();
    } else if (!aboutPage.hidden) {
      playAboutIntro();
    }
    return;
  }

  if (hash === '#projects' && projectGrid.hidden) {
    event.preventDefault();
    clearReveal();
    history.pushState(null, '', hash);
    showPage();
    revealGrid();
    return;
  }

  if (hash === location.hash ||
      (hash === '#projects' && !projectGrid.hidden) ||
      !document.startViewTransition ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  event.preventDefault();
  clearReveal();
  frame.classList.add('project-transition');
  const transition = document.startViewTransition(() => {
    if (activeTransition !== transition) return;
    history.pushState(null, '', hash);
    showPage();
  });
  activeTransition = transition;
  transition.ready.then(() => {
    if (activeTransition === transition) revealPuzzle();
  }, () => {});
  const cleanup = () => {
    if (activeTransition !== transition) return;
    finishTransition();
    if (!aboutPage.hidden) playAboutIntro();
  };
  transition.finished.then(cleanup, cleanup);
});
