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
  frame.title = 'Original birthday introduction for Kumkum';
  frame.src = 'opening/index.html';
  const skip = document.createElement('button');
  skip.type = 'button';
  skip.id = 'opening-skip';
  skip.textContent = 'Skip to flower →';
  dialog.replaceChildren(frame, skip);
  dialog.setAttribute('aria-label', 'Birthday introduction');
  dialog.removeAttribute('aria-labelledby');
  window.birthdayIntro = {frame};
  const finish = () => { if (dialog.open) dialog.close(); };
  skip.onclick = finish;
  const receive = event => {
    if (event.source !== frame.contentWindow) return;
    if (event.data?.type === 'birthday-opening-complete') finish();
    if (event.data?.type === 'birthday-opening-unavailable') skip.textContent = 'See your rose →';
  };
  window.addEventListener('message', receive);
  dialog.addEventListener('close', () => {
    window.removeEventListener('message', receive);
    frame.remove();
  }, {once:true});
})();
