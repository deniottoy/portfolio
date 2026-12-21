(() => {
  const stylesheet = new URL('../css/neuron-cursor.css', document.currentScript.src).href;
  function createCursor(doc) {
    const cursor = doc.createElement('span');
    cursor.className = 'neuron-cursor';
    cursor.setAttribute('aria-hidden', 'true');
    return cursor;
  }

  function installEmbeddedCursor(doc) {
    if (!doc?.body || doc.querySelector('.neuron-cursor-host')) return;
    const view = doc.defaultView;
    const mouse = view.matchMedia('(hover: hover) and (pointer: fine)');
    const host = doc.createElement('div');
    host.className = 'neuron-cursor-host';
    host.setAttribute('aria-hidden', 'true');
    host.append(createCursor(doc));
    doc.body.append(host);

    const hide = () => doc.body.classList.remove('neuron-cursor-active');
    doc.addEventListener('pointermove', event => {
      if (!mouse.matches || event.pointerType !== 'mouse' || event.target.closest('iframe')) {
        hide();
        return;
      }
      host.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
      doc.body.classList.add('neuron-cursor-active');
    }, { passive: true });

    doc.documentElement.addEventListener('pointerleave', hide);
    doc.addEventListener('pointercancel', hide);
    view.addEventListener('blur', hide);
    mouse.addEventListener('change', hide);
    for (const frame of doc.querySelectorAll('iframe')) {
      frame.addEventListener('pointerenter', hide);
    }
  }

  const portfolioCursor = document.querySelector('.site-cursor');
  if (portfolioCursor) {
    portfolioCursor.append(createCursor(document));
    return;
  }

  if (!document.documentElement.hasAttribute('data-portfolio-embedded')) return;
  installEmbeddedCursor(document);

  const site = document.querySelector('.ios-site');
  if (site) {
    const installSiteCursor = () => {
      const doc = site.contentDocument;
      if (!doc?.body || doc.querySelector('.neuron-cursor-host')) return;
      const link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = stylesheet;
      doc.head.append(link);
      installEmbeddedCursor(doc);
    };
    site.addEventListener('load', installSiteCursor);
    installSiteCursor();
  }
})();
