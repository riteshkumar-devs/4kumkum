/* Original birthday opening, isolated from the rose page styles. */
(() => {
  const dialog = document.getElementById('welcome');
  if (dialog?.open && new URLSearchParams(location.search).has('flower')) {
    window.birthdayIntro = {};
    dialog.close();
    return;
  }
  if (!dialog?.open) return;
  const frame = document.createElement('iframe');
  const soundToken = Date.now().toString(36) + Math.random().toString(36).slice(2);
  frame.title = 'Original birthday introduction for Kumkum';
  frame.src = 'opening/index.html?sound=' + soundToken;
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.id = 'opening-skip';
  skip.textContent = 'Skip to flower →';
  dialog.replaceChildren(frame, skip);
  dialog.setAttribute('aria-label', 'Birthday introduction');
  dialog.removeAttribute('aria-labelledby');
  skip.focus({ preventScroll: true });
  window.birthdayIntro = { frame };
  const finish = () => {
    if (dialog.open) dialog.close();
  };
  skip.onclick = finish;
  const receive = (event) => {
    if (
      event.data?.type === 'birthday-sound' &&
      (event.source === frame.contentWindow ||
        (event.origin === 'null' && event.data.token === soundToken))
    ) {
      const sound = window.BirthdaySound;
      if (event.data.kind === 'birthday') sound?.birthday();
      if (event.data.kind === 'fireworks') sound?.fireworks();
      if (event.data.kind === 'stop-fireworks') sound?.stopFireworks();
      return;
    }
    if (event.source !== frame.contentWindow) return;
    if (event.data?.type === 'birthday-opening-complete') finish();
    if (event.data?.type === 'birthday-opening-unavailable') skip.textContent = 'See your rose →';
  };
  window.addEventListener('message', receive);
  dialog.addEventListener(
    'close',
    () => {
      window.removeEventListener('message', receive);
      frame.remove();
    },
    { once: true },
  );
})();
