/* A rotating rose built from multilingual text on sampled 3D petal surfaces.
   No WebGL, network requests, dependencies, or external image assets. */
(() => {
  'use strict';
  const phrases = [
    ['English', 'I love you'], ['Hindi', 'मुझे तुमसे प्यार है'],
    ['Bengali', 'আমি তোমাকে ভালোবাসি'], ['French', 'Je t’aime'],
    ['Spanish', 'Te amo'], ['Italian', 'Ti amo'],
    ['Portuguese', 'Eu te amo'], ['German', 'Ich liebe dich'],
    ['Japanese', '愛してる'], ['Korean', '사랑해'],
    ['Chinese', '我爱你'], ['Arabic', 'أحبك'],
    ['Turkish', 'Seni seviyorum'], ['Indonesian', 'Aku cinta kamu'],
    ['Dutch', 'Ik hou van jou'], ['Swahili', 'Nakupenda']
  ];
  const words = phrases.map(([, text]) => text);
  const duration = 20;
  const clamp = n => Math.max(0, Math.min(1, n));
  const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n));
  // One half of the opening heart, from its tip to the dip between the lobes.
  const heart = [[0,.96],[.16,.82],[.31,.7],[.45,.58],[.59,.45],
    [.73,.3],[.85,.14],[.94,-.03],[.99,-.21],[1,-.39],[.96,-.57],
    [.87,-.72],[.73,-.82],[.55,-.86],[.37,-.84],[.21,-.76],[.09,-.63],[0,-.49]];
  class TextRose {
    static get translations() { return phrases; }
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false });
      if (!this.ctx) throw new Error('Canvas is unavailable');
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      this.paused = this.motion.matches;
      this.rotation = -.35;
      this.zoom = 1;
      this.minZoom = .6;
      this.maxZoom = 240;
      this.pitch = .65;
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
      this.makeGeometry();
      this.makeFlights();
      this.makeSprites();
      this.resize = this.resize.bind(this);
      this.tick = this.tick.bind(this);
      this.observer = new ResizeObserver(this.resize);
      this.observer.observe(canvas);
      this.intersection = new IntersectionObserver(entries => {
        this.visible = entries[0].isIntersecting;
        this.lastTime = null;
        this.schedule();
      });
      this.intersection.observe(canvas);
      this.visibilityHandler = () => { this.lastTime = null; this.schedule(); };
      document.addEventListener('visibilitychange', this.visibilityHandler);
      this.motionHandler = () => {
        if (this.motion.matches) {
          this.paused = true;
          if (this.reveal) this.finishReveal();
          this.generation = 1; this.generationElapsed = null;
        }
        this.draw(); this.schedule(); this.onStateChange?.();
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
      canvas.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        canvas.setPointerCapture(e.pointerId);
      });
      canvas.addEventListener('pointermove', e => {
        const previous = pointers.get(e.pointerId);
        if (!previous) {
          if (e.pointerType === 'touch' || this.motion.matches || this.zoom > 3) return;
          const box = canvas.getBoundingClientRect();
          this.targetHoverX = Math.max(-1, Math.min(1, (e.clientX - box.left) / Math.max(1, box.width) * 2 - 1));
          this.targetHoverY = Math.max(-1, Math.min(1, (e.clientY - box.top) / Math.max(1, box.height) * 2 - 1));
          if (this.paused) {
            this.hoverX = this.targetHoverX; this.hoverY = this.targetHoverY;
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
          if (before > 0) this.setZoom(this.zoom * distance() / before, {
            x: center.x - box.left, y: center.y - box.top
          });
          else this.draw();
        } else if (pointers.size === 1) {
          if (!e.shiftKey && this.interactionMode === 'move') {
            this.panX += e.clientX - previous.x;
            this.panY += e.clientY - previous.y;
          } else {
            this.rotation += (e.clientX - previous.x) * .009;
            this.pitch += (e.clientY - previous.y) * .009;
          }
          this.draw();
        }
      });
      canvas.addEventListener('pointerleave', () => {
        this.targetHoverX = this.targetHoverY = 0;
        if (this.paused) { this.hoverX = this.hoverY = 0; this.draw(); }
      });
      const endDrag = e => { pointers.delete(e.pointerId); };
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);
      canvas.addEventListener('lostpointercapture', endDrag);
      canvas.addEventListener('dblclick', () => this.resetView());
      canvas.addEventListener('wheel', e => {
        e.preventDefault();
        const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.height : 1;
        const delta = Math.max(-100, Math.min(100, e.deltaY * unit));
        const box = canvas.getBoundingClientRect();
        this.setZoom(this.zoom * Math.exp(-delta * .0025), {
          x: e.clientX - box.left, y: e.clientY - box.top
        });
      }, { passive: false });
      canvas.addEventListener('keydown', e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
          e.preventDefault();
          if (!e.shiftKey && this.interactionMode === 'move') {
            this.panX += e.key === 'ArrowLeft' ? 40 : e.key === 'ArrowRight' ? -40 : 0;
            this.panY += e.key === 'ArrowUp' ? 40 : e.key === 'ArrowDown' ? -40 : 0;
          } else {
            this.rotation += e.key === 'ArrowLeft' ? -.15 : e.key === 'ArrowRight' ? .15 : 0;
            this.pitch += e.key === 'ArrowUp' ? -.15 : e.key === 'ArrowDown' ? .15 : 0;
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
          const angle = petal * Math.PI * 2 / petals + ring * 2.399;
          const asymmetry = Math.sin(petal * 12.71 + ring * 8.3);
          const grid = [];
          for (let row = 0; row < 16; row++) {
            const v = row / 15;
            const line = [];
            for (let col = 0; col < 9; col++) {
              const u = (col / 8 - .5) * 2;
              const theta = angle + u * (.42 + .13 * Math.sin(v * Math.PI) - .095*v**6)
                + v * (.38 - ring * .045) + asymmetry * .07 * v;
              const fold = Math.sin(u * 5 + angle * 3);
              const radius = .042 + (.023 + ring * .055) * (1 - (1-v) ** 4) + v * (.10 + ring * .145)
                + Math.sin(v * Math.PI) * .12 - u * u * .045 * v
                + v ** 5 * (.018 * fold + .03 * u + .01 * ring - .18 * u**4);
              const lip = Math.pow(v, 5);
              const y = -.32 - v * (1.02 - ring * .012)
                + lip * (.035 + ring * .057) + u * u * (.13 * v - .1 * lip)
                + Math.sin(theta * 3 + ring) * .025 * lip + asymmetry * .045 * v
                + lip * (.025 * fold + .028 * Math.exp(-u * u * 28));
              const point = { x: radius * Math.cos(theta), y,
                z: radius * Math.sin(theta), green: false,
                // Build a solid centre first. Each successive whorl wraps around it.
                arrival: 6 + ring*1.5 + petal/(petals-1)*1.7 + v*4.45 + u*u*.35,
                previous: row ? grid[row-1][col] : null,
                light: .35 + v * .6, phrase: seed++ % phrases.length };
              line.push(point); this.points.push(point);
            }
            grid.push(line);
          }
          for (let row = 0; row < 15; row++) {
            for (let col = 0; col < 8; col++) {
              const corners = [grid[row][col], grid[row + 1][col], grid[row + 1][col + 1], grid[row][col + 1]];
              this.surfaces.push({ corners, ring, edge: row / 14,
                dew: ring >= 2 && petal % 3 === 1 && row === 12 && col === 3,
                angle: angle + (col / 8 - .5) * .8, green: false });
            }
          }
        }
      }
      // Slender, gently curved stem.
      for (let row = 0; row < 125; row++) {
        const t = row / 124;
        for (let col = 0; col < 5; col++) {
          const theta = col / 5 * Math.PI * 2;
          this.add(Math.sin(t * 3) * .09 + Math.cos(theta) * .024, -.33 + t * 1.96,
            Math.sin(theta) * .024, true, .4 + col / 10, seed++, 1.4 + (1-t)*4.6);
        }
      }
      // Two tapered leaves, curved outwards from the stem.
      for (const side of [-1, 1]) {
        for (let row = 0; row < 34; row++) {
          const t = row / 33;
          for (let col = 0; col < 13; col++) {
            const u = (col / 12 - .5) * 2;
            const width = Math.sin(t * Math.PI) * .25;
            const arch = Math.sin(t * Math.PI);
            this.add(.08 + side * t * .8, .65 + (side === 1 ? .25 : 0) - t * .48
                - arch*.07 + (u*.28 + Math.abs(u)*.32)*width,
              u * width + side * (arch*.13 + t*.27), true, .45 + (1 - Math.abs(u)) * .5, seed++, (side === 1 ? 3.15 : 3.75) + t*2.1 + u*u*.23);
            if (row) this.points[this.points.length-1].previous = this.points[this.points.length-14];
          }
        }
      }
      // Leaf surfaces follow the same sampled geometry as their text.
      const leafStart = this.points.length - 2 * 34 * 13;
      for (let leaf = 0; leaf < 2; leaf++) {
        for (let row = 0; row < 33; row++) {
          for (let col = 0; col < 12; col++) {
            const offset = leafStart + leaf * 34 * 13 + row * 13 + col;
            this.surfaces.push({ corners: [this.points[offset], this.points[offset + 13],
              this.points[offset + 14], this.points[offset + 1]], green: true,
              ring: 0, edge: col / 12, midrib: col === 6, angle: leaf * Math.PI });
          }
        }
      }
      // Merge neighboring rows at phone scale, keeping the curved lip in full detail.
      this.smallSurfaces = [];
      for (let i = 0; i < this.surfaces.length;) {
        const cols = this.surfaces[i].green ? 12 : 8;
        const rows = this.surfaces[i].green ? 33 : 15;
        for (let row = 0; row < rows;) {
          const step = row < rows - 3 ? 2 : 1;
          for (let col = 0; col < cols; col++) {
            const first = this.surfaces[i + col];
            const last = this.surfaces[i + col + (step-1)*cols];
            this.smallSurfaces.push({...first, corners:[first.corners[0], last.corners[1],
              last.corners[2], first.corners[3]]});
          }
          row += step;
          i += step * cols;
        }
      }
      // Precompute surface normals for directional lighting from any camera angle.
      this.surfaces.concat(this.smallSurfaces).forEach(surface => {
        const [a,b,,d] = surface.corners;
        const u = { x:b.x-a.x, y:b.y-a.y, z:b.z-a.z };
        const v = { x:d.x-a.x, y:d.y-a.y, z:d.z-a.z };
        const n = { x:u.y*v.z-u.z*v.y, y:u.z*v.x-u.x*v.z, z:u.x*v.y-u.y*v.x };
        const length = Math.hypot(n.x,n.y,n.z) || 1;
        surface.arrival = Math.max(...surface.corners.map(p => p.arrival));
        surface.start = Math.min(...surface.corners.map(p => p.arrival));
        surface.normal = { x:n.x/length, y:n.y/length, z:n.z/length };
      });
      this.growthOrder = this.points.slice().sort((a,b) => a.arrival - b.arrival || b.y - a.y);
      this.growthOrder.forEach((point,index) => {
        point.revealIndex = index;
        point.word = index % words.length;
      });
      this.count = this.points.length;
      this.languages = phrases.length;
    }
    makeFlights() {
      // Sample by time so the streams stay evenly spaced as petal density changes.
      this.flights = [];
      const half = heart.length - 1;
      let cursor = 0;
      for (let i = 0; ; i++) {
        const opening = i < half * 2;
        const at = opening ? 1.4 + i * .1 : 4.8 + (i - half*2) / 16;
        if (at > duration || cursor >= this.count) break;
        while (cursor < this.count - 1 && this.growthOrder[cursor].arrival < at) cursor++;
        const point = this.growthOrder[cursor++];
        // The incoming word and the lettering at its destination are identical.
        point.word = i % words.length;
        const side = i % 2 ? -1 : 1;
        const slot = opening ? heart[Math.ceil(i/2)] : null;
        if (opening && i && Math.ceil(i/2) % 2 !== 0) continue;
        if (opening && i) point.word = (Math.floor((i+1)/4)*2 - (i%2)) % words.length;
        this.flights.push({point, side, slot, index:i});
      }
    }
    makeSprites() {
      this.sprites = [false, true].map(green => words.map(phrase => {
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
      }));
    }
    resize() {
      const box = this.canvas.getBoundingClientRect();
      const previousWidth = this.width || box.width;
      const previousHeight = this.height || box.height;
      this.panX *= box.width / Math.max(1, previousWidth);
      this.panY *= box.height / Math.max(1, previousHeight);
      this.width = box.width; this.height = box.height;
      this.phone = box.width <= 500 || (box.width <= 940 && window.matchMedia?.('(pointer: coarse)').matches);
      const dpr = Math.min(devicePixelRatio || 1, this.phone ? 1.5 : 2);
      this.canvas.width = Math.round(box.width * dpr);
      this.canvas.height = Math.round(box.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.draw();
    }
    schedule() {
      if (!this.frame && !this.paused && this.visible && !document.hidden) this.frame = requestAnimationFrame(this.tick);
    }
    tick(time) {
      this.frame = 0;
      if (this.paused || !this.visible || document.hidden) { this.lastTime = null; return; }
      const elapsed = this.lastTime == null ? 0 : Math.max(0, time - this.lastTime);
      // Keep elapsed time intact across skipped frames, including the final reveal.
      if (this.phone && this.lastTime != null && elapsed < 32 &&
          (this.generationElapsed === null || this.generationElapsed + elapsed < duration * 1000)) {
        this.schedule();
        return;
      }
      const delta = this.lastTime == null ? 16 : Math.min(elapsed, 40);
      this.lastTime = time;
      if (!this.motion.matches) this.effectTime += delta / 1000;
      if (this.generationElapsed !== null) {
        this.generationElapsed += elapsed;
        this.generation = Math.min(1, this.generationElapsed / (duration * 1000));
        if (this.generation === 1) this.generationElapsed = null;
      }
      const ease = 1 - Math.exp(-Math.max(1, delta) / 120);
      this.hoverX += (this.targetHoverX - this.hoverX) * ease;
      this.hoverY += (this.targetHoverY - this.hoverY) * ease;
      this.rotation += delta * .00009 / Math.max(1, this.zoom * this.zoom);
      if (this.reveal) {
        this.reveal.elapsed += elapsed;
        const t = Math.min(this.reveal.elapsed / this.reveal.duration, 1);
        // Hold the readable close-up, pull back gently, then hold the full flower.
        const progress = Math.max(0, Math.min(1, (t - .1) / .8));
        const eased = progress * progress * (3 - 2 * progress);
        this.zoom = Math.exp(Math.log(this.reveal.startZoom) * (1 - eased));
        if (t === 1) this.finishReveal();
        this.onStateChange?.();
      }
      this.draw();
      this.schedule();
    }
    drawDedication(pulse) {
      const {ctx, width:w} = this;
      const {centerY, span} = this.stage();
      const opacity = smooth((this.generation * duration - 1.5) / 2) * smooth(3 - this.zoom);
      if (!opacity) return;
      const lines = ['I', 'love you', 'Kumkum'];
      const size = Math.min(w * .114, span * .105);
      ctx.save();
      ctx.font = 'italic ' + size + 'px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = opacity * (.16 + pulse * .02);
      ctx.fillStyle = '#e4a1b6';
      ctx.shadowColor = '#bb426640';
      ctx.shadowBlur = size * .12;
      lines.forEach((line, i) => {
        ctx.fillText(line, w / 2, centerY + span * .32 + (i - 1) * size * 1.08, w * .9);
      });
      ctx.restore();
    }
    drawBalloons(time) {
      const {ctx, width:w, height:h} = this;
      const narrow = w < 660;
      const visibility = smooth((this.generation * duration - 1.5) / 3) * smooth(2 - this.zoom);
      if (!visibility) return;
      const {centerY, span} = this.stage();
      for (let i = 0; i < (narrow ? 4 : 8); i++) {
        const side = i % 2 ? 1 : -1;
        const phase = (time / (17 + i * 1.3) + i * .381 + .16) % 1;
        const sway = Math.sin(time * .83 + i * 4);
        const size = Math.min(w * .046, h * .058) * (.65 + .12 * (i % 4));
        const x = w * .5 + side * w * ((narrow ? .426 : .32 + .036*(i%4)) + .018*sway);
        const y = h * (1.06 - phase * 1.18);
        const clear = narrow ? smooth((Math.abs(y-centerY) / span - .16) * 5) : 1;
        const gold = i % 3 === 1;
        ctx.save();
        ctx.globalAlpha = visibility * clear * (.48 + .12*(i%4));
        ctx.translate(x,y);
        ctx.rotate(.14*sway);
        ctx.scale(size,size);
        ctx.strokeStyle = '#ffd2bd88';
        ctx.lineWidth = .8 / size;
        ctx.beginPath(); ctx.moveTo(0,.9);
        ctx.bezierCurveTo(.45,1.8,-.55,2.3,-.26*sway,3.2); ctx.stroke();
        const foil = ctx.createRadialGradient(-.48,-.56,.02,-.1,-.22,1.27);
        foil.addColorStop(0,'#fff8ed');
        foil.addColorStop(.13,gold ? '#ffe1ab' : '#ffaccc');
        foil.addColorStop(.39,gold ? '#d78c4e' : '#ea3869');
        foil.addColorStop(.79,gold ? '#782e21' : '#750d38');
        foil.addColorStop(1,gold ? '#ffcb80' : '#ff82a8');
        ctx.fillStyle = foil;
        ctx.shadowColor = gold ? '#ffa34b70' : '#ff366b88';
        ctx.shadowBlur = size * .8;
        ctx.beginPath(); ctx.moveTo(0,.95);
        ctx.bezierCurveTo(-.26,.64,-1,.24,-1,-.33);
        ctx.bezierCurveTo(-1,-.97,-.31,-1.1,0,-.59);
        ctx.bezierCurveTo(.31,-1.1,1,-.97,1,-.33);
        ctx.bezierCurveTo(1,.24,.26,.64,0,.95);
        ctx.fill(); ctx.restore();
      }
    }
    draw() {
      const {ctx, width:w, height:h} = this;
      if (!w || !h) return;
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#130e11'; ctx.fillRect(0, 0, w, h);
      const time = this.motion.matches ? 0 : this.effectTime;
      const pulse = .5 + .5 * Math.sin(time * 1.65);
      const lightX = w * (.5 + this.hoverX * .03);
      const lightY = this.stage().centerY - h * .08;
      const glow = ctx.createRadialGradient(lightX, lightY, 0, lightX, lightY,
        Math.max(1, Math.min(w * .77, h * .72) * (.9 + pulse * .12)));
      glow.addColorStop(0, '#b92b59bd'); glow.addColorStop(.48, '#79133c80'); glow.addColorStop(1, '#130e1100');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
      this.drawDedication(pulse);
      this.drawBalloons(time);
      // Petals drifting at different depths.
      for (let i = 0; i < 18; i++) {
        const phase = i * 2.4 + time * .33;
        const x = w * (.5 + .46 * Math.sin(i * 4.1 + 1)) + 14 * Math.cos(phase);
        const y = h * ((i * .618 + time / (16 + i)) % 1);
        const r = Math.min(w, h) * (.016 + .009 * (i % 5));
        ctx.globalAlpha = Math.max(0, 1 - this.zoom / 5) * Math.sin(Math.PI * y / h);
        if (i % 2 || this.generation < .65) continue;
        ctx.save();
        ctx.globalAlpha *= (this.generation - .65) / .35;
        ctx.translate(x, y);
        ctx.rotate(phase * 1.6);
        ctx.scale(r * .42, r * .35 * Math.cos(phase * 2));
        ctx.fillStyle = '#e75679a8';
        ctx.beginPath(); ctx.moveTo(-1, 0);
        ctx.bezierCurveTo(-.3, -.5, .65, -1.4, 1, -.35);
        ctx.bezierCurveTo(1.2, .7, .1, .95, -1, 0);
        ctx.fill(); ctx.restore();
      }
      ctx.globalAlpha = 1;
      const seconds = this.generation * duration;
      // Reserve space for the dedication and controls on both tall and wide screens.
      const {centerY, span} = this.stage();
      const baseScale = Math.min(w * .298, span * .36);
      const offsetY = centerY + baseScale * .23 - h * .43;
      const scale = baseScale * this.zoom;
      const angle = this.rotation + this.hoverX * .45;
      const c = Math.cos(angle), s = Math.sin(angle), tilt = this.pitch + this.hoverY * .22;
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      const project = p => {
        // Very subtle petal breathing, disabled in close-ups for easy inspection.
        const breathe = this.zoom <= 3 && !p.green ? 1 + Math.sin(time * .7) * .012 : 1;
        const px = p.x * breathe, pz = p.z * breathe;
        const x = px * c + pz * s, z = -px * s + pz * c;
        const y = p.y * ct - z * st, depth = p.y * st + z * ct;
        const perspective = 4.5 / (4.5 + depth);
        return { p, depth, perspective, x: x * baseScale * perspective, y: y * baseScale * perspective + offsetY };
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
          if (p.revealIndex < visibleCount) p.screen = project(p);
          else if (p.previous) {
            const from = p.previous;
            const t = clamp((seconds - from.arrival) / (p.arrival - from.arrival));
            p.screen = t ? project({x:from.x+(p.x-from.x)*t, y:from.y+(p.y-from.y)*t,
              z:from.z+(p.z-from.z)*t, green:p.green}) : from.screen;
          } else p.screen = project(p);
        }
        const mesh = this.phone && this.zoom < 1.6 ? this.smallSurfaces : this.surfaces;
        const petals = mesh.filter(surface => surface.start <= seconds).map(surface => {
          const corners = surface.corners.map(p => p.screen);
          return { surface, corners, depth: corners.reduce((sum, p) => sum + p.depth, 0) / 4 };
        }).sort((a, b) => b.depth - a.depth);
        ctx.globalAlpha = Math.min(1, (6 - this.zoom) / 2);
        // A gently bowed stem supports the bloom.
        ctx.strokeStyle = '#628263';
        ctx.lineWidth = Math.max(1.5, scale * .028);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let row = 0; row <= 40; row++) {
          const t = 1 - row / 40 * clamp((seconds - 1.4) / 4.6);
          const point = project({ x: Math.sin(t * 3) * .09, y: -.33 + t * 1.96, z: 0 });
          const x = w * .5 + point.x * this.zoom + this.panX;
          const y = h * .43 + point.y * this.zoom + this.panY;
          if (row === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        if (visibleCount) ctx.stroke();
        for (const { surface, corners, depth } of petals) {
          const age = seconds - surface.arrival;
          const warmth = (1 - smooth(age / .8)) * smooth((duration-seconds)*2);
          const n = surface.normal;
          const nx = n.x * c + n.z * s;
          const nz = -n.x * s + n.z * c;
          const ny = n.y * ct - nz * st;
          const normalZ = n.y * st + nz * ct;
          const diffuse = Math.abs(nx * -.45 + ny * -.65 + normalZ * -.6);
          const rim = Math.pow(1 - Math.abs(normalZ), 3);
          const highlight = Math.pow(diffuse, 12) * 9;
          const luminance = warmth * 20 + (surface.green ? 14 + diffuse * 19 + rim * 6 + (surface.midrib ? 8 : 0)
            : 11 + diffuse * 22 + surface.edge * 12 + rim * 8 + highlight
              + 11 * surface.edge ** 8 - 3 * depth);
          ctx.fillStyle = surface.green
            ? `hsl(${133 + surface.edge * 8},35%,${luminance}%)`
            : `hsl(${338 + surface.edge * 16},${69 + diffuse * 10}%,${luminance}%)`;
          ctx.beginPath();
          corners.forEach((point, index) => {
            const x = w * .5 + point.x * this.zoom + this.panX;
            const y = h * .43 + point.y * this.zoom + this.panY;
            if (index === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
          });
          ctx.closePath(); ctx.fill();
          // A fine matching seam hides subpixel cracks between neighboring patches.
          ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = .55; ctx.stroke();
          // Paint dew with its patch so nearer folds can hide the glint.
          if (surface.dew && age >= 0 && Math.abs(normalZ) > .25) {
            const x = w * .5 + corners[0].x * this.zoom + this.panX;
            const y = h * .43 + corners[0].y * this.zoom + this.panY;
            const r = scale * corners[0].perspective * .014;
            const drop = ctx.createRadialGradient(x-r*.32, y-r*.4, 0, x, y, r);
            drop.addColorStop(0, '#fffbea');
            drop.addColorStop(.28, '#ffffff55');
            drop.addColorStop(.65, '#43032055');
            drop.addColorStop(1, '#ffd9dabb');
            ctx.fillStyle = drop;
            ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
      }
      const detail = this.zoom >= 6;
      const projected = [];
      const stride = this.phone && this.zoom < 1.6 ? 5 : 1;
      for (let i = 0; i < visibleCount; i++) {
        const p = this.growthOrder[i];
        const point = detail ? project(p) : p.screen;
        point.x = w * .5 + point.x * this.zoom + this.panX;
        point.y = h * .43 + point.y * this.zoom + this.panY;
        // Keep all newly arriving phrases. Thin only the tiny settled lettering.
        if (i % stride && (this.generation === 1 || seconds - p.arrival > .52)) continue;
        if (detail) {
          const margin = scale * .018 * point.perspective;
          const half = margin * this.sprites[0][p.word].width / 68;
          if (point.x < -half || point.x > w+half || point.y < -margin || point.y > h+margin) continue;
        }
        projected.push(point);
      }
      projected.sort((a,b) => detail ? a.depth - b.depth : b.depth - a.depth);
      const occupied = new Map();
      for (const point of projected) {
        const p = point.p;
        const sprite = this.sprites[p.green ? 1 : 0][p.word];
        const landing = detail || this.generation === 1 ? 0 :
          (1 - smooth((seconds - p.arrival) / .52)) * smooth((duration-seconds)*2);
        const size = Math.max(1.5, scale * .018 * point.perspective) + 3 * landing;
        const sw = size * sprite.width / sprite.height;
        const box = { left: point.x - sw / 2, right: point.x + sw / 2,
          top: point.y - size / 2, bottom: point.y + size / 2 };
        if (box.right < 0 || box.left > w || box.bottom < 0 || box.top > h) continue;
        if (detail) {
          // Keep front-facing words legible instead of drawing rear petals over them.
          const keys = [];
          let overlaps = false;
          for (let x = Math.floor(Math.max(0, box.left - 3) / 100); x <= Math.floor(Math.min(w, box.right + 3) / 100); x++) {
            for (let y = Math.floor(Math.max(0, box.top - 3) / 100); y <= Math.floor(Math.min(h, box.bottom + 3) / 100); y++) {
              const key = `${x},${y}`; keys.push(key);
              if ((occupied.get(key) || []).some(other => box.left < other.right + 3 && box.right > other.left - 3 && box.top < other.bottom + 3 && box.bottom > other.top - 3)) overlaps = true;
            }
          }
          if (overlaps) continue;
          for (const key of keys) {
            if (!occupied.has(key)) occupied.set(key, []);
            occupied.get(key).push(box);
          }
          // Native text is rasterized at the current scale, never enlarged from a bitmap.
          ctx.globalAlpha = .96;
          ctx.fillStyle = p.green ? '#b9ddbe' : '#ffd0e1';
          ctx.font = `${size * 22 / 34}px Georgia, serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(words[p.word], point.x, point.y);
        } else {
          ctx.globalAlpha = Math.min(.94, (.055 + p.light * .12 + landing * .55) * (1 - point.depth * .15));
          ctx.drawImage(sprite, box.left, box.top, sw, size);
        }
      }
      ctx.globalAlpha = 1;
      if (this.generation < 1 && this.zoom < 4 && !this.motion.matches) {
        this.drawEnergy(project);
      }
    }
    stage() {
      const {width:w, height:h} = this;
      const top = Math.min(h * .19, w <= 600 ? 112 : 140);
      const bottom = Math.min(h * .34, w <= 600 ? 214 : 160);
      const span = h - top - bottom;
      return {centerY: top + span / 2, span};
    }
    drawEnergy(project) {
      const {ctx, width:w, zoom} = this;
      const {centerY, span} = this.stage();
      const seconds = this.generation * duration;
      const strength = clamp(4 - zoom) * smooth(seconds / .65) * smooth((duration - seconds) / .55);
      if (strength <= 0) return;
      const radius = Math.min(w * .412, span * .44);
      const pulse = 1 + .035 * Math.sin(seconds * 5);
      const occupied = [];
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const {point, side, slot, index} of this.flights) {
        const left = point.arrival - seconds;
        if (left <= 0 || (!slot && left > 2.65)) continue;
        const target = project(point);
        const x = w * .5 + this.panX + target.x * zoom;
        const y = this.height * .43 + this.panY + target.y * zoom;
        let sx, sy, size, opacity = strength;
        if (slot) {
          // Peel paired words away from the tip of the heart up to its crown.
          const t = smooth(left / Math.min(1.55, point.arrival - 1.05));
          const bow = .15 * Math.sin(Math.PI * t);
          sx = x + (w*.5 - x)*t + side * radius * (slot[0]*pulse*t + bow);
          sy = y + (centerY - y)*t + radius * (slot[1]*pulse*t - bow);
          size = 4 + (Math.min(22, radius * .095) - 4) * smooth(t * 1.75);
        } else {
          // Two waves drift in from opposite sides, easing into the moving 3D surface.
          const u = left / 2.65;
          const t = smooth(u * 1.9);
          const bend = Math.sin(u * Math.PI);
          const phase = seconds * .83 + side * .8 + u*4.8;
          const reach = Math.min(w * .41, span * 1.15);
          sx = x + (w*.5 + side * reach * (.46 + .54*u) - x)*t;
          sy = y + (centerY - y)*t + span * .36 * bend * Math.sin(phase);
          size = 4 + Math.min(17, radius * .08) * smooth(u * 3);
          opacity *= smooth((1-u) * 5) * (.76 + .24*Math.cos(phase));
        }
        const text = words[point.word];
        const em = (this.sprites[0][point.word].width - 8) / 22;
        let tilt = 0;
        if (slot) {
          const j = Math.ceil(index/2);
          if (j > 0) {
            const dx = heart[j+1][0] - heart[j-1][0];
            const dy = heart[j+1][1] - heart[j-1][1];
            tilt = Math.atan(side * dy / dx) * smooth(left / .85);
          }
          size = Math.min(size, radius * (j ? .31 : .36) / em);
        } else size = Math.min(size, w * .26 / em);
        const half = size * em / 2;
        opacity *= smooth((Math.min(sx, w-sx) - half) / 14);
        // Fade smoothly at crossings instead of switching whole words on and off.
        for (const b of occupied) {
          if (slot && left > .85) break;
          const gap = Math.max(Math.abs(sx-b.x)/(half+b.half+2),
            Math.abs(sy-b.y)/((size+b.size)*.55));
          opacity *= smooth((gap-.8)/.35);
          if (opacity < .025) break;
        }
        if (opacity < .025) continue;
        occupied.push({x:sx,y:sy,half,size});
        const gold = index % 5 === 0;
        ctx.font = size + 'px Georgia, serif';
        ctx.globalAlpha = opacity;
        ctx.fillStyle = gold ? '#fff2cb' : '#ffe2ef';
        ctx.shadowColor = gold ? '#ffac38' : '#ff3985';
        ctx.save();
        ctx.translate(sx,sy);
        ctx.rotate(tilt);
        ctx.shadowBlur = size * .9;
        ctx.fillText(text, 0, 0);
        ctx.shadowBlur = size * .28;
        ctx.fillText(text, 0, 0);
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
      const x = Number.isFinite(anchor?.x) ? anchor.x : this.width * .5;
      const y = Number.isFinite(anchor?.y) ? anchor.y : this.height * .25;
      this.panX = x - this.width * .5 - (x - this.width * .5 - this.panX) * ratio;
      this.panY = y - this.height * .43 - (y - this.height * .43 - this.panY) * ratio;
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
      this.rotation = -.35; this.pitch = .65;
      this.draw(); this.onStateChange?.();
    }
    get visibleWordCount() {
      if (this.generation === 1) return this.count;
      const seconds = this.generation * 20;
      let low = 0, high = this.count;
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
      this.draw(); this.schedule(); this.onStateChange?.();
    }
    toggle() {
      this.paused = !this.paused;
      // Finish a reveal when pausing, so the full rose remains visible.
      if (this.paused && this.reveal) { this.finishReveal(); this.draw(); }
      this.lastTime = null; this.schedule(); this.onStateChange?.();
    }
    finishReveal() {
      this.reveal = null;
      this.zoom = 1; this.panX = this.panY = 0;
      this.onRevealEnd?.();
    }
    replay({ duration = 30000, startZoom = 64 } = {}) {
      this.rotation = -.35;
      if (this.motion.matches) { this.finishReveal(); this.draw(); this.onStateChange?.(); return; }
      // Start on a real English phrase on a front petal, not empty space.
      const focus = this.points.filter(p => !p.green && p.phrase === 0)
        .sort((a,b) => (Math.abs(a.x) + Math.abs(a.y + .9) + a.z * .3) - (Math.abs(b.x) + Math.abs(b.y + .9) + b.z * .3))[0];
      this.paused = false;
      this.zoom = Math.max(this.minZoom, Math.min(this.maxZoom, startZoom));
      this.reveal = { elapsed: 0, duration, startZoom: this.zoom, focus };
      this.lastTime = performance.now();
      this.draw(); this.schedule(); this.onStateChange?.();
    }
    async download(name) {
      this.draw();
      const output = document.createElement('canvas');
      output.width = this.canvas.width; output.height = this.canvas.height;
      const ctx = output.getContext('2d');
      ctx.drawImage(this.canvas, 0, 0);
      ctx.textAlign = 'center'; ctx.fillStyle = '#e9a0b5';
      ctx.font = `italic ${Math.round(output.width * .04)}px Georgia`;
      ctx.fillText(`A little magic for ${name}`, output.width / 2, output.height * .91);
      const blob = await new Promise(resolve => output.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Image could not be created');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'a-rose-for-you.png'; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    }
  }
  window.TextRose = TextRose;
})();
