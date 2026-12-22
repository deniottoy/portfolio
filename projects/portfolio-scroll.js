(() => {
  if (window.parent === window) return;

  const documentUrl = new URL(document.baseURI);
  const fileProtocol = documentUrl.protocol === 'file:';
  const parentOrigin = fileProtocol ? 'null' : documentUrl.origin;
  const targetOrigin = fileProtocol ? '*' : documentUrl.origin;
  const nestedFrame = document.querySelector('iframe.ios-site');
  let up = 0;
  let down = 0;
  let touchPoint = null;
  let forwardedTouch = false;

  function sendNestedState() {
    nestedFrame?.contentWindow?.postMessage({ type: 'portfolio-scroll-state', up, down }, targetOrigin);
  }

  window.addEventListener('message', event => {
    if (event.origin !== parentOrigin) return;
    if (event.source === window.parent && event.data?.type === 'portfolio-scroll-state') {
      up = event.data.up;
      down = event.data.down;
      sendNestedState();
    } else if (nestedFrame && event.source === nestedFrame.contentWindow) {
      if (event.data?.type === 'portfolio-scroll' && Number.isFinite(event.data.delta)) claimScroll(event.data.delta);
      if (['portfolio-scroll-ready', 'portfolio-scroll'].includes(event.data?.type)) sendNestedState();
    }
  });

  function scrollableElement(target, delta) {
    const root = document.scrollingElement;
    const canScroll = element => delta < 0
      ? element.scrollTop > 1
      : element.scrollTop + element.clientHeight < element.scrollHeight - 1;

    for (let element = target; element instanceof Element && element !== root; element = element.parentElement) {
      if (['auto', 'scroll'].includes(getComputedStyle(element).overflowY) && canScroll(element)) return element;
    }
    if (root && canScroll(root)) return root;
    return null;
  }

  function claimScroll(delta) {
    const amount = Math.max(-up, Math.min(down, delta));
    if (Math.abs(amount) < 1) return 0;
    up += amount;
    down -= amount;
    window.parent.postMessage({ type: 'portfolio-scroll', delta: amount }, targetOrigin);
    return amount;
  }

  function forwardScroll(target, delta) {
    if (delta < 0 && scrollableElement(target, delta)) return 0;
    return claimScroll(delta);
  }

  function scrollRemainder(target, delta) {
    if (Math.abs(delta) < 1) return;
    scrollableElement(target, delta)?.scrollBy({ top: delta, behavior: 'instant' });
  }

  window.addEventListener('wheel', event => {
    if (!event.cancelable || event.ctrlKey || event.shiftKey ||
        Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    const delta = event.deltaY * unit;
    const amount = forwardScroll(event.target, delta);
    if (!amount) return;
    event.preventDefault();
    scrollRemainder(event.target, delta - amount);
  }, { capture: true, passive: false });

  window.addEventListener('touchstart', event => {
    touchPoint = event.touches.length === 1 ? event.touches[0] : null;
    forwardedTouch = false;
  }, { passive: true });

  window.addEventListener('touchmove', event => {
    if (!touchPoint || event.touches.length !== 1 || !event.cancelable) return;
    const point = event.touches[0];
    const delta = touchPoint.screenY - point.screenY;
    const horizontal = touchPoint.screenX - point.screenX;
    touchPoint = point;
    if (!forwardedTouch && Math.abs(delta) <= Math.abs(horizontal)) return;
    const amount = forwardScroll(event.target, delta);
    if (!amount && !forwardedTouch) return;
    forwardedTouch = true;
    event.preventDefault();
    scrollRemainder(event.target, delta - amount);
  }, { capture: true, passive: false });

  window.parent.postMessage({ type: 'portfolio-scroll-ready' }, targetOrigin);
})();
