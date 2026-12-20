/* Shared celebration effects. Pooled, particle-capped, and paused when hidden. */
(() => {
  let active = null;
  let sparkleLayer = null;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const colors = ['#ffd393', '#ff78ad', '#b7a3ff', '#a4e9e4', '#fff3cd'];

  function burst({ target = document.body, manual = false, sound = true } = {}) {
    if (reduced.matches && !manual) return;
    if (!manual) active?.stop();
    if (!manual && sound) window.BirthdaySound?.fireworks();
    const canvas = document.createElement('canvas');
    canvas.className = 'celebration-fireworks';
    canvas.setAttribute('aria-hidden', 'true');
    target.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    let w = 0,
      h = 0,
      elapsed = 0,
      previous = null,
      frame = 0,
      nextLaunch = 0,
      stopped = false;
    let rockets = [],
      particles = [];
    const maxParticles = () => (w < 600 ? 170 : 360);

    function resize(force = false) {
      const nw = target === document.body ? innerWidth : target.clientWidth;
      const nh = target === document.body ? innerHeight : target.clientHeight;
      // Ignore small mobile URL-bar height jitter during scrolling.
      if (!force && nw === w && Math.abs(nh - h) < 80) return;
      w = canvas.width = nw;
      h = canvas.height = nh;
    }
    resize(true);

    function render(dt) {
      elapsed += dt;
      ctx.clearRect(0, 0, w, h);
      const mobile = w < 600;
      while (
        nextLaunch < birthdayFireworkScore.length &&
        elapsed >= birthdayFireworkScore[nextLaunch][0]
      ) {
        const [launch, flight, shape] = birthdayFireworkScore[nextLaunch];
        const n = nextLaunch++;
        const tx = w * (0.16 + ((n * 47) % 68) / 100);
        rockets.push({
          x: tx + w * 0.09 * Math.cos(n),
          y: h + 8,
          tx,
          ty: h * (0.18 + ((n * 17) % 33) / 100),
          flight,
          launch,
          shape,
          age: 0,
          color: shape === 'peony' ? colors[n % colors.length] : '#ffbd70',
        });
      }

      for (const rocket of rockets) {
        rocket.age = elapsed - rocket.launch;
        const t = Math.min(1, rocket.age / rocket.flight),
          ease = 1 - (1 - t) ** 2;
        const x = rocket.x + (rocket.tx - rocket.x) * ease;
        const y = rocket.y + (rocket.ty - rocket.y) * ease;
        ctx.globalAlpha = 1 - t * 0.4;
        ctx.strokeStyle = rocket.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x, y + 20 * (1 - t));
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.fillStyle = '#fff6de';
        ctx.fillRect(x - 1, y - 2, 3, 4);
        if (t === 1) {
          const budget = Math.max(0, maxParticles() - particles.length);
          const count = Math.min(budget, mobile ? 30 : 58);
          for (let i = 0; i < count; i++) {
            const a = i * 2.39996 + Math.random() * 0.16;
            const depth = ((i + 0.5) * 2) / count - 1;
            const speed =
              Math.min(420, Math.min(w, h) * 0.48) *
              Math.sqrt(1 - depth * depth) *
              (0.8 + Math.random() * 0.4);
            particles.push({
              x: rocket.tx,
              y: rocket.ty,
              vx: Math.cos(a) * speed,
              vy: Math.sin(a) * speed,
              age: 0,
              life: (rocket.shape === 'willow' ? 1.65 : 0.8) + Math.random() * 0.45,
              color: rocket.color,
              trail: rocket.shape === 'willow' ? 0.16 : 0.07,
              twinkle: rocket.shape === 'gold' && i % 3 === 0,
            });
          }
        }
      }
      rockets = rockets.filter((r) => r.age < r.flight);

      const pixel = Math.max(1, Math.min(w, h) / 390);
      for (const p of particles) {
        p.age += dt;
        const tailAge = Math.max(0, p.age - p.trail);
        const travel = -Math.expm1(-p.age * 1.3) / 1.3;
        const tail = -Math.expm1(-tailAge * 1.3) / 1.3;
        const x = p.x + p.vx * travel,
          y = p.y + p.vy * travel + 34 * p.age * p.age;
        const opacity = Math.max(0, 1 - p.age / p.life) ** 0.65;
        ctx.globalAlpha = opacity;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = (p.age < 0.25 ? 2.1 : 1.25) * pixel;
        ctx.beginPath();
        ctx.moveTo(p.x + p.vx * tail, p.y + p.vy * tail + 34 * tailAge * tailAge);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = opacity * 0.14;
        ctx.fillRect(x - 3.5 * pixel, y - 3.5 * pixel, 7 * pixel, 7 * pixel);
        ctx.globalAlpha = opacity;
        ctx.fillRect(x - pixel, y - pixel, 2 * pixel, 2 * pixel);
        if (p.twinkle && opacity > 0.2 && Math.sin(p.age * 31 + p.vx) > 0.65) {
          ctx.fillStyle = '#fff9e8';
          ctx.fillRect(x - 3 * pixel, y - 0.5 * pixel, 6 * pixel, pixel);
          ctx.fillRect(x - 0.5 * pixel, y - 3 * pixel, pixel, 6 * pixel);
        }
      }
      particles = particles.filter((p) => p.age < p.life);
      ctx.globalAlpha = 1;
      if (elapsed >= 10) stop();
    }

    function schedule() {
      if (!stopped && !frame && !document.hidden && elapsed < 10) {
        frame = requestAnimationFrame(tick);
      }
    }
    function tick(now) {
      frame = 0;
      if (stopped || document.hidden) {
        previous = null;
        return;
      }
      if (previous !== null && now - previous < (w < 600 ? 33 : 24)) {
        schedule();
        return;
      }
      const dt = previous === null ? 0 : Math.min(0.1, (now - previous) / 1000);
      previous = now;
      render(dt);
      schedule();
    }
    const onVisibility = () => {
      if (!document.hidden) {
        previous = null;
        schedule();
      }
    };
    const onResize = () => resize(false);
    function stop() {
      if (stopped) return;
      stopped = true;
      if (!manual && sound) window.BirthdaySound?.stopFireworks();
      cancelAnimationFrame(frame);
      frame = 0;
      canvas.remove();
      window.removeEventListener('resize', onResize);
      document.removeEventListener('visibilitychange', onVisibility);
      if (active === result) active = null;
    }
    if (!manual) {
      window.addEventListener('resize', onResize, { passive: true });
      document.addEventListener('visibilitychange', onVisibility);
      schedule();
    }
    const result = { canvas, render, stop };
    if (!manual) active = result;
    return result;
  }

  function sparkle(x, y) {
    if (reduced.matches || document.hidden || !Number.isFinite(x) || !Number.isFinite(y)) return;
    if (!sparkleLayer) {
      const canvas = document.createElement('canvas');
      canvas.className = 'celebration-sparkles';
      canvas.setAttribute('aria-hidden', 'true');
      document.body.appendChild(canvas);
      const ctx = canvas.getContext('2d');
      let w = innerWidth,
        h = innerHeight,
        frame = 0,
        last = 0;
      const dots = [];
      const syncSize = () => {
        w = canvas.width = innerWidth;
        h = canvas.height = innerHeight;
      };
      syncSize();
      const step = (now) => {
        frame = 0;
        if (document.hidden || !dots.length) {
          last = 0;
          if (!dots.length) {
            window.removeEventListener('resize', syncSize);
            canvas.remove();
            sparkleLayer = null;
          }
          return;
        }
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
        last = now;
        ctx.clearRect(0, 0, w, h);
        for (let i = dots.length - 1; i >= 0; i--) {
          const d = dots[i];
          d.age += dt;
          if (d.age >= d.life) {
            dots.splice(i, 1);
            continue;
          }
          const t = d.age / d.life;
          const px = d.x + d.vx * d.age;
          const py = d.y + d.vy * d.age + 45 * d.age * d.age;
          const alpha = (1 - t) * (1 - t);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = d.color;
          const s = d.size * (1 - t * 0.4);
          ctx.fillRect(px - s * 2, py - s * 0.45, s * 4, s * 0.9);
          ctx.fillRect(px - s * 0.45, py - s * 2, s * 0.9, s * 4);
        }
        ctx.globalAlpha = 1;
        if (dots.length) frame = requestAnimationFrame(step);
        else {
          window.removeEventListener('resize', syncSize);
          canvas.remove();
          sparkleLayer = null;
        }
      };
      window.addEventListener('resize', syncSize, { passive: true });
      sparkleLayer = {
        add(cx, cy) {
          if (dots.length > 60) dots.splice(0, dots.length - 60);
          const count = w < 600 ? 10 : 14;
          for (let i = 0; i < count; i++) {
            const a = (i / count) * Math.PI * 2 + Math.random() * 0.4;
            const speed = 38 + Math.random() * 82;
            dots.push({
              x: cx,
              y: cy,
              vx: Math.cos(a) * speed,
              vy: Math.sin(a) * speed - 22,
              age: 0,
              life: 0.52 + Math.random() * 0.25,
              size: 1.5 + Math.random() * 1.4,
              color: colors[i % colors.length],
            });
          }
          if (!frame) frame = requestAnimationFrame(step);
        },
      };
    }
    sparkleLayer.add(x, y);
  }

  window.BirthdayEffects = { burst, sparkle };
  if (document.body.dataset.page) {
    const glow = document.createElement('div');
    glow.className = 'celebration-aura';
    glow.setAttribute('aria-hidden', 'true');
    const starCount = innerWidth < 600 ? 8 : 14;
    const stickers = ['balloon', 'heart', 'music-note', 'happy', 'smiling'];
    for (let i = 0; i < starCount; i++) {
      const star = document.createElement('span');
      if (i < stickers.length) {
        const sticker = document.createElement('img');
        sticker.src = 'assets/images/' + stickers[i] + '.svg';
        sticker.alt = '';
        sticker.width = sticker.height = 24;
        star.appendChild(sticker);
      } else star.textContent = '✦';
      star.style.cssText =
        'left:' +
        (i % 2 ? 94 - (i % 4) : (i % 5) + 1) +
        '%;top:' +
        ((i * 23) % 94) +
        '%;animation-delay:-' +
        i * 0.6 +
        's';
      glow.appendChild(star);
    }
    document.body.appendChild(glow);
  }
  document.addEventListener('visibilitychange', () =>
    document.body.classList.toggle('effects-hidden', document.hidden),
  );
})();
