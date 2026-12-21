(() => {
  if (window.parent === window) return;

  const documentRoot = document.documentElement;
  if (window.name === 'cipr-portfolio') {
    documentRoot.setAttribute('data-portfolio-embedded', '');
  }
  const fileProtocol = location.protocol === 'file:';
  const parentOrigin = fileProtocol ? 'null' : location.origin;
  const targetOrigin = fileProtocol ? '*' : location.origin;

  function publishPalette() {
    const palette = getComputedStyle(documentRoot);
    window.parent.postMessage({
      type: 'cipr-portfolio-palette',
      accent: palette.getPropertyValue('--accent').trim(),
      accentInk: palette.getPropertyValue('--accent-fg').trim(),
      stage: palette.getPropertyValue('--stage-bg').trim()
    }, targetOrigin);
  }

  const paletteObserver = new MutationObserver(publishPalette);
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== parentOrigin ||
        event.data?.type !== 'cipr-portfolio-connect') return;

    documentRoot.setAttribute('data-portfolio-embedded', '');
    const stageHeight = event.data.stageHeight;
    if (Number.isFinite(stageHeight) && stageHeight > 0) {
      documentRoot.style.setProperty('--portfolio-stage-height', `${stageHeight}px`);
    }
    paletteObserver.observe(documentRoot, {
      attributes: true,
      attributeFilter: ['data-accent', 'data-theme']
    });
    publishPalette();
  });
  window.parent.postMessage({ type: 'cipr-portfolio-ready' }, targetOrigin);
})();
