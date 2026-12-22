(() => {
  const frame = document.querySelector('[data-local-player]');
  if (!frame) return;
  const focusButton = document.querySelector('[data-focus-local-game]');
  focusButton?.addEventListener('click', () => {
    frame.focus();
    frame.contentWindow?.focus();
  });
  let observer;
  const fitHeight = () => {
    if (document.fullscreenElement) return;
    const main = frame.contentDocument?.querySelector('main');
    if (!main) return;
    const height = Math.max(520, Math.ceil(main.getBoundingClientRect().height + 24));
    if (Math.abs(frame.getBoundingClientRect().height - height) > 2) frame.style.height = `${height}px`;
  };
  const observeGame = () => {
    observer?.disconnect();
    const main = frame.contentDocument?.querySelector('main');
    if (!main) return;
    observer = new ResizeObserver(fitHeight);
    observer.observe(main);
    frame.contentWindow.addEventListener('hashchange', fitHeight);
    frame.contentDocument.fonts.ready.then(fitHeight);
    fitHeight();
  };
  frame.addEventListener('load', observeGame);
  if (frame.contentDocument?.readyState === 'complete') observeGame();
  document.addEventListener('fullscreenchange', fitHeight);
})();
