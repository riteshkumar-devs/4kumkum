/* No autoplay workaround. Playback starts only after the visitor enables sound. */
(() => {
  const base = new URL('../../audio/', document.currentScript.src);
  const embedded = window.parent !== window;
  if (embedded) {
    const token = new URLSearchParams(location.search).get('sound');
    const send = (kind) =>
      parent.postMessage(
        { type: 'birthday-sound', kind, token },
        location.protocol === 'file:' ? '*' : location.origin,
      );
    window.BirthdaySound = {
      birthday: () => send('birthday'),
      fireworks: () => send('fireworks'),
      stopFireworks: () => send('stop-fireworks'),
    };
    return;
  }
  const theme = new Audio(new URL('birthday-theme.wav', base).href);
  const crackers = new Audio(new URL('firecrackers.wav', base).href);
  theme.loop = true;
  // Fetch the theme while the opening animation is running so playback is
  // ready when the birthday event reaches its cue. Fireworks stay on-demand.
  theme.preload = 'auto';
  crackers.preload = 'none';
  theme.load();
  theme.volume = 0.3;
  crackers.volume = 0.25;
  let enabled = false,
    wantsTheme = false,
    fireworkStarted = null,
    needsTap = false;
  const welcome = document.getElementById('welcome');
  const freshOpening = welcome?.open && !new URLSearchParams(location.search).has('flower');
  try {
    enabled = sessionStorage.getItem('birthday-sound') === 'yes';
    if (freshOpening) sessionStorage.removeItem('birthday-theme-position');
    else {
      const position = sessionStorage.getItem('birthday-theme-position');
      if (position !== null) {
        wantsTheme = true;
        theme.currentTime = Number(position) || 0;
      }
    }
  } catch {}
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'birthday-sound-toggle';
  const update = () => {
    button.textContent = enabled ? '♫ Disable sound' : '♫ Enable sound';
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute(
      'aria-label',
      enabled ? 'Mute birthday music and fireworks' : 'Enable birthday music and fireworks',
    );
  };
  const play = async (audio) => {
    if (!enabled || document.hidden) return;
    try {
      await audio.play();
    } catch (error) {
      if (enabled && error.name === 'NotAllowedError') {
        needsTap = true;
        button.textContent = '♫ Tap for sound';
      }
    }
  };
  const startTheme = () => {
    if (fireworkStarted !== null && !wantsTheme) return;
    wantsTheme = true;
    if (theme.ended) theme.currentTime = 0;
    play(theme);
  };
  const startFireworks = () => {
    fireworkStarted = performance.now();
    crackers.currentTime = 0;
    theme.volume = 0.16;
    play(crackers);
  };
  const stopFireworks = () => {
    if (fireworkStarted === null) return;
    fireworkStarted = null;
    crackers.pause();
    crackers.currentTime = 0;
    theme.volume = 0.3;
    startTheme();
  };
  // Hand off cleanly from the firecracker cue to the looping birthday theme.
  crackers.addEventListener('ended', () => {
    if (enabled && fireworkStarted !== null) {
      fireworkStarted = null;
      theme.volume = 0.3;
      startTheme();
    }
  });
  button.addEventListener('click', () => {
    enabled = needsTap || !enabled;
    needsTap = false;
    update();
    try {
      sessionStorage.setItem('birthday-sound', enabled ? 'yes' : 'no');
    } catch {}
    if (!enabled) {
      theme.pause();
      crackers.pause();
      return;
    }
    // Prime each media element inside the tap for mobile playback at later cues.
    for (const audio of [theme, crackers]) {
      if ((audio === theme && wantsTheme) || (audio === crackers && fireworkStarted !== null))
        continue;
      audio.muted = true;
      audio
        .play()
        .then(() => {
          const wanted = audio === theme ? wantsTheme : fireworkStarted !== null;
          if (!wanted || !enabled) {
            audio.pause();
            audio.currentTime = 0;
          }
          audio.muted = false;
        })
        .catch(() => {
          audio.muted = false;
        });
    }
    if (wantsTheme) play(theme);
    if (fireworkStarted !== null && performance.now() - fireworkStarted < 10000) {
      crackers.currentTime = (performance.now() - fireworkStarted) / 1000;
      play(crackers);
    }
  });
  window.BirthdaySound = { birthday: startTheme, fireworks: startFireworks, stopFireworks };
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (event.target === button || !enabled) return;
      if (wantsTheme && !theme.ended) play(theme);
      if (fireworkStarted !== null && !crackers.ended) play(crackers);
    },
    { passive: true },
  );
  const attach = () => {
    (welcome?.open ? welcome : document.body).appendChild(button);
  };
  // intro.js replaces welcome contents. Attach after the deferred scripts finish.
  if (document.readyState !== 'complete')
    document.addEventListener('DOMContentLoaded', attach, { once: true });
  else attach();
  welcome?.addEventListener('close', () => {
    stopFireworks();
    document.body.appendChild(button);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      theme.pause();
      crackers.pause();
    } else if (enabled) {
      if (wantsTheme && !theme.ended) play(theme);
      // The visual rockets pause while hidden, so keep the same audio position.
      if (fireworkStarted !== null && !crackers.ended) play(crackers);
    }
  });
  window.addEventListener('pagehide', () => {
    if (wantsTheme || fireworkStarted !== null) {
      try {
        sessionStorage.setItem('birthday-theme-position', String(theme.currentTime));
      } catch {}
    }
    theme.pause();
    crackers.pause();
  });
  window.addEventListener('pageshow', () => {
    if (wantsTheme) play(theme);
  });
  update();
})();
