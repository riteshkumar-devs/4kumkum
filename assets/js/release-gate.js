(function () {
  if (!location.hostname.endsWith('.github.io')) return;

  var releaseAt = '2026-12-27T00:00:00+05:30';
  var targetMs = Date.parse(releaseAt);
  if (Date.now() >= targetMs) return;

  var style = document.createElement('style');
  style.id = 'gh-release-gate-style';
  style.textContent = [
    'html { color-scheme: dark; background: #190e16 !important; overflow: hidden !important; }',
    'body { margin: 0 !important; min-height: 100vh !important; min-height: 100svh !important; background: #190e16 !important; overflow: hidden !important; }',
    'body > :not(#gh-release-gate) { display: none !important; }',
    '#gh-release-gate { position: fixed; inset: 0; z-index: 2147483647; display: grid; place-items: center; padding: 24px; text-align: center;',
    '  color: #ffecdf; background: radial-gradient(ellipse at 50% 26%, #532438 0, transparent 64%), #190e16;',
    '  font: 16px/1.55 system-ui, -apple-system, sans-serif; }',
    '#gh-release-gate main { width: min(100%, 42rem); }',
    '#gh-release-gate .brand { color: #ecc196; letter-spacing: .18em; font-size: 14px; }',
    '#gh-release-gate h1 { font: italic 600 clamp(42px, 9vw, 86px)/1.04 Georgia, serif; margin: 18px 0; color: #ffecdf; }',
    '#gh-release-gate .date { color: #eac8cb; }',
    '#gh-release-gate .clock { display: grid; grid-template-columns: repeat(4, 1fr); gap: clamp(5px, 2vw, 16px); margin: 32px auto; max-width: 520px; }',
    '#gh-release-gate .clock span { display: grid; padding: 12px 2px; border-block: 1px solid #cc9b8b55; }',
    '#gh-release-gate b { font: 500 clamp(28px, 8vw, 60px)/1.15 Georgia, serif; font-variant-numeric: tabular-nums; color: #ffecdf; }',
    '#gh-release-gate small { font-size: 12px; color: #e9c1b2; }',
    '#gh-release-gate .wish { color: #e4bac8; font: italic 18px/1.5 Georgia, serif; }',
  ].join('\n');
  document.head.appendChild(style);

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function mount() {
    if (document.getElementById('gh-release-gate')) return;

    var welcome = document.getElementById('welcome');
    if (welcome && typeof welcome.close === 'function' && welcome.open) {
      welcome.close();
    }

    var wrap = document.createElement('div');
    wrap.id = 'gh-release-gate';
    wrap.innerHTML =
      '<main>' +
      '<div class="brand">Its 4kumkum</div>' +
      '<h1>AN timer for the exclusive birthday of Kumkum </h1>' +
      '<p class="date">A birthday surprise for Kumkum opens<br><time datetime="' + releaseAt + '">27 December 2026 at midnight, India time</time>.</p>' +
      '<div class="clock" role="timer" aria-label="Time until the birthday surprise" aria-live="off">' +
      '<span><b>00</b><small>Days</small></span>' +
      '<span><b>00</b><small>Hours</small></span>' +
      '<span><b>00</b><small>Minutes</small></span>' +
      '<span><b>00</b><small>Seconds</small></span>' +
      '</div>' +
      '<p class="wish">For you, Kumkum. May 2027 bring you even more reasons to smile.<br>\u2014 Ritesh</p>' +
      '</main>';
    document.body.appendChild(wrap);

    var digits = wrap.querySelectorAll('.clock b');
    var timer;

    function tick() {
      var remaining = targetMs - Date.now();
      if (remaining <= 0) {
        clearTimeout(timer);
        location.reload();
        return;
      }
      var seconds = Math.ceil(remaining / 1000);
      var values = [
        Math.floor(seconds / 86400),
        Math.floor(seconds / 3600) % 24,
        Math.floor(seconds / 60) % 60,
        seconds % 60,
      ];
      for (var i = 0; i < values.length; i++) {
        digits[i].textContent = pad(values[i]);
      }
      timer = setTimeout(tick, Math.min(1000, remaining));
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) tick();
    });
    tick();
  }

  if (document.body) {
    mount();
  } else {
    document.addEventListener('DOMContentLoaded', mount, { once: true });
  }
})();
