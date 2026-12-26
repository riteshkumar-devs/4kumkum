(() => {
  'use strict';
  const config = window.BIRTHDAY;
  const page = document.body.dataset.page;
  const escape = (value) =>
    String(value).replace(
      /[&<>"']/g,
      (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
    );
  const name = escape(config.name),
    sender = escape(config.sender);
  const paths = {
    arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
    heart:
      '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>',
    star: '<path d="m12 3 2.4 6.6L21 12l-6.6 2.4L12 21l-2.4-6.6L3 12l6.6-2.4L12 3Z"/>',
    play: '<path d="m9 5 11 7-11 7V5Z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    plus: '<path d="M5 12h14M12 5v14"/>',
    minus: '<path d="M5 12h14"/>',
    replay: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/>',
    download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
    expand: '<path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
    flower:
      '<path d="M12 21v-8m0 5c-5 0-7-4-7-4 5-1 7 4 7 4m0-1c5 0 7-4 7-4-5-1-7 4-7 4M12 13C3 12 4 3 9 5c3-6 10-1 8 4-1 3-3 4-5 4Z"/>',
    photo:
      '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8" cy="8" r="1.5"/><path d="m3 17 6-6 4 4 3-3 5 5"/>',
    cake: '<path d="M4 21V11h16v10M3 21h18M8 11V7m8 4V7M8 3v1m8-1v1M4 15c3 4 5-3 8 0s5-3 8 0"/>',
    back: '<path d="M20 12H4m6-6-6 6 6 6"/>',
  };
  const icon = (key) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[key] || paths.star}</svg>`;
  const iconButton = (id, key, label) =>
    `<button class="icon-button" id="${id}" aria-label="${label}" title="${label}">${icon(key)}</button>`;
  const photo = (index) =>
    escape(
      config.photos[index].src ||
        `https://ik.imagekit.io/b7hreicuc/${encodeURIComponent(config.photos[index].file)}`,
    );
  const chapters = [
    ['rose', 'index.html', 'The rose'],
    ['birthday', 'home.html', 'For you'],
    ['wish', 'second.html', 'A wish'],
    ['memories', 'third.html', 'Memories'],
  ];
  const header = `<header class="site-header"><a class="brand" href="index.html" aria-label="A little celebration, home"><span class="brand-mark"><img src="assets/images/pic_kumkum/img20.jpg" alt="" decoding="async"></span><span class="brand-name">A little celebration<small>Made just for you</small></span></a><nav class="chapter-nav" aria-label="Birthday chapters">${chapters.map(([key, url, label]) => `<a href="${url}" ${page === key ? 'aria-current="page"' : ''}>${label}</a>`).join('')}</nav><span class="date-badge">${icon('star')} ${escape(config.date).toUpperCase()}</span></header>`;
  const footer = `<footer class="site-footer"><span>4kumkum · Kumkum by Me ${icon('heart')} by ${sender}</span><span class="footer-right">Some people make life a little lovelier.</span></footer>`;
  const strip = `<section class="story-strip" aria-label="A few things waiting for you"><a class="story-item" href="index.html"><span class="story-icon">${icon('flower')}</span><div><h3>A rose that never fades</h3><p>Little words. A thousand feelings.</p></div></a><a class="story-item" href="home.html"><span class="story-icon">${icon('mail')}</span><div><h3>A note from the heart</h3><p>Some things deserve to be written.</p></div></a><a class="story-item" href="third.html"><span class="story-icon">${icon('photo')}</span><div><h3>Moments to keep</h3><p>A little collection of your magic.</p></div></a></section>`;
  const closeButton = `<button class="icon-button close-dialog" aria-label="Close dialog">${icon('close')}</button>`;
  const views = {
    rose: `<main id="main"><section class="hero"><div class="hero-copy"><div class="eyebrow">A birthday, a rose,</div><h1>ek chhota sa jaadoo.<br>sirf tumhare liye,<br class="desktop-break"> <em class="recipient">${name}.</em></h1><p>agar tumhari har ek khwahish ek pankhudi ban paati to kuch aisi lagti,<br>to isliye maine yeh tumhare liye banaya. A rose made<br class="desktop-break"> of words, and a day made for you.</p><div class="button-row"><button class="button" id="open-surprise">Open your surprise ${icon('arrow')}</button><button class="text-button" id="watch-bloom">${icon('play')} Watch it bloom</button></div><div class="little-note">${icon('heart')} Ab itni badi internet ki duniya ki ek chhoti si jagah tumhare naam fix ho gayi hamesha ke liye...</div><div class="dedication"><div class="avatar-stack" aria-hidden="true"><span>${escape(config.sender.charAt(0))}</span><span>${escape(config.name.charAt(0))}</span></div><p>For my favourite birthday girl.<br><strong>With love, your ......😅 ${sender}</strong></p></div></div><div class="rose-wrap" id="rose-wrap"><div class="rose-topline"><span><i class="live-dot"></i>WORDS INTO SOMETHING BEAUTIFUL</span><span>01 / 04</span></div><canvas id="rose-canvas" role="img" tabindex="0" aria-label="A rotating pink rose formed from I love you in 16 languages. Drag horizontally or use left and right arrow keys to rotate it.">A pink rose made from words in 16 languages.</canvas><div class="rose-caption"><span>Every word, a little petal.</span><small><span id="word-count" style="font:inherit;color:inherit">Thousands of</span> phrases · 16 languages · one you</small></div><span class="orbit-tag">DRAG TO EXPLORE</span><div class="rose-controls">${iconButton('pause-rose', 'pause', 'Pause animation')}${iconButton('replay-rose', 'replay', 'Replay flower generation')}<span class="control-divider"></span>${iconButton('save-rose', 'download', 'Save rose as an image')}${iconButton('fullscreen-rose', 'expand', 'Enter full screen')}</div></div></section>${strip}</main><dialog class="modal" id="unlock-dialog" aria-labelledby="unlock-title">${closeButton}<div class="eyebrow">An invitation for one</div><h2 id="unlock-title">This one’s <em>for you.</em></h2><p>A tiny birthday ritual before the surprise.</p><form id="unlock-form"><label for="birthday-name">Enter your birthday password </label><input id="birthday-name" type="password" name="password" autocomplete="current-password" placeholder="Your secret password" maxlength="80" required aria-describedby="name-error"><div class="form-error" id="name-error" role="status"></div><button class="button" type="submit">Let’s celebrate ${icon('arrow')}</button></form></dialog>`,
    birthday: `<main id="main"><section class="birthday-grid"><div class="photo-composition"><div class="portrait-frame"><img class="portrait" src="${escape(config.portrait || config.photos.find(item => item.src)?.src || 'assets/images/favicon.svg')}" alt="${name}, the birthday girl" fetchpriority="high"></div><span class="photo-star" aria-hidden="true">✧</span><span class="portrait-tag">My cutie pie 😘😘</span></div><div class="birthday-message"><div class="eyebrow">Chapter two · your special day</div><h1>Here’s to you,<br><em>birthday girl.</em></h1><p>I will pray ki yeh birthday tum kaafi acche se enjoy karo aur you will have everything. Tum aage badho aur khush raho har field mein—aane wala new year aur uske agle saal sab tumhare liye acche rahein. "AND I WISH AGAIN HAPPY BIRTHDAY DEAR"</p><p>Ek chhoti si cheez hai jo main tumse kehna chahta tha.</p><div class="button-row"><button class="button" id="read-letter">${icon('mail')} A letter for you</button><a class="text-button" href="second.html">Make a wish ${icon('arrow')}</a></div></div></section>${strip}</main><dialog class="modal" id="letter-dialog" aria-labelledby="letter-title">${closeButton}<div class="eyebrow">A note from the heart</div><h2 id="letter-title">Dear <em>${name},</em></h2>${config.letter.map((p) => `<p>${escape(p)}</p>`).join('')}<div class="signature"><small>Your </small>${sender}</div><a class="button" href="second.html">Now, make a wish ${icon('arrow')}</a></dialog>`,
    wish: `<main id="main"><div class="page-heading"><div class="eyebrow">Chapter three · a little birthday magic</div><h1>Close your eyes.<br><em>Make a wish.</em></h1><p>Kuch bhi chhota, kuch bhi bada, kuch bhi tumhare liye ho.<br>When you’re ready, blow out your candles.</p></div><div class="cake-scene" role="img" aria-label="A pink birthday cake with 21 lit candles" id="cake-scene"><div class="cake" id="cake"><div class="cake-plate"></div><div class="cake-layer"></div><div class="cake-icing"></div><div class="candles">${'<div class="candle"><span class="flame"></span></div>'.repeat(21)}</div></div><span class="cake-spark" aria-hidden="true">✧</span><span class="cake-spark" aria-hidden="true">✦</span><span class="cake-spark" aria-hidden="true">✧</span></div><p class="wish-status" id="wish-status" role="status">Enable the microphone, aur mic ke paas rakh ke thoda sa blow karo jaise candle bujhaate hain.</p><div class="page-actions"><button class="button" id="wish-mic">Enable microphone</button><button class="text-button" id="blow-candles">Tap to blow</button><a class="text-button" href="third.html">Tumhare liye ek chhota sa memory box ${icon('arrow')}</a></div>${strip}</main>`,
    memories: `<main id="main"><div class="page-heading"><div class="eyebrow">The final chapter · keep these close</div><h1>Little moments.<br><em>Lovely you.</em></h1><p>A few photos, a few words, aur itni saari wajah tumhare saath celebrate karne ke liye.</p></div><div class="memory-toolbar"><span>Card ko top edge se drag karo aur double-tap karke padho.</span><button class="text-button" id="shuffle-memories">${icon('replay')} Shuffle memories</button></div><section class="memory-grid" id="memory-grid" aria-label="Birthday photo scrapbook"></section><div class="page-actions"><a class="button secondary" href="index.html">${icon('replay')} Dobara? All over again?</a></div></main><dialog class="modal" id="memory-dialog" aria-labelledby="memory-title">${closeButton}<h2 class="sr-only" id="memory-title">A memory for ${name}</h2><img class="memory-dialog-photo" id="memory-dialog-photo" alt=""><p id="memory-dialog-note"></p><div class="memory-dialog-controls">${iconButton('previous-memory', 'back', 'Previous memory')}<span id="memory-position" aria-live="polite"></span>${iconButton('next-memory', 'arrow', 'Next memory')}</div></dialog>`,
  };
  document.getElementById('app').innerHTML =
    `<div class="shell">${header}${views[page] || views.rose}${footer}</div><div id="toast" class="toast" role="status" hidden></div>`;
  let toastTimeout;
  function toast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.hidden = false;
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      el.hidden = true;
    }, 4500);
  }
  function prepareImages(root = document) {
    root.querySelectorAll('img').forEach((img) => {
      img.onerror = () => {
        img.onerror = null;
        img.src = 'assets/images/favicon.svg';
        img.classList.add('photo-fallback');
        img.alt = 'This photo is temporarily unavailable. Your note is still here.';
      };
    });
  }
  function staggerImages(root = document) {
    const pending = [...root.querySelectorAll('img[data-src]')];
    pending.forEach((img, index) => {
      window.setTimeout(() => {
        if (img.dataset.src) img.src = img.dataset.src;
        img.removeAttribute('data-src');
      }, index * 220);
    });
  }
  // Warm the memory gallery quietly after the first page is interactive. One
  // request at a time keeps phones responsive and avoids a connection burst.
  function preloadMemoryImages() {
    const urls = config.photos.map((item) => item.src ||
      `https://ik.imagekit.io/b7hreicuc/${encodeURIComponent(item.file)}`);
    let index = 0;
    const parallel = 3;
    const loadNext = () => {
      if (index >= urls.length) return;
      const url = urls[index++];
      const image = new Image();
      image.decoding = 'async';
      image.src = url;
      image.onload = image.onerror = () => window.setTimeout(loadNext, 80);
    };
    const start = () => {
      for (let slot = 0; slot < parallel; slot += 1) {
        window.setTimeout(loadNext, slot * 80);
      }
    };
    if ('requestIdleCallback' in window) window.requestIdleCallback(() => window.setTimeout(start, 900), { timeout: 1800 });
    else window.setTimeout(start, 1200);
  }
  prepareImages();
  preloadMemoryImages();
  document.querySelectorAll('dialog.modal').forEach((dialog) => {
    dialog.querySelector('.close-dialog').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (e) => {
      const box = dialog.getBoundingClientRect();
      if (
        e.target === dialog &&
        (e.clientX < box.left ||
          e.clientX > box.right ||
          e.clientY < box.top ||
          e.clientY > box.bottom)
      )
        dialog.close();
    });
  });
  if (page === 'rose') {
    const canvas = document.getElementById('rose-canvas');
    let rose;
    try {
      rose = new window.TextRose(canvas);
    } catch {
      canvas.outerHTML =
        '<p class="noscript">Your rose needs a browser with canvas support. Your birthday surprise is still ready to open.</p>';
    }
    if (rose) {
      document.getElementById('word-count').textContent = rose.count.toLocaleString();
      const pause = document.getElementById('pause-rose');
      document
        .getElementById('replay-rose')
        .insertAdjacentHTML(
          'afterend',
          `<span class="control-divider"></span>${iconButton('zoom-out-rose', 'minus', 'Zoom out')}<button class="zoom-reset" id="reset-zoom-rose" title="Reset position and zoom" aria-label="Reset position and zoom">100%</button>${iconButton('zoom-in-rose', 'plus', 'Zoom in')}`,
        );
      document
        .getElementById('replay-rose')
        .insertAdjacentHTML(
          'afterend',
          '<button class="zoom-reset" id="rotate-mode-rose" aria-pressed="false" title="Switch between moving and 360 degree rotation">360°</button>',
        );
      const mode = document.getElementById('rotate-mode-rose');
      mode.addEventListener('click', () => {
        rose.interactionMode = rose.interactionMode === 'move' ? 'rotate' : 'move';
        mode.setAttribute('aria-pressed', String(rose.interactionMode === 'rotate'));
        mode.textContent = rose.interactionMode === 'rotate' ? 'Move' : '360°';
        mode.title =
          rose.interactionMode === 'rotate'
            ? 'Switch to moving the flower'
            : 'Switch to 360 degree rotation';
        toast(
          rose.interactionMode === 'rotate'
            ? 'Drag in any direction to rotate the rose. Tap Move to pan.'
            : 'Drag to move the rose. Tap 360° to rotate.',
        );
      });
      const zoomIn = document.getElementById('zoom-in-rose');
      const zoomOut = document.getElementById('zoom-out-rose');
      const zoomReset = document.getElementById('reset-zoom-rose');
      const toolbar = document.querySelector('.rose-controls');
      const more = document.createElement('button');
      more.type = 'button';
      more.className = 'rose-more icon-button';
      more.textContent = '•••';
      more.setAttribute('aria-label', 'More rose controls');
      more.setAttribute('aria-expanded', 'false');
      toolbar.appendChild(more);
      more.addEventListener('click', () => {
        const expanded = toolbar.classList.toggle('expanded');
        more.setAttribute('aria-expanded', String(expanded));
        more.setAttribute('aria-label', expanded ? 'Fewer rose controls' : 'More rose controls');
      });
      canvas.setAttribute(
        'aria-label',
        'A rotating pink rose formed from I love you in 16 languages. Drag to move the flower in any direction. Tap the 360 degree button, then drag in any direction to rotate. On a PC, Shift and drag also rotates. Pinch, use plus and minus, or scroll the mouse wheel to zoom. Arrow keys move the view; Shift with left or right rotates it. Press 0 to reset, or Escape to continue to the birthday surprise.',
      );
      document.querySelector('.orbit-tag').textContent = 'DRAG TO MOVE · SCROLL OR PINCH TO ZOOM';
      zoomIn.addEventListener('click', () => rose.setZoom(rose.zoom * 1.25));
      zoomOut.addEventListener('click', () => rose.setZoom(rose.zoom / 1.25));
      zoomReset.addEventListener('click', () => rose.resetView());
      const sync = () => {
        const label = rose.paused ? 'Play animation' : 'Pause animation';
        if (pause.dataset.paused !== String(rose.paused)) {
          pause.innerHTML = icon(rose.paused ? 'play' : 'pause');
          pause.dataset.paused = String(rose.paused);
        }
        pause.setAttribute('aria-label', label);
        pause.title = label;
        zoomReset.textContent = `${Math.round(rose.zoom * 100)}%`;
        zoomReset.setAttribute(
          'aria-label',
          `Zoom ${Math.round(rose.zoom * 100)}%. Reset position and zoom`,
        );
        zoomIn.disabled = rose.zoom >= rose.maxZoom;
        zoomOut.disabled = rose.zoom <= rose.minZoom;
        document.getElementById('rose-wrap').classList.toggle('effects-paused', rose.paused);
        document.querySelector('.orbit-tag').textContent =
          rose.zoom > 3
            ? 'DRAG TO MOVE · SCROLL OR PINCH TO ZOOM'
            : 'DRAG TO MOVE · SCROLL OR PINCH TO ZOOM';
      };
      rose.onStateChange = sync;
      sync();
      rose.onGenerationEnd = () => window.BirthdayEffects?.burst();
      pause.addEventListener('click', () => rose.toggle());
      const replay = () => {
        startIntro();
      };
      document.getElementById('replay-rose').addEventListener('click', replay);
      document.getElementById('watch-bloom').addEventListener('click', () => {
        replay();
      });
      document.getElementById('save-rose').addEventListener('click', async () => {
        try {
          await rose.download(config.name);
          toast('Your rose is ready — check your downloads.');
        } catch {
          toast('The image could not be saved. Please try again.');
        }
      });
      const wrap = document.getElementById('rose-wrap');
      const full = document.getElementById('fullscreen-rose');
      const syncFull = () => {
        const active = document.fullscreenElement === wrap || wrap.classList.contains('focus-mode');
        full.setAttribute('aria-label', active ? 'Exit full screen' : 'Enter full screen');
        full.title = active ? 'Exit full screen' : 'Enter full screen';
        full.innerHTML = icon(active ? 'close' : 'expand');
      };
      full.addEventListener('click', async () => {
        try {
          if (document.fullscreenElement) await document.exitFullscreen();
          else if (wrap.classList.contains('focus-mode')) wrap.classList.remove('focus-mode');
          else if (wrap.requestFullscreen) await wrap.requestFullscreen();
          else wrap.classList.add('focus-mode');
        } catch {
          wrap.classList.toggle('focus-mode');
        }
        syncFull();
      });
      document.addEventListener('fullscreenchange', syncFull);
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          wrap.classList.remove('focus-mode');
          syncFull();
        }
      });
      // Move the canvas outside the page so transforms cannot constrain the opening.
      const shell = document.querySelector('.shell');
      let introMarker = null;
      let introFocus = null;
      const finishIntro = () => {
        if (!introMarker) return;
        wrap.querySelector('.intro-skip')?.remove();
        wrap.querySelector('.offering-scene')?.remove();
        wrap.classList.remove('intro-stage');
        document.body.classList.remove('intro-playing');
        introMarker.replaceWith(wrap);
        introMarker = null;
        shell.inert = false;
        rose.resize();
        if (introFocus?.isConnected) introFocus.focus({ preventScroll: true });
        introFocus = null;
      };
      rose.onRevealEnd = () => {}; // Zooming remains inside the interactive opening.
      const startIntro = async () => {
        if (document.fullscreenElement) await document.exitFullscreen().catch(() => {});
        if (!introMarker) {
          introFocus = document.activeElement;
          introMarker = document.createComment('Rose returns here after the opening');
          wrap.before(introMarker);
          document.body.appendChild(wrap);
          wrap.classList.remove('focus-mode');
          wrap.classList.add('intro-stage');
          document.body.classList.add('intro-playing');
          shell.inert = true;
          const skip = document.createElement('button');
          skip.className = 'intro-skip button secondary';
          skip.textContent = 'Open your surprise →';
          skip.addEventListener('click', () => {
            finishIntro();
            rose.resetView();
            document.getElementById('unlock-dialog').showModal();
          });
          wrap.appendChild(skip);
          wrap.insertAdjacentHTML(
            'beforeend',
            `<div class="offering-scene" aria-hidden="true"><div class="offering-title"><small>A little courage. A little magic.</small><span>For you, <em>${name}.</em></span><p>A birthday wish, from my heart to yours.</p></div></div>`,
          );
        }
        rose.resize();
        // Generate words from the bottom upwards while keeping the camera still.
        rose.reveal = null;
        rose.rotation = -0.35;
        rose.resetView();
        rose.startGeneration();
        sync();
      };
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && introMarker) {
          finishIntro();
          rose.resetView();
        }
      });
      document.getElementById('watch-bloom').innerHTML = icon('flower') + ' Explore the rose';
      document.getElementById('replay-rose').setAttribute('aria-label', 'Explore the rose');
      const greeting = document.getElementById('welcome');
      if (greeting?.open) {
        rose.paused = true;
        greeting.addEventListener(
          'close',
          () => {
            requestAnimationFrame(() => startIntro());
          },
          { once: true },
        );
      } else startIntro();
    } else {
      document.querySelectorAll('.rose-controls button, #watch-bloom').forEach((button) => {
        button.disabled = true;
      });
    }
    document
      .getElementById('open-surprise')
      .addEventListener('click', () => document.getElementById('unlock-dialog').showModal());
    const input = document.getElementById('birthday-name');
    input.addEventListener('input', () => {
      input.removeAttribute('aria-invalid');
      document.getElementById('name-error').textContent = '';
    });
    document.getElementById('unlock-form').addEventListener('submit', (e) => {
      e.preventDefault();
      if (
        input.value.trim().normalize('NFKC').toLocaleLowerCase() ===
        config.password.normalize('NFKC').toLocaleLowerCase()
      )
        location.href = 'home.html';
      else {
        document.getElementById('name-error').textContent =
          'That password isn’t quite right. Please try again.';
        input.setAttribute('aria-invalid', 'true');
        input.focus();
      }
    });
  }
  function celebrate() {
    window.BirthdayEffects?.burst({ sound: page !== 'wish' });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.querySelector('.birthday-confetti')?.remove();
    const layer = document.createElement('div');
    layer.className = 'confetti birthday-confetti';
    layer.setAttribute('aria-hidden', 'true');
    const colors = ['#e9a0b5', '#efd3a2', '#91b59b', '#fff0e6'];
    const count = innerWidth < 600 ? 32 : 65;
    for (let i = 0; i < count; i++) {
      const bit = document.createElement('i');
      bit.style.cssText = `--x:${Math.random() * 100}%;--c:${colors[i % 4]};--d:${3 + Math.random() * 2}s;--delay:${Math.random() * 0.65}s;--drift:${Math.random() * 260 - 130}px`;
      layer.appendChild(bit);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 5700);
  }
  if (page !== 'rose') {
    document.addEventListener(
      'pointerdown',
      (e) => {
        if (e.isPrimary && e.button === 0) window.BirthdayEffects?.sparkle(e.clientX, e.clientY);
      },
      { passive: true },
    );
  }
  if (page === 'birthday') {
    const grid = document.querySelector('.birthday-grid');
    grid.insertAdjacentHTML(
      'beforebegin',
      `<div class="birthday-banner"><span class="eyebrow">Today belongs to you</span><p>Happy birthday, <em>${name}.</em></p><span class="birthday-date">${icon('star')} ${escape(config.date)} · a new chapter of you ${icon('star')}</span></div>`,
    );
    const translations = window.TextRose.translations;
    const love = document.createElement('button');
    love.type = 'button';
    love.className = 'love-note';
    love.title = 'Show another language';
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let language = 0;
    const showLove = () => {
      const [label, sentence] = translations[language];
      love.innerHTML =
        icon('heart') + '<bdi>' + escape(sentence) + '</bdi><small>' + escape(label) + '</small>';
      if (!motion.matches)
        love.animate?.(
          [
            { opacity: 0.25, transform: 'translateY(5px)' },
            { opacity: 1, transform: 'translateY(0)' },
          ],
          { duration: 550 },
        );
      language = (language + 1) % translations.length;
    };
    document.querySelector('.birthday-banner').appendChild(love);
    showLove();
    love.addEventListener('click', showLove);
    setInterval(() => {
      if (!document.hidden && !motion.matches && !love.matches(':hover, :focus')) showLove();
    }, 4500);
    const hearts = document.createElement('div');
    hearts.className = 'birthday-hearts';
    hearts.setAttribute('aria-hidden', 'true');
    const heartCount = innerWidth < 600 ? 7 : 12;
    for (let i = 0; i < heartCount; i++) {
      const item = document.createElement('span');
      item.innerHTML = icon('heart');
      item.style.cssText =
        (i % 2 ? 'right:' : 'left:') +
        (1 + ((i * 7) % 9)) +
        '%;animation-delay:-' +
        i * 2.3 +
        's;animation-duration:' +
        (11 + (i % 5)) +
        's';
      hearts.appendChild(item);
    }
    document.body.appendChild(hearts);
    grid.insertAdjacentHTML(
      'beforeend',
      `<div class="birthday-decor" aria-hidden="true"><span class="party-balloon balloon-one"></span><span class="party-balloon balloon-two"></span><span class="party-spark spark-one">✧</span><span class="party-spark spark-two">✦</span><span class="party-spark spark-three">✧</span></div>`,
    );
    document
      .querySelector('.birthday-message .button-row')
      .insertAdjacentHTML(
        'afterend',
        `<button class="text-button celebrate-button" id="celebrate-birthday">${icon('star')} A little more birthday magic</button>`,
      );
    grid.insertAdjacentHTML(
      'afterend',
      `<section class="birthday-wishes" aria-label="Wishes for your next chapter"><div><span>01 /</span><h2>Dream <em>bigger.</em></h2><p>Here’s to the ideas that keep you up, and the courage to make them real.</p></div><div><span>02 /</span><h2>Smile <em>often.</em></h2><p>May the ordinary days surprise you with extraordinary little joys.</p></div><div><span>03 /</span><h2>Stay <em>you.</em></h2><p>That kind heart and creative spark? The world needs more of both.</p></div></section>`,
    );
    document.getElementById('read-letter').addEventListener('click', () => {
      document.getElementById('letter-dialog').showModal();
      celebrate();
    });
    document.getElementById('celebrate-birthday').addEventListener('click', () => {
      window.BirthdaySound?.birthday();
      celebrate();
      toast(`Happy birthday, ${config.name}! Here’s to your next beautiful chapter.`);
    });
    celebrate();
    window.BirthdaySound?.birthday();
  }
  if (page === 'wish') window.setupBirthdayCandles(config.name, celebrate);
  if (page === 'memories') {
    const grid = document.getElementById('memory-grid'),
      dialog = document.getElementById('memory-dialog');
    const order = config.photos.map((_, i) => i);
    let current = 0;
    function showMemory(index) {
      current = (index + order.length) % order.length;
      const item = config.photos[order[current]],
        img = document.getElementById('memory-dialog-photo');
      img.classList.remove('photo-fallback');
      prepareImages(dialog);
      img.hidden = !(item.file || item.src);
      document.getElementById('memory-title').textContent =
        item.title || 'Memory ' + (order[current] + 1);
      document.getElementById('memory-title').classList.toggle('sr-only', !item.title);
      if (!img.hidden)
        img.src = item.src || `https://ik.imagekit.io/b7hreicuc/${encodeURIComponent(item.file)}`;
      img.alt = `${config.name}, memory ${order[current] + 1}`;
      document.getElementById('memory-dialog-note').textContent = item.note;
      document.getElementById('memory-position').textContent = `${current + 1} of ${order.length}`;
    }

    let front = 0,
      drag = null,
      lastTap = null;
    const bound = (n) => Math.max(0, Math.min(1, n));
    function place(card, x, y) {
      card.style.left = bound(x) * (grid.clientWidth - card.offsetWidth) + 'px';
      card.style.top = bound(y) * (grid.clientHeight - card.offsetHeight) + 'px';
      card.dataset.x = bound(x);
      card.dataset.y = bound(y);
    }
    function arrange(reset = false) {
      const width = Math.min(148, Math.round(grid.clientWidth * 0.37));
      const pileCount = Math.max(1, Math.ceil(order.length / 4));
      const height = width + 80 + Math.ceil(pileCount * width * width * 1.65 / grid.clientWidth);
      grid.style.setProperty('--paper', width + 'px');
      grid.style.height = height + 'px';
      let anchorX, anchorY, direction;
      const phase = Math.random() * Math.PI * 2;
      Array.from(grid.children).forEach((card, i) => {
        if (!reset) return place(card, +card.dataset.x, +card.dataset.y);
        const pile = Math.floor(i * pileCount / order.length);
        const layer = i - Math.ceil(pile * order.length / pileCount);
        if (layer === 0) {
          const angle = phase + pile * 2.4;
          const radius = Math.sqrt((pile + 0.5) / pileCount);
          anchorX = 0.5 + Math.cos(angle) * radius * 0.4;
          anchorY = 0.5 + Math.sin(angle) * radius * 0.4;
          direction = Math.random() < 0.5 ? -1 : 1;
        }
        // Offset consecutive cards within each pile so their corners peek through.
        const x = anchorX + ((layer - 1.5) * direction * 12 + Math.random() * 10 - 5) / (grid.clientWidth - width);
        const y = anchorY + ((layer - 1.5) * 16 + Math.random() * 8 - 4) / (height - card.offsetHeight);
        card.style.setProperty('--angle', (Math.random() * 26 - 13).toFixed(1) + 'deg');
        place(card, x, y);
      });
    }
    function renderMemories() {
      front = 0;
      lastTap = drag = null;
      grid.replaceChildren();
      order.forEach((index, position) => {
        const item = config.photos[index];
        const card = document.createElement('button');
        card.className = 'memory-card';
        card.dataset.position = position;
        card.style.zIndex = ++front;
        card.setAttribute(
          'aria-label',
          'Read card ' + (index + 1) + ', ' + (item.title || 'Photo memory'),
        );
        card.innerHTML =
          '<span class="paper-grip" aria-hidden="true">✧ &nbsp; ' +
          String(index + 1).padStart(2, '0') +
          ' &nbsp; ⠿</span>' +
          (item.title
            ? '<span class="paper-note">' + icon('heart') + escape(item.title) + '</span>'
            : '<img class="memory-photo" loading="lazy" decoding="async" draggable="false" alt="" data-src="' + photo(index) + '">');
        grid.appendChild(card);
      });
      prepareImages(grid);
      staggerImages(grid);
      arrange(true);
    }
    shuffleMemories();
    new ResizeObserver(() => arrange()).observe(grid);
    function openCard(card) {
      if (Number(card.dataset.position) === order.length - 1) window.BirthdayEffects?.burst();
      lastTap = null;
      showMemory(Number(card.dataset.position));
      dialog.showModal();
    }
    grid.addEventListener('pointerdown', (e) => {
      const card = e.target.closest('.memory-card');
      if (!card || e.button !== 0 || !e.isPrimary) return;
      const wasFront = Number(card.style.zIndex) === front;
      card.style.zIndex = ++front;
      drag = {
        card,
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        left: card.offsetLeft,
        top: card.offsetTop,
        handle: !!e.target.closest('.paper-grip'),
        moved: false,
        wasFront,
      };
      if (drag.handle) {
        e.preventDefault();
        card.focus({ preventScroll: true });
      }
      card.setPointerCapture(e.pointerId);
    });
    grid.addEventListener('pointermove', (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 5) return;
      drag.moved = true;
      lastTap = null;
      if (!drag.handle) return;
      const card = drag.card;
      card.classList.add('moving');
      place(
        card,
        (drag.left + dx) / (grid.clientWidth - card.offsetWidth),
        (drag.top + dy) / (grid.clientHeight - card.offsetHeight),
      );
    });
    function endDrag(e) {
      if (!drag || drag.id !== e.pointerId) return;
      const { card, moved, wasFront, handle } = drag;
      drag = null;
      card.classList.remove('moving');
      if (moved || e.type !== 'pointerup') {
        lastTap = null;
        return;
      }
      if ((!handle && wasFront) || (lastTap?.card === card && e.timeStamp - lastTap.time < 430))
        openCard(card);
      else lastTap = { card, time: e.timeStamp };
    }
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
      grid.addEventListener(event, endDrag);
    grid.addEventListener('click', (e) => {
      const card = e.target.closest('.memory-card');
      if (card && e.detail === 0) openCard(card);
    });
    grid.addEventListener('keydown', (e) => {
      const card = e.target.closest('.memory-card');
      if (!card || !['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
      e.preventDefault();
      card.style.zIndex = ++front;
      place(
        card,
        +card.dataset.x + (e.key === 'ArrowRight' ? 0.04 : e.key === 'ArrowLeft' ? -0.04 : 0),
        +card.dataset.y + (e.key === 'ArrowDown' ? 0.04 : e.key === 'ArrowUp' ? -0.04 : 0),
      );
    });
    document
      .getElementById('previous-memory')
      .addEventListener('click', () => showMemory(current - 1));
    document.getElementById('next-memory').addEventListener('click', () => showMemory(current + 1));
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        showMemory(current + (e.key === 'ArrowRight' ? 1 : -1));
      }
    });
    function shuffleMemories() {
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
      }
      renderMemories();
    }
    document.getElementById('shuffle-memories').addEventListener('click', () => {
      shuffleMemories();
      toast('A fresh little mix of memories.');
    });
  }
})();
