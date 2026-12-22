(() => {
  const player = document.querySelector('[data-provider-game]');
  if (!player) return;
  const frame = player.querySelector('iframe');
  const launch = player.querySelector('[data-provider-launch]');
  const button = player.querySelector('[data-load-provider-game]');
  const status = document.querySelector('[data-provider-status]');
  if (!frame || !button) return;
  button.addEventListener('click', () => {
    const touch = window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(max-width: 760px)').matches;
    const url = touch && frame.dataset.mobileSrc ? frame.dataset.mobileSrc : frame.dataset.desktopSrc;
    if (!url) return;
    if (touch && frame.dataset.mobileSrc) frame.setAttribute('data-touch-player', '');
    button.disabled = true;
    if (status) status.textContent = 'Loading game…';
    frame.addEventListener('load', () => {
      if (status) status.textContent = touch ? 'Use the game’s on-screen touch buttons. Landscape orientation gives you more room.' : 'Click inside the game to use the keyboard. Press P if the game is paused.';
    }, { once: true });
    frame.src = url;
    frame.hidden = false;
    if (launch) launch.hidden = true;
    frame.focus();
  }, { once: true });
})();
