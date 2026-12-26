/* A rotating rose built from multilingual text on sampled 3D petal surfaces.
   No WebGL, network requests, dependencies, or external image assets. */
(() => {
  'use strict';
  const phrases = [
    ['English', 'I love you'],
    ['Hindi', 'मुझे तुमसे प्यार है'],
    ['Bengali', 'আমি তোমাকে ভালোবাসি'],
    ['French', 'Je t’aime'],
    ['Spanish', 'Te amo'],
    ['Italian', 'Ti amo'],
    ['Portuguese', 'Eu te amo'],
    ['German', 'Ich liebe dich'],
    ['Japanese', '愛してる'],
    ['Korean', '사랑해'],
    ['Chinese', '我爱你'],
    ['Arabic', 'أحبك'],
    ['Turkish', 'Seni seviyorum'],
    ['Indonesian', 'Aku cinta kamu'],
    ['Dutch', 'Ik hou van jou'],
    ['Swahili', 'Nakupenda'],
  ];
  const words = phrases.map(([, text]) => text);
  const duration = 20;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const smooth = (n) => clamp(n) ** 2 * (3 - 2 * clamp(n));
  class TextRose {
    static get translations() {
      return phrases;
    }
    constructor(canvas) {
      this.canvas = canvas;
      this.dedication = window.BIRTHDAY?.roseDedication || ['I', 'LOVE YOU', 'Kumkum'];
      this.ctx = canvas.getContext('2d', { alpha: false });
      if (!this.ctx) throw new Error('Canvas is unavailable');
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      this.paused = this.motion.matches;
      this.rotation = -0.35;
      this.zoom = 1;
      this.minZoom = 0.6;
      this.maxZoom = 240;
      this.pitch = 0.65;
      this.interactionMode = 'move';
      this.hoverX = 0;
      this.hoverY = 0;
      this.targetHoverX = 0;
      this.targetHoverY = 0;
      this.panX = 0;
      this.panY = 0;
      this.points = [];
      this.frame = 0;
      this.effectTime = 0;
      this.generation = 1;
      this.generationElapsed = null;
      this.visible = true;
      this._petalPool = [];
      this._projected = [];
      this._occupied = new Map();
      this.makeGeometry();
      this.makeFlights();
      this.makeSprites();
      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);
      this.observer = new ResizeObserver(this.resize);
      this.observer.observe(canvas);
      this.intersection = new IntersectionObserver((entries) => {
        this.visible = entries[0].isIntersecting;
        this.lastTime = null;
        this.schedule();
      });
      this.intersection.observe(canvas);
      this.visibilityHandler = () => {
        this.lastTime = null;
        this.schedule();
      };
      document.addEventListener('visibilitychange', this.visibilityHandler);
      this.motionHandler = () => {
        if (this.motion.matches) {
          this.paused = true;
          if (this.reveal) this.finishReveal();
          this.generation = 1;
          this.generationElapsed = null;
        }
        this.draw();
        this.schedule();
        this.onStateChange?.();
      };
      this.motion.addEventListener('change', this.motionHandler);
      const pointers = new Map();
      const distance = () => {
        const [a, b] = [...pointers.values()];
        return Math.hypot(a.x - b.x, a.y - b.y);
      };
      const midpoint = () => {
        const [a, b] = [...pointers.values()];
        return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      };
      const twist = () => {
        const [a, b] = [...pointers.values()];
        return Math.atan2(b.y - a.y, b.x - a.x);
      };
      canvas.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', (e) => {
        const previous = pointers.get(e.pointerId);
        if (!previous) {
          if (e.pointerType === 'touch' || this.motion.matches || this.zoom > 3) return;
          const box = canvas.getBoundingClientRect();
          this.targetHoverX = Math.max(
            -1,
            Math.min(1, ((e.clientX - box.left) / Math.max(1, box.width)) * 2 - 1),
          );
          this.targetHoverY = Math.max(
            -1,
            Math.min(1, ((e.clientY - box.top) / Math.max(1, box.height)) * 2 - 1),
          );
          if (this.paused) {
            this.hoverX = this.targetHoverX;
            this.hoverY = this.targetHoverY;
            this.draw();
          }
          return;
        }
        const before = pointers.size === 2 ? distance() : 0;
        const previousMidpoint = pointers.size === 2 ? midpoint() : null;
        const previousTwist = pointers.size === 2 ? twist() : 0;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2) {
          const center = midpoint();
          const box = canvas.getBoundingClientRect();
          this.panX += center.x - previousMidpoint.x;
          this.panY += center.y - previousMidpoint.y;
          const angle = twist() - previousTwist;
          this.rotation += Math.atan2(Math.sin(angle), Math.cos(angle));
          if (before > 0)
            this.setZoom((this.zoom * distance()) / before, {
              x: center.x - box.left,
              y: center.y - box.top,
            });
          else this.draw();
        } else if (pointers.size === 1) {
          if (!e.shiftKey && this.interactionMode === 'move') {
            this.panX += e.clientX - previous.x;
            this.panY += e.clientY - previous.y;
          } else {
            this.rotation += (e.clientX - previous.x) * 0.009;
            this.pitch += (e.clientY - previous.y) * 0.009;
          }
          this.draw();
        }
      });
      canvas.addEventListener('pointerleave', () => {
        this.targetHoverX = this.targetHoverY = 0;
        if (this.paused) {
          this.hoverX = this.hoverY = 0;
          this.draw();
        }
      });
      const endDrag = (e) => {
        pointers.delete(e.pointerId);
      };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('lostpointercapture', endDrag);
      canvas.addEventListener('dblclick', () => this.resetView());
      canvas.addEventListener(
        'wheel',
        (e) => {
          e.preventDefault();
          const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.height : 1;
          const delta = Math.max(-100, Math.min(100, e.deltaY * unit));
          const box = canvas.getBoundingClientRect();
          this.setZoom(this.zoom * Math.exp(-delta * 0.0025), {
            x: e.clientX - box.left,
            y: e.clientY - box.top,
          });
        },
        { passive: false },
      );
      canvas.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
          e.preventDefault();
          if (!e.shiftKey && this.interactionMode === 'move') {
            this.panX += e.key === 'ArrowLeft' ? 40 : e.key === 'ArrowRight' ? -40 : 0;
            this.panY += e.key === 'ArrowUp' ? 40 : e.key === 'ArrowDown' ? -40 : 0;
          } else {
            this.rotation += e.key === 'ArrowLeft' ? -0.15 : e.key === 'ArrowRight' ? 0.15 : 0;
            this.pitch += e.key === 'ArrowUp' ? -0.15 : e.key === 'ArrowDown' ? 0.15 : 0;
          }
          this.draw();
        } else if (['+', '=', '-', '_', '0', 'Home'].includes(e.key)) {
          e.preventDefault();
          if (e.key === '0' || e.key === 'Home') this.resetView();
          else this.setZoom(this.zoom * (e.key === '-' || e.key === '_' ? 1 / 1.25 : 1.25));
        }
      });
      this.resize();
      this.schedule();
    }
    add(x, y, z, green, light, seed, arrival) {
      this.points.push({ x, y, z, green, light, arrival, phrase: seed % phrases.length });
    }
    makeGeometry() {
      let seed = 0;
      this.surfaces = [];
      // Each petal is a cupped surface with a curled lip and a narrower base.
      // Outer whorls open outwards; inner whorls form the upright spiral bud.
      for (let ring = 0; ring < 6; ring++) {
        const petals = 5 + ring;
        for (let petal = 0; petal < petals; petal++) {
          const angle = (petal * Math.PI * 2) / petals + ring * 2.399;
          const asymmetry = Math.sin(petal * 12.71 + ring * 8.3);
          const grid = [];
          for (let row = 0; row < 16; row++) {
            const v = row / 15;
            const line = [];
            for (let col = 0; col < 9; col++) {
              const u = (col / 8 - 0.5) * 2;
              const theta =
                angle +
                u * (0.42 + 0.13 * Math.sin(v * Math.PI) - 0.095 * v ** 6) +
                v * (0.38 - ring * 0.045) +
                asymmetry * 0.07 * v;
              const fold = Math.sin(u * 5 + angle * 3);
              const radius =
                0.042 +
                (0.023 + ring * 0.055) * (1 - (1 - v) ** 4) +
                v * (0.1 + ring * 0.145) +
                Math.sin(v * Math.PI) * 0.12 -
                u * u * 0.045 * v +
                v ** 5 * (0.018 * fold + 0.03 * u + 0.01 * ring - 0.18 * u ** 4);
              const lip = Math.pow(v, 5);
              const y =
                -0.32 -
                v * (1.02 - ring * 0.012) +
                lip * (0.035 + ring * 0.057) +
                u * u * (0.13 * v - 0.1 * lip) +
                Math.sin(theta * 3 + ring) * 0.025 * lip +
                asymmetry * 0.045 * v +
                lip * (0.025 * fold + 0.028 * Math.exp(-u * u * 28));
              const point = {
                x: radius * Math.cos(theta),
                y,
                z: radius * Math.sin(theta),
                green: false,
                // Build a solid centre first. Each successive whorl wraps around it.
                arrival: 6 + ring * 1.5 + (petal / (petals - 1)) * 1.7 + v * 4.45 + u * u * 0.35,
                previous: row ? grid[row - 1][col] : null,
                light: 0.35 + v * 0.6,
                phrase: seed++ % phrases.length,
              };
              line.push(point);
              this.points.push(point);
            }
            grid.push(line);
          }
          for (let row = 0; row < 15; row++) {
            for (let col = 0; col < 8; col++) {
              const corners = [
                grid[row][col],
                grid[row + 1][col],
                grid[row + 1][col + 1],
                grid[row][col + 1],
              ];
              this.surfaces.push({
                corners,
                ring,
                edge: row / 14,
                dew: ring >= 2 && petal % 3 === 1 && row === 12 && col === 3,
                angle: angle + (col / 8 - 0.5) * 0.8,
                green: false,
              });
            }
          }
        }
      }
      // Slender, gently curved stem.
      for (let row = 0; row < 125; row++) {
        const t = row / 124;
        for (let col = 0; col < 5; col++) {
          const theta = (col / 5) * Math.PI * 2;
          this.add(
            Math.sin(t * 3) * 0.09 + Math.cos(theta) * 0.024,
            -0.33 + t * 1.96,
            Math.sin(theta) * 0.024,
            true,
            0.4 + col / 10,
            seed++,
            1.4 + (1 - t) * 4.6,
          );
        }
      }
      // Two tapered leaves, curved outwards from the stem.
      for (const side of [-1, 1]) {
        for (let row = 0; row < 34; row++) {
          const t = row / 33;
          for (let col = 0; col < 13; col++) {
            const u = (col / 12 - 0.5) * 2;
            const width = Math.sin(t * Math.PI) * 0.25;
            const arch = Math.sin(t * Math.PI);
            this.add(
              0.08 + side * t * 0.8,
              0.65 +
                (side === 1 ? 0.25 : 0) -
                t * 0.48 -
                arch * 0.07 +
                (u * 0.28 + Math.abs(u) * 0.32) * width,
              u * width + side * (arch * 0.13 + t * 0.27),
              true,
              0.45 + (1 - Math.abs(u)) * 0.5,
              seed++,
              (side === 1 ? 3.15 : 3.75) + t * 2.1 + u * u * 0.23,
            );
            if (row)
              this.points[this.points.length - 1].previous = this.points[this.points.length - 14];
          }
        }
      }
      // Leaf surfaces follow the same sampled geometry as their text.
      const leafStart = this.points.length - 2 * 34 * 13;
      for (let leaf = 0; leaf < 2; leaf++) {
        for (let row = 0; row < 33; row++) {
          for (let col = 0; col < 12; col++) {
            const offset = leafStart + leaf * 34 * 13 + row * 13 + col;
            this.surfaces.push({
              corners: [
                this.points[offset],
                this.points[offset + 13],
                this.points[offset + 14],
                this.points[offset + 1],
              ],
              green: true,
              ring: 0,
              edge: col / 12,
              midrib: col === 6,
              angle: leaf * Math.PI,
            });
          }
        }
      }
      // Merge neighboring rows at phone scale, keeping the curved lip in full detail.
      this.smallSurfaces = [];
      for (let i = 0; i < this.surfaces.length; ) {
        const cols = this.surfaces[i].green ? 12 : 8;
        const rows = this.surfaces[i].green ? 33 : 15;
        for (let row = 0; row < rows; ) {
          const step = row < rows - 3 ? 2 : 1;
          const columnStep = step === 2 ? 2 : 1;
          for (let col = 0; col < cols; col += columnStep) {
            const first = this.surfaces[i + col];
            const last = this.surfaces[i + col + (step - 1) * cols];
            const right = columnStep - 1;
            this.smallSurfaces.push({
              ...first,
              corners: [first.corners[0], last.corners[1],
                this.surfaces[i + col + (step - 1) * cols + right].corners[2],
                this.surfaces[i + col + right].corners[3]],
            });
          }
          row += step;
          i += step * cols;
        }
      }
      // Precompute surface normals for directional lighting from any camera angle.
      this.surfaces.concat(this.smallSurfaces).forEach((surface) => {
        const [a, b, , d] = surface.corners;
        const u = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z };
        const v = { x: d.x - a.x, y: d.y - a.y, z: d.z - a.z };
        const n = { x: u.y * v.z - u.z * v.y, y: u.z * v.x - u.x * v.z, z: u.x * v.y - u.y * v.x };
        const length = Math.hypot(n.x, n.y, n.z) || 1;
        surface.arrival = Math.max(...surface.corners.map((p) => p.arrival));
        surface.start = Math.min(...surface.corners.map((p) => p.arrival));
        surface.normal = { x: n.x / length, y: n.y / length, z: n.z / length };
      });
      this.growthOrder = this.points.slice().sort((a, b) => a.arrival - b.arrival || b.y - a.y);
      this.growthOrder.forEach((point, index) => {
        point.revealIndex = index;
        point.word = index % words.length;
      });
      this.count = this.points.length;
      this.languages = phrases.length;
    }
    makeFlights() {
      // Sample by time so the streams stay evenly spaced as petal density changes.
      this.flights = [];
      let cursor = 0;
      for (let i = 0; ; i++) {
        const at = 1.4 + i / 16;
        if (at > duration || cursor >= this.count) break;
        while (cursor < this.count - 1 && this.growthOrder[cursor].arrival < at) cursor++;
        const point = this.growthOrder[cursor++];
        point.word = i % words.length;
        this.flights.push({ point, side: i % 2 ? -1 : 1, index: i });
      }
    }
    makeSprites() {
      this.sprites = [false, true].map((green) =>
        words.map((phrase) => {
          const sprite = document.createElement('canvas');
          const context = sprite.getContext('2d');
          context.font = '22px Georgia, serif';
          sprite.width = Math.ceil(context.measureText(phrase).width) + 8;
          sprite.height = 34;
          context.font = '22px Georgia, serif';
          context.fillStyle = green ? '#9fc6a6' : '#f4b4cc';
          context.textBaseline = 'middle';
          context.fillText(phrase, 4, 17);
          return sprite;
        }),
      );
    }
    resize() {
      const box = this.canvas.getBoundingClientRect();
      const previousWidth = this.width || box.width;
      const previousHeight = this.height || box.height;
      this.panX *= box.width / Math.max(1, previousWidth);
      this.panY *= box.height / Math.max(1, previousHeight);
      this.width = box.width;
      this.height = box.height;
      this.phone =
        box.width <= 500 || (box.width <= 940 && window.matchMedia?.('(pointer: coarse)').matches);
      const dpr = Math.min(devicePixelRatio || 1, this.phone ? 1.5 : 2);
      this.canvas.width = Math.round(box.width * dpr);
      this.canvas.height = Math.round(box.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw();
    }
    schedule() {
      if (!this.frame && !this.paused && this.visible && !document.hidden)
        this.frame = requestAnimationFrame(this.tick);
    }
    tick(time) {
      this.frame = 0;
      if (this.paused || !this.visible || document.hidden) {
        this.lastTime = null;
        return;
      }
      const elapsed = this.lastTime == null ? 0 : Math.max(0, time - this.lastTime);
      // Keep elapsed time intact across skipped frames, including the final reveal.
      if (
        this.phone &&
        this.lastTime != null &&
        elapsed < 32 &&
        (this.generationElapsed === null || this.generationElapsed + elapsed < duration * 1000)
      ) {
        this.schedule();
        return;
      }
      const delta = this.lastTime == null ? 16 : Math.min(elapsed, 40);
      this.lastTime = time;
      if (!this.motion.matches) this.effectTime += delta / 1000;
      if (this.generationElapsed !== null) {
        this.generationElapsed += elapsed;
        this.generation = Math.min(1, this.generationElapsed / (duration * 1000));
        if (this.generation === 1) {
          this.generationElapsed = null;
          this.onGenerationEnd?.();
        }
      }
      const ease = 1 - Math.exp(-Math.max(1, delta) / 120);
      this.hoverX += (this.targetHoverX - this.hoverX) * ease;
      this.hoverY += (this.targetHoverY - this.hoverY) * ease;
      this.rotation += (delta * 0.00009) / Math.max(1, this.zoom * this.zoom);
      if (this.reveal) {
        this.reveal.elapsed += elapsed;
        const t = Math.min(this.reveal.elapsed / this.reveal.duration, 1);
        // Hold the readable close-up, pull back gently, then hold the full flower.
        const progress = Math.max(0, Math.min(1, (t - 0.1) / 0.8));
        const eased = progress * progress * (3 - 2 * progress);
        this.zoom = Math.exp(Math.log(this.reveal.startZoom) * (1 - eased));
        if (t === 1) this.finishReveal();
        this.onStateChange?.();
      }
      this.draw();
      this.schedule();
    }
    drawDedication(pulse) {
      const { ctx, width: w, height: h } = this;
      const opacity = smooth((this.generation * duration - 1.5) / 2) * smooth(3 - this.zoom);
      if (!opacity || !this.dedication.length) return;

      // Rasterize the large background lettering once per canvas size.
      const width = Math.max(1, Math.round(w));
      const height = Math.max(1, Math.round(h));
      const layer = this.dedicationLayer ||= document.createElement('canvas');
      if (this.dedicationWidth !== width || this.dedicationHeight !== height) {
        layer.width = this.dedicationWidth = width;
        layer.height = this.dedicationHeight = height;
        const ink = layer.getContext('2d');
        const wash = ink.createLinearGradient(0, 0, width * 0.35, height);
        wash.addColorStop(0, '#d3a0ae');
        wash.addColorStop(0.5, '#c78396');
        wash.addColorStop(1, '#e5b5a7');
        ink.fillStyle = wash;
        ink.textAlign = 'left';
        ink.textBaseline = 'alphabetic';
        const band = height * 0.91 / this.dedication.length;
        this.dedication.forEach((line, i) => {
          if (!line.trim()) return;
          ink.font = (i === 1 ? 'italic ' : '') + 'bold 100px Georgia, "Times New Roman", serif';
          const metrics = ink.measureText(line);
          const left = metrics.actualBoundingBoxLeft || 0;
          const inkWidth = Math.max(1, left + (metrics.actualBoundingBoxRight || metrics.width));
          const ascent = metrics.actualBoundingBoxAscent || 72;
          const inkHeight = ascent + (metrics.actualBoundingBoxDescent || 0);
          const fitX = width * 0.96 / inkWidth;
          const fitY = band * 0.86 / inkHeight;
          const sx = Math.min(fitX, fitY * 1.8);
          const sy = Math.min(fitY, fitX * 1.55);
          const center = height * 0.045 + band * (i + 0.5);
          ink.save();
          ink.translate((width - inkWidth * sx) / 2, center - inkHeight * sy / 2);
          ink.scale(sx, sy);
          ink.fillText(line, left, ascent);
          ink.restore();
        });
      }

      ctx.save();
      ctx.globalAlpha = opacity * (0.17 + pulse * 0.018);
      ctx.drawImage(layer, 0, 0, w, h);
      ctx.restore();
    }
    drawBalloons(time) {
      const { ctx, width: w, height: h } = this;
      const narrow = w < 660;
      const visibility = smooth((this.generation * duration - 1.5) / 3) * smooth(2 - this.zoom);
      if (!visibility) return;
      const { centerY, span } = this.stage();
      for (let i = 0; i < (narrow ? 4 : 8); i++) {
        const side = i % 2 ? 1 : -1;
        const phase = (time / (17 + i * 1.3) + i * 0.381 + 0.16) % 1;
        const sway = Math.sin(time * 0.83 + i * 4);
        const size = Math.min(w * 0.046, h * 0.058) * (0.65 + 0.12 * (i % 4));
        const x = w * 0.5 + side * w * ((narrow ? 0.426 : 0.32 + 0.036 * (i % 4)) + 0.018 * sway);
        const y = h * (1.06 - phase * 1.18);
        const clear = narrow ? smooth((Math.abs(y - centerY) / span - 0.16) * 5) : 1;
        const gold = i % 3 === 1;
        ctx.save();
        ctx.globalAlpha = visibility * clear * (0.48 + 0.12 * (i % 4));
        ctx.translate(x, y);
        ctx.rotate(0.14 * sway);
        ctx.scale(size, size);
        ctx.strokeStyle = '#ffd2bd88';
        ctx.lineWidth = 0.8 / size;
        ctx.beginPath();
        ctx.moveTo(0, 0.9);
        ctx.bezierCurveTo(0.45, 1.8, -0.55, 2.3, -0.26 * sway, 3.2);
        ctx.stroke();
        const foil = ctx.createRadialGradient(-0.48, -0.56, 0.02, -0.1, -0.22, 1.27);
        foil.addColorStop(0, '#fff8ed');
        foil.addColorStop(0.13, gold ? '#ffe1ab' : '#ffaccc');
        foil.addColorStop(0.39, gold ? '#d78c4e' : '#ea3869');
        foil.addColorStop(0.79, gold ? '#782e21' : '#750d38');
        foil.addColorStop(1, gold ? '#ffcb80' : '#ff82a8');
        ctx.fillStyle = foil;
        if (!this.phone) {
          ctx.shadowColor = gold ? '#ffa34b70' : '#ff366b88';
          ctx.shadowBlur = size * 0.8;
        }
        ctx.beginPath();
        ctx.moveTo(0, 0.95);
        ctx.bezierCurveTo(-0.26, 0.64, -1, 0.24, -1, -0.33);
        ctx.bezierCurveTo(-1, -0.97, -0.31, -1.1, 0, -0.59);
        ctx.bezierCurveTo(0.31, -1.1, 1, -0.97, 1, -0.33);
        ctx.bezierCurveTo(1, 0.24, 0.26, 0.64, 0, 0.95);
        ctx.fill();
        ctx.restore();
      }
    }
    draw() {
      const { ctx, width: w, height: h } = this;
      if (!w || !h) return;
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#130e11';
      ctx.fillRect(0, 0, w, h);
      const time = this.motion.matches ? 0 : this.effectTime;
      const pulse = 0.5 + 0.5 * Math.sin(time * 1.65);
      const lightX = w * (0.5 + this.hoverX * 0.03);
      const lightY = this.stage().centerY - h * 0.08;
      const glow = ctx.createRadialGradient(
        lightX,
        lightY,
        0,
        lightX,
        lightY,
        Math.max(1, Math.min(w * 0.77, h * 0.72) * (0.9 + pulse * 0.12)),
      );
      glow.addColorStop(0, '#b92b59bd');
      glow.addColorStop(0.48, '#79133c80');
      glow.addColorStop(1, '#130e1100');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      this.drawDedication(pulse);
      this.drawBalloons(time);
      // Petals drifting at different depths.
      for (let i = 0; i < 18; i++) {
        const phase = i * 2.4 + time * 0.33;
        const x = w * (0.5 + 0.46 * Math.sin(i * 4.1 + 1)) + 14 * Math.cos(phase);
        const y = h * ((i * 0.618 + time / (16 + i)) % 1);
        const r = Math.min(w, h) * (0.016 + 0.009 * (i % 5));
        ctx.globalAlpha = Math.max(0, 1 - this.zoom / 5) * Math.sin((Math.PI * y) / h);
        if (i % 2 || this.generation < 0.65) continue;
        ctx.save();
        ctx.globalAlpha *= (this.generation - 0.65) / 0.35;
        ctx.translate(x, y);
        ctx.rotate(phase * 1.6);
        ctx.scale(r * 0.42, r * 0.35 * Math.cos(phase * 2));
        ctx.fillStyle = '#e75679a8';
        ctx.beginPath();
        ctx.moveTo(-1, 0);
        ctx.bezierCurveTo(-0.3, -0.5, 0.65, -1.4, 1, -0.35);
        ctx.bezierCurveTo(1.2, 0.7, 0.1, 0.95, -1, 0);
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      const seconds = this.generation * duration;
      // Reserve space for the dedication and controls on both tall and wide screens.
      const { centerY, span } = this.stage();
      const baseScale = Math.min(w * 0.298, span * 0.36);
      const offsetY = centerY + baseScale * 0.23 - h * 0.43;
      const scale = baseScale * this.zoom;
      const angle = this.rotation + this.hoverX * 0.45;
      const c = Math.cos(angle),
        s = Math.sin(angle),
        tilt = this.pitch + this.hoverY * 0.22;
      const ct = Math.cos(tilt),
        st = Math.sin(tilt);
      const breathingScale = 1 + Math.sin(time * 0.7) * 0.012;
      const project = (p, result = {}) => {
        // Very subtle petal breathing, disabled in close-ups for easy inspection.
        const breathe = this.zoom <= 3 && !p.green ? breathingScale : 1;
        const px = p.x * breathe,
          pz = p.z * breathe;
        const x = px * c + pz * s,
          z = -px * s + pz * c;
        const y = p.y * ct - z * st,
          depth = p.y * st + z * ct;
        const perspective = 4.5 / (4.5 + depth);
        result.p = p;
        result.depth = depth;
        result.perspective = perspective;
        result.x = x * baseScale * perspective;
        result.y = y * baseScale * perspective + offsetY;
        return result;
      };
      if (this.reveal) {
        const focus = project(this.reveal.focus);
        this.panX = -focus.x * (this.zoom - 1);
        this.panY = -focus.y * (this.zoom - 1);
      }
      const visibleCount = this.visibleWordCount;
      // Shaded petal surfaces give the text flower volume and soft rolled edges.
      // Painter ordering keeps the upright central bud visible between outer petals.
      if (this.zoom < 6) {
        // Adjacent patches share vertices. Project each visible word once per frame.
        // Interpolate only the leading row of each petal or leaf, so its edge
        // advances continuously between word arrivals instead of popping in tiles.
        for (const p of this.points) {
          if (p.revealIndex < visibleCount) p.screen = project(p, p.projection ||= {});
          else if (p.previous) {
            const from = p.previous;
            const t = clamp((seconds - from.arrival) / (p.arrival - from.arrival));
            p.screen = t
              ? project({
                  x: from.x + (p.x - from.x) * t,
                  y: from.y + (p.y - from.y) * t,
                  z: from.z + (p.z - from.z) * t,
                  green: p.green,
                })
              : from.screen;
          } else p.screen = project(p);
        }
        const mesh = this.phone && this.zoom < 1.6 ? this.smallSurfaces : this.surfaces;
        const petals = this._petalPool;
        let petalCount = 0;
        for (let i = 0; i < mesh.length; i++) {
          const surface = mesh[i];
          if (surface.start > seconds) continue;
          const sc = surface.corners;
          const c0 = sc[0].screen,
            c1 = sc[1].screen,
            c2 = sc[2].screen,
            c3 = sc[3].screen;
          let entry = petals[petalCount];
          if (!entry) {
            entry = { surface, corners: [c0, c1, c2, c3], depth: 0 };
            petals[petalCount] = entry;
          } else {
            entry.surface = surface;
            entry.corners[0] = c0;
            entry.corners[1] = c1;
            entry.corners[2] = c2;
            entry.corners[3] = c3;
          }
          entry.depth = (c0.depth + c1.depth + c2.depth + c3.depth) * 0.25;
          petalCount++;
        }
        petals.length = petalCount;
        petals.sort((a, b) => b.depth - a.depth);
        ctx.globalAlpha = Math.min(1, (6 - this.zoom) / 2);
        // A gently bowed stem supports the bloom.
        ctx.strokeStyle = '#628263';
        ctx.lineWidth = Math.max(1.5, scale * 0.028);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let row = 0; row <= 40; row++) {
          const t = 1 - (row / 40) * clamp((seconds - 1.4) / 4.6);
          const point = project({ x: Math.sin(t * 3) * 0.09, y: -0.33 + t * 1.96, z: 0 });
          const x = w * 0.5 + point.x * this.zoom + this.panX;
          const y = h * 0.43 + point.y * this.zoom + this.panY;
          if (row === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        if (visibleCount) ctx.stroke();
        for (const { surface, corners, depth } of petals) {
          const age = seconds - surface.arrival;
          const warmth = (1 - smooth(age / 0.8)) * smooth((duration - seconds) * 2);
          const n = surface.normal;
          const nx = n.x * c + n.z * s;
          const nz = -n.x * s + n.z * c;
          const ny = n.y * ct - nz * st;
          const normalZ = n.y * st + nz * ct;
          const diffuse = Math.abs(nx * -0.45 + ny * -0.65 + normalZ * -0.6);
          const rim = Math.pow(1 - Math.abs(normalZ), 3);
          const highlight = Math.pow(diffuse, 12) * 9;
          const luminance =
            warmth * 20 +
            (surface.green
              ? 14 + diffuse * 19 + rim * 6 + (surface.midrib ? 8 : 0)
              : 11 +
                diffuse * 22 +
                surface.edge * 12 +
                rim * 8 +
                highlight +
                11 * surface.edge ** 8 -
                3 * depth);
          ctx.fillStyle = surface.green
            ? `hsl(${133 + surface.edge * 8},35%,${luminance}%)`
            : `hsl(${338 + surface.edge * 16},${69 + diffuse * 10}%,${luminance}%)`;
          ctx.beginPath();
          corners.forEach((point, index) => {
            const x = w * 0.5 + point.x * this.zoom + this.panX;
            const y = h * 0.43 + point.y * this.zoom + this.panY;
            if (index === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          });
          ctx.closePath();
          ctx.fill();
          // A fine matching seam hides subpixel cracks between neighboring patches.
          ctx.strokeStyle = ctx.fillStyle;
          ctx.lineWidth = 0.55;
          ctx.stroke();
          // Paint dew with its patch so nearer folds can hide the glint.
          if (surface.dew && age >= 0 && Math.abs(normalZ) > 0.25) {
            const x = w * 0.5 + corners[0].x * this.zoom + this.panX;
            const y = h * 0.43 + corners[0].y * this.zoom + this.panY;
            const r = scale * corners[0].perspective * 0.014;
            const drop = ctx.createRadialGradient(x - r * 0.32, y - r * 0.4, 0, x, y, r);
            drop.addColorStop(0, '#fffbea');
            drop.addColorStop(0.28, '#ffffff55');
            drop.addColorStop(0.65, '#43032055');
            drop.addColorStop(1, '#ffd9dabb');
            ctx.fillStyle = drop;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }
      const detail = this.zoom >= 6;
      const projected = this._projected;
      projected.length = 0;
      const stride = this.phone && this.zoom < 1.6 ? 5 : 1;
      for (let i = 0; i < visibleCount; i++) {
        const p = this.growthOrder[i];
        const point = detail ? project(p) : p.screen;
        point.x = w * 0.5 + point.x * this.zoom + this.panX;
        point.y = h * 0.43 + point.y * this.zoom + this.panY;
        // Keep all newly arriving phrases. Thin only the tiny settled lettering.
        if (i % stride && (this.generation === 1 || seconds - p.arrival > 0.52)) continue;
        if (detail) {
          const margin = scale * 0.018 * point.perspective;
          const half = (margin * this.sprites[0][p.word].width) / 68;
          if (point.x < -half || point.x > w + half || point.y < -margin || point.y > h + margin)
            continue;
        }
        projected.push(point);
      }
      projected.sort((a, b) => (detail ? a.depth - b.depth : b.depth - a.depth));
      const occupied = this._occupied;
      occupied.clear();
      for (const point of projected) {
        const p = point.p;
        const sprite = this.sprites[p.green ? 1 : 0][p.word];
        const landing =
          detail || this.generation === 1
            ? 0
            : (1 - smooth((seconds - p.arrival) / 0.52)) * smooth((duration - seconds) * 2);
        const size = Math.max(1.5, scale * 0.018 * point.perspective) + 3 * landing;
        const sw = (size * sprite.width) / sprite.height;
        const box = {
          left: point.x - sw / 2,
          right: point.x + sw / 2,
          top: point.y - size / 2,
          bottom: point.y + size / 2,
        };
        if (box.right < 0 || box.left > w || box.bottom < 0 || box.top > h) continue;
        if (detail) {
          // Keep front-facing words legible instead of drawing rear petals over them.
          const keys = [];
          let overlaps = false;
          for (
            let x = Math.floor(Math.max(0, box.left - 3) / 100);
            x <= Math.floor(Math.min(w, box.right + 3) / 100);
            x++
          ) {
            for (
              let y = Math.floor(Math.max(0, box.top - 3) / 100);
              y <= Math.floor(Math.min(h, box.bottom + 3) / 100);
              y++
            ) {
              const key = `${x},${y}`;
              keys.push(key);
              if (
                (occupied.get(key) || []).some(
                  (other) =>
                    box.left < other.right + 3 &&
                    box.right > other.left - 3 &&
                    box.top < other.bottom + 3 &&
                    box.bottom > other.top - 3,
                )
              )
                overlaps = true;
            }
          }
          if (overlaps) continue;
          for (const key of keys) {
            if (!occupied.has(key)) occupied.set(key, []);
            occupied.get(key).push(box);
          }
          // Native text is rasterized at the current scale, never enlarged from a bitmap.
          ctx.globalAlpha = 0.96;
          ctx.fillStyle = p.green ? '#b9ddbe' : '#ffd0e1';
          ctx.font = `${(size * 22) / 34}px Georgia, serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(words[p.word], point.x, point.y);
        } else {
          ctx.globalAlpha = Math.min(
            0.94,
            (0.055 + p.light * 0.12 + landing * 0.55) * (1 - point.depth * 0.15),
          );
          ctx.drawImage(sprite, box.left, box.top, sw, size);
        }
      }
      ctx.globalAlpha = 1;
      if (this.generation < 1 && this.zoom < 4 && !this.motion.matches) {
        this.drawEnergy(project);
      }
    }
    stage() {
      const { width: w, height: h } = this;
      const top = Math.min(h * 0.19, w <= 600 ? 112 : 140);
      const bottom = Math.min(h * 0.34, w <= 600 ? 214 : 160);
      const span = h - top - bottom;
      return { centerY: top + span / 2, span };
    }
    drawEnergy(project) {
      const { ctx, width: w, zoom } = this;
      const { centerY, span } = this.stage();
      const seconds = this.generation * duration;
      const strength =
        clamp(4 - zoom) * smooth(seconds / 0.65) * smooth((duration - seconds) / 0.55);
      if (strength <= 0) return;
      const radius = Math.min(w * 0.412, span * 0.44);
      const pulse = 1 + 0.035 * Math.sin(seconds * 5);
      const occupied = [];
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const { point, side, index } of this.flights) {
        const left = point.arrival - seconds;
        if (left <= 0 || left > 2.65) continue;
        const target = project(point);
        const x = w * 0.5 + this.panX + target.x * zoom;
        const y = this.height * 0.43 + this.panY + target.y * zoom;
        let sx,
          sy,
          size,
          opacity = strength;
        // Two waves drift in from opposite sides, easing into the moving 3D surface.
        const u = left / 2.65;
        const t = smooth(u * 1.9);
        const bend = Math.sin(u * Math.PI);
        const phase = seconds * 0.83 + side * 0.8 + u * 4.8;
        const reach = Math.min(w * 0.41, span * 1.15);
        sx = x + (w * 0.5 + side * reach * (0.46 + 0.54 * u) - x) * t;
        sy = y + (centerY - y) * t + span * 0.36 * bend * Math.sin(phase);
        size = 4 + Math.min(17, radius * 0.08) * smooth(u * 3);
        opacity *= smooth((1 - u) * 5) * (0.76 + 0.24 * Math.cos(phase));
        const text = words[point.word];
        const em = (this.sprites[0][point.word].width - 8) / 22;
        size = Math.min(size, (w * 0.26) / em);
        const half = (size * em) / 2;
        opacity *= smooth((Math.min(sx, w - sx) - half) / 14);
        // Fade smoothly at crossings instead of switching whole words on and off.
        for (const b of occupied) {
          const gap = Math.max(
            Math.abs(sx - b.x) / (half + b.half + 2),
            Math.abs(sy - b.y) / ((size + b.size) * 0.55),
          );
          opacity *= smooth((gap - 0.8) / 0.35);
          if (opacity < 0.025) break;
        }
        if (opacity < 0.025) continue;
        occupied.push({ x: sx, y: sy, half, size });
        const gold = index % 5 === 0;
        ctx.font = size + 'px Georgia, serif';
        ctx.globalAlpha = opacity;
        ctx.fillStyle = gold ? '#fff2cb' : '#ffe2ef';
        ctx.shadowColor = gold ? '#ffac38' : '#ff3985';
        ctx.save();
        ctx.translate(sx, sy);
        if (this.phone) {
          ctx.shadowBlur = Math.min(6, Math.max(1, size * 0.45));
          ctx.fillText(text, 0, 0);
        } else {
          ctx.shadowBlur = size * 0.9;
          ctx.fillText(text, 0, 0);
          ctx.shadowBlur = size * 0.28;
          ctx.fillText(text, 0, 0);
        }
        ctx.restore();
      }
      ctx.restore();
    }
    setZoom(value, anchor) {
      if (!Number.isFinite(value)) return;
      const wasRevealing = Boolean(this.reveal);
      this.reveal = null;
      const next = Math.max(this.minZoom, Math.min(this.maxZoom, value));
      const ratio = next / this.zoom;
      const x = Number.isFinite(anchor?.x) ? anchor.x : this.width * 0.5;
      const y = Number.isFinite(anchor?.y) ? anchor.y : this.height * 0.25;
      this.panX = x - this.width * 0.5 - (x - this.width * 0.5 - this.panX) * ratio;
      this.panY = y - this.height * 0.43 - (y - this.height * 0.43 - this.panY) * ratio;
      this.zoom = next;
      if (wasRevealing) this.onRevealEnd?.();
      this.draw();
      this.onStateChange?.();
    }
    resetView() {
      this.reveal = null;
      this.zoom = 1;
      this.panX = this.panY = 0;
      this.hoverX = this.hoverY = this.targetHoverX = this.targetHoverY = 0;
      this.rotation = -0.35;
      this.pitch = 0.65;
      this.draw();
      this.onStateChange?.();
    }
    get visibleWordCount() {
      if (this.generation === 1) return this.count;
      const seconds = this.generation * 20;
      let low = 0,
        high = this.count;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (this.growthOrder[mid].arrival <= seconds) low = mid + 1;
        else high = mid;
      }
      return low;
    }
    startGeneration() {
      this.generation = this.motion.matches ? 1 : 0;
      this.generationElapsed = this.motion.matches ? null : 0;
      if (!this.motion.matches) this.paused = false;
      this.lastTime = performance.now();
      this.draw();
      this.schedule();
      this.onStateChange?.();
    }
    toggle() {
      this.paused = !this.paused;
      // Finish a reveal when pausing, so the full rose remains visible.
      if (this.paused && this.reveal) {
        this.finishReveal();
        this.draw();
      }
      this.lastTime = null;
      this.schedule();
      this.onStateChange?.();
    }
    finishReveal() {
      this.reveal = null;
      this.zoom = 1;
      this.panX = this.panY = 0;
      this.onRevealEnd?.();
    }
    replay({ duration = 30000, startZoom = 64 } = {}) {
      this.rotation = -0.35;
      if (this.motion.matches) {
        this.finishReveal();
        this.draw();
        this.onStateChange?.();
        return;
      }
      // Start on a real English phrase on a front petal, not empty space.
      const focus = this.points
        .filter((p) => !p.green && p.phrase === 0)
        .sort(
          (a, b) =>
            Math.abs(a.x) +
            Math.abs(a.y + 0.9) +
            a.z * 0.3 -
            (Math.abs(b.x) + Math.abs(b.y + 0.9) + b.z * 0.3),
        )[0];
      this.paused = false;
      this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, startZoom));
      this.reveal = { elapsed: 0, duration, startZoom: this.zoom, focus };
      this.lastTime = performance.now();
      this.draw();
      this.schedule();
      this.onStateChange?.();
    }
    async download(name) {
      this.draw();
      const output = document.createElement('canvas');
      output.width = this.canvas.width;
      output.height = this.canvas.height;
      const ctx = output.getContext('2d');
      ctx.drawImage(this.canvas, 0, 0);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#e9a0b5';
      ctx.font = `italic ${Math.round(output.width * 0.04)}px Georgia`;
      ctx.fillText(`A little magic for ${name}`, output.width / 2, output.height * 0.91);
      const blob = await new Promise((resolve) => output.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Image could not be created');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'a-rose-for-you.png';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }
  }
  window.TextRose = TextRose;
})();
