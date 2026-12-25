const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

// Exercise the animation lifecycle without a browser or third-party packages.
function setup(reduced = false) {
  const callbacks = new Map();
  const events = {};
  const observer = {};
  let id = 0;
  let draws = 0;
  const textDraws = [];
  const ctx = new Proxy(
    {
      measureText: (text) => ({ width: text.length * 12 }),
      createLinearGradient: () => ({ addColorStop() {} }),
      createRadialGradient: () => ({ addColorStop() {} }),
      drawImage() {
        draws++;
      },
      fillText(text, x, y) {
        textDraws.push({ text, x, y, font: this.font });
      },
    },
    { get: (object, key) => (key in object ? object[key] : () => {}) },
  );
  const motion = {
    matches: reduced,
    addEventListener: (_, fn) => {
      events.motion = fn;
    },
  };
  const canvas = {
    getContext: () => ctx,
    getBoundingClientRect: () => ({ width: 540, height: 610, left: 0, top: 0 }),
    addEventListener: (event, fn) => {
      events[event] = fn;
    },
    setPointerCapture() {},
    toBlob: (fn) => fn({ type: 'image/png' }),
  };
  let downloaded = false;
  const document = {
    hidden: false,
    addEventListener: (event, fn) => {
      events[event] = fn;
    },
    createElement: (tag) =>
      tag === 'canvas'
        ? { ...canvas }
        : {
            click() {
              downloaded = true;
            },
          },
  };
  const sandbox = {
    window: {},
    document,
    matchMedia: () => motion,
    devicePixelRatio: 3,
    ResizeObserver: class {
      constructor(fn) {
        observer.resize = fn;
      }
      observe() {}
    },
    IntersectionObserver: class {
      constructor(fn) {
        observer.intersect = fn;
      }
      observe() {}
    },
    requestAnimationFrame: (fn) => {
      callbacks.set(++id, fn);
      return id;
    },
    performance: { now: () => 1000 },
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL() {} },
    setTimeout() {},
  };
  vm.runInNewContext(fs.readFileSync('assets/js/rose.js', 'utf8'), sandbox);
  const rose = new sandbox.window.TextRose(canvas);
  const frame = (time) => {
    const entry = callbacks.entries().next().value;
    assert.ok(entry, 'An animation frame should be pending');
    callbacks.delete(entry[0]);
    entry[1](time);
  };
  return {
    rose,
    callbacks,
    events,
    observer,
    document,
    canvas,
    motion,
    frame,
    textDraws,
    get draws() {
      return draws;
    },
    get downloaded() {
      return downloaded;
    },
  };
}

test('rose geometry is finite and the visible phrase count is truthful', () => {
  const { rose, canvas } = setup();
  assert.equal(rose.count, rose.points.length);
  assert.equal(rose.count, 7989);
  assert.equal(rose.languages, 16);
  assert.ok(rose.points.some((p) => p.green));
  assert.ok(rose.points.some((p) => !p.green));
  assert.ok(rose.points.every((p) => [p.x, p.y, p.z, p.light].every(Number.isFinite)));
  assert.ok(rose.points.every((p) => p.phrase >= 0 && p.phrase < rose.languages));
  assert.equal(canvas.width, 1080, 'Pixel density must be capped at 2');
});

test('pause stops frame scheduling, resume creates only one frame loop', () => {
  const state = setup();
  assert.equal(state.callbacks.size, 1);
  state.rose.toggle();
  state.frame(1000);
  assert.equal(state.callbacks.size, 0);
  const angle = state.rose.rotation;
  state.rose.toggle();
  state.rose.schedule();
  assert.equal(state.callbacks.size, 1);
  state.frame(1100);
  assert.ok(state.rose.rotation > angle);
  assert.equal(state.callbacks.size, 1);
});

test('hidden tabs and offscreen canvases suspend rendering and resume', () => {
  const state = setup();
  state.document.hidden = true;
  state.frame(1000);
  assert.equal(state.callbacks.size, 0);
  state.document.hidden = false;
  state.events.visibilitychange();
  assert.equal(state.callbacks.size, 1);
  state.observer.intersect([{ isIntersecting: false }]);
  state.frame(1100);
  assert.equal(state.callbacks.size, 0);
  state.observer.intersect([{ isIntersecting: true }]);
  assert.equal(state.callbacks.size, 1);
});

test('reduced motion shows a complete static rose, including on replay', () => {
  const state = setup(true);
  assert.equal(state.callbacks.size, 0);
  assert.equal(state.rose.zoom, 1);
  assert.ok(state.draws > 0);
  state.rose.replay();
  assert.equal(state.rose.zoom, 1);
  assert.equal(state.callbacks.size, 0);
  assert.equal(state.rose.paused, true);
});

test('reveal completes at the full composition and pause cancels zoom', () => {
  const state = setup();
  state.rose.replay();
  state.frame(1200);
  assert.ok(state.rose.zoom > 1);
  state.frame(31000);
  assert.equal(state.rose.zoom, 1);
  assert.equal(state.rose.reveal, null);
  state.rose.replay();
  state.frame(1200);
  state.rose.toggle();
  assert.equal(state.rose.zoom, 1);
  assert.equal(state.rose.reveal, null);
});

test('changing reduced-motion preference cancels an active reveal', () => {
  const state = setup();
  state.rose.replay();
  state.frame(1200);
  state.motion.matches = true;
  state.events.motion();
  state.frame(1300);
  assert.equal(state.rose.zoom, 1);
  assert.equal(state.rose.paused, true);
  assert.equal(state.callbacks.size, 0);
});

test('keyboard rotation works while the animation is paused', () => {
  const state = setup(true);
  const initial = state.rose.rotation;
  let prevented = false;
  state.events.keydown({
    key: 'ArrowRight',
    preventDefault() {
      prevented = true;
    },
  });
  assert.ok(state.rose.panX < 0);
  assert.equal(prevented, true);
  assert.equal(state.callbacks.size, 0);
});

test('image export creates a downloadable PNG without external images', async () => {
  const state = setup(true);
  await state.rose.download('KUMKUM');
  assert.equal(state.downloaded, true);
});

test('manual zoom is bounded, ignores invalid values, and stays when paused', () => {
  const state = setup();
  state.rose.setZoom(3);
  state.rose.toggle();
  assert.equal(state.rose.zoom, 3);
  state.rose.setZoom(Infinity);
  assert.equal(state.rose.zoom, 3);
  state.rose.setZoom(999);
  assert.equal(state.rose.zoom, 240);
  state.rose.setZoom(-1);
  assert.equal(state.rose.zoom, 0.6);
  state.rose.setZoom(1);
  assert.equal(state.rose.zoom, 1);
});

test('wheel zoom cancels a reveal and works while paused without starting animation', () => {
  const state = setup(true);
  let prevented = false;
  state.events.wheel({
    deltaY: -80,
    deltaMode: 0,
    preventDefault() {
      prevented = true;
    },
  });
  assert.ok(state.rose.zoom > 1);
  assert.equal(prevented, true);
  assert.equal(state.callbacks.size, 0);
  const active = setup();
  active.rose.replay();
  active.frame(1200);
  active.events.wheel({ ctrlKey: true, deltaY: 2, deltaMode: 1, preventDefault() {} });
  const zoom = active.rose.zoom;
  active.frame(3000);
  assert.equal(active.rose.reveal, null);
  assert.equal(active.rose.zoom, zoom);
});

test('pinch zoom is proportional and does not rotate; remaining finger can drag', () => {
  const state = setup(true);
  const pointer = (pointerId, clientX, clientY = 0) => ({
    pointerId,
    clientX,
    clientY,
    pointerType: 'touch',
  });
  state.events.pointerdown(pointer(1, 0));
  state.events.pointerdown(pointer(2, 100));
  const angle = state.rose.rotation;
  state.events.pointermove(pointer(2, 200));
  assert.equal(state.rose.zoom, 2);
  assert.equal(state.rose.rotation, angle);
  state.events.pointerup(pointer(2, 200));
  state.events.lostpointercapture(pointer(2, 200));
  state.events.pointermove(pointer(1, 10));
  assert.equal(state.rose.rotation, angle);
  assert.ok(state.rose.panX !== 0);
  assert.equal(state.rose.zoom, 2);
  state.events.pointercancel(pointer(1, 10));
  const stopped = state.rose.rotation;
  state.events.pointermove(pointer(1, 80));
  assert.equal(state.rose.rotation, stopped);
});

test('coincident fingers do not produce an invalid zoom', () => {
  const state = setup(true);
  state.events.pointerdown({ pointerId: 1, clientX: 10, clientY: 10, pointerType: 'touch' });
  state.events.pointerdown({ pointerId: 2, clientX: 10, clientY: 10, pointerType: 'touch' });
  state.events.pointermove({ pointerId: 2, clientX: 100, clientY: 10 });
  assert.equal(state.rose.zoom, 1);
});

test('keyboard zoom and reset work without intercepting browser shortcuts', () => {
  const state = setup(true);
  const key = (key, extra = {}) => ({ key, preventDefault() {}, ...extra });
  state.events.keydown(key('+'));
  assert.equal(state.rose.zoom, 1.25);
  state.events.keydown(key('-'));
  assert.equal(state.rose.zoom, 1);
  state.events.keydown(key('='));
  state.events.keydown(key('0'));
  assert.equal(state.rose.zoom, 1);
  state.events.keydown(
    key('+', {
      ctrlKey: true,
      preventDefault() {
        assert.fail('Browser shortcut was intercepted');
      },
    }),
  );
  assert.equal(state.rose.zoom, 1);
});

test('reduced-motion preference changes preserve manual zoom', () => {
  const state = setup();
  state.rose.setZoom(4);
  state.motion.matches = true;
  state.events.motion();
  assert.equal(state.rose.zoom, 4);
  assert.equal(state.rose.paused, true);
});

test('opening lasts 30 visible seconds, holding readable text and the complete flower', () => {
  const state = setup();
  let ended = 0;
  state.rose.onRevealEnd = () => {
    ended++;
  };
  state.rose.replay();
  state.frame(4000);
  assert.ok(Math.abs(state.rose.zoom - 64) < 1e-9, 'Opening holds its close-up for three seconds');
  state.frame(16000);
  assert.ok(state.rose.zoom > 1 && state.rose.zoom < 64);
  state.frame(28000);
  assert.equal(state.rose.zoom, 1, 'Final three seconds hold the whole flower');
  assert.equal(ended, 0);
  state.frame(30999);
  assert.equal(ended, 0);
  state.frame(31000);
  assert.equal(ended, 1);
  state.frame(32000);
  assert.equal(ended, 1, 'Completion is announced only once');
});

test('opening does not advance while its tab is hidden', () => {
  const state = setup();
  state.rose.replay();
  state.frame(6000);
  const elapsed = state.rose.reveal.elapsed;
  state.document.hidden = true;
  state.events.visibilitychange();
  state.frame(7000);
  state.document.hidden = false;
  state.events.visibilitychange();
  state.frame(100000);
  assert.equal(state.rose.reveal.elapsed, elapsed);
  state.frame(101000);
  assert.equal(state.rose.reveal.elapsed, elapsed + 1000);
});

test('high zoom renders native readable text and panning reaches other areas', () => {
  const state = setup(true);
  state.textDraws.length = 0;
  state.rose.setZoom(64);
  assert.ok(
    state.textDraws.some((draw) => parseFloat(draw.font) > 40),
    'Close-up text must be rendered at readable resolution',
  );
  const before = { x: state.rose.panX, y: state.rose.panY, angle: state.rose.rotation };
  state.events.pointerdown({ pointerId: 1, clientX: 100, clientY: 100, pointerType: 'touch' });
  state.events.pointermove({ pointerId: 1, clientX: 160, clientY: 180 });
  assert.equal(state.rose.panX, before.x + 60);
  assert.equal(state.rose.panY, before.y + 80);
  assert.equal(state.rose.rotation, before.angle);
  state.events.keydown({ key: 'ArrowUp', preventDefault() {} });
  assert.equal(state.rose.panY, before.y + 120);
  state.rose.resetView();
  assert.equal(state.rose.panX, 0);
  assert.equal(state.rose.panY, 0);
});

test('cursor-anchored zoom preserves the selected screen location', () => {
  const state = setup(true);
  const anchor = { x: 120, y: 180 };
  const worldX = anchor.x - state.rose.width * 0.5;
  const worldY = anchor.y - state.rose.height * 0.43;
  state.rose.setZoom(5, anchor);
  assert.equal(state.rose.width * 0.5 + worldX * 5 + state.rose.panX, anchor.x);
  assert.equal(state.rose.height * 0.43 + worldY * 5 + state.rose.panY, anchor.y);
});

test('every HTML entry point references existing local assets', () => {
  for (const path of ['index.html', 'home.html', 'second.html', 'third.html']) {
    const content = fs.readFileSync(path, 'utf8');
    for (const [, asset] of content.matchAll(/(?:src|href)="([^"#]+)"/g)) {
      if (/^https?:/.test(asset)) continue;
      assert.ok(fs.existsSync(asset), `${path}: missing ${asset}`);
    }
  }
});

test('password accepts Kumkum in either capitalization and rejects other names', () => {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync('assets/js/config.js', 'utf8'), sandbox);
  const normalize = (value) => value.trim().normalize('NFKC').toLocaleLowerCase();
  const expected = normalize(sandbox.window.BIRTHDAY.password);
  assert.equal(normalize('Kumkum'), expected);
  assert.equal(normalize('KUMKUM'), expected);
  assert.notEqual(normalize('Mehek'), expected);
});

test('hover responds across the canvas without pressing or dragging', () => {
  const state = setup();
  state.events.pointermove({ pointerId: 1, pointerType: 'mouse', clientX: 540, clientY: 610 });
  state.frame(1000);
  assert.equal(state.rose.targetHoverX, 1);
  assert.equal(state.rose.targetHoverY, 1);
  assert.ok(state.rose.hoverX > 0);
  assert.ok(state.rose.hoverY > 0);
  state.events.pointerleave();
  assert.equal(state.rose.targetHoverX, 0);
  assert.equal(state.rose.targetHoverY, 0);
});

test('hover respects reduced motion and does not interfere with close-up panning', () => {
  const state = setup(true);
  state.events.pointermove({ pointerId: 1, pointerType: 'mouse', clientX: 540, clientY: 610 });
  assert.equal(state.rose.targetHoverX, 0);
  const active = setup();
  active.rose.setZoom(8);
  active.events.pointermove({ pointerId: 1, pointerType: 'mouse', clientX: 540, clientY: 610 });
  assert.equal(active.rose.targetHoverX, 0);
});

test('drag moves the flower and an unmodified mouse wheel zooms it', () => {
  const state = setup(true);
  state.events.pointerdown({ pointerId: 1, pointerType: 'touch', clientX: 20, clientY: 30 });
  state.events.pointermove({ pointerId: 1, clientX: 80, clientY: 120 });
  assert.equal(state.rose.panX, 60);
  assert.equal(state.rose.panY, 90);
  state.events.pointerup({ pointerId: 1 });
  const wheel = (deltaY) => ({
    deltaY,
    deltaMode: 0,
    clientX: 270,
    clientY: state.rose.height * 0.43,
    preventDefault() {},
  });
  state.events.wheel(wheel(-40));
  assert.ok(state.rose.zoom > 1);
  state.events.wheel(wheel(40));
  assert.ok(Math.abs(state.rose.zoom - 1) < 1e-9);
  assert.ok(Math.abs(state.rose.panX - 60) < 1e-9);
  assert.ok(Math.abs(state.rose.panY - 90) < 1e-9);
  state.rose.resetView();
  assert.equal(state.rose.panX, 0);
  assert.equal(state.rose.panY, 0);
  assert.equal(state.rose.zoom, 1);
});

test('zooming through 100 percent does not snap a moved flower to the center', () => {
  const state = setup(true);
  state.rose.setZoom(2);
  state.rose.panX = 60;
  state.rose.panY = 80;
  state.rose.setZoom(1, { x: 270, y: state.rose.height * 0.43 });
  assert.equal(state.rose.panX, 30);
  assert.equal(state.rose.panY, 40);
});

test('two-finger gestures pan, rotate and zoom around their midpoint', () => {
  const state = setup(true);
  const touch = (pointerId, clientX, clientY) => ({
    pointerId,
    clientX,
    clientY,
    pointerType: 'touch',
  });
  state.events.pointerdown(touch(1, 100, 100));
  state.events.pointerdown(touch(2, 200, 100));
  const initial = state.rose.rotation;
  state.events.pointermove(touch(2, 200, 200));
  assert.ok(state.rose.zoom > 1);
  assert.ok(state.rose.rotation > initial);
  assert.ok(Number.isFinite(state.rose.panX) && Number.isFinite(state.rose.panY));
  state.events.pointercancel({ pointerId: 2 });
  const x = state.rose.panX;
  state.events.pointermove(touch(1, 120, 100));
  assert.equal(state.rose.panX, x + 20);
  state.events.dblclick();
  assert.equal(state.rose.zoom, 1);
  assert.equal(state.rose.panX, 0);
  assert.equal(state.rose.panY, 0);
});

test('360 mode rotates freely around both axes on phones and PCs', () => {
  for (const pointerType of ['touch', 'mouse']) {
    const state = setup(true);
    state.rose.interactionMode = 'rotate';
    const initialYaw = state.rose.rotation;
    const initialPitch = state.rose.pitch;
    state.events.pointerdown({ pointerId: 1, pointerType, button: 0, clientX: 0, clientY: 0 });
    state.events.pointermove({ pointerId: 1, clientX: 1000, clientY: 1000 });
    assert.ok(state.rose.rotation - initialYaw > Math.PI * 2);
    assert.ok(state.rose.pitch - initialPitch > Math.PI * 2);
    assert.equal(state.rose.panX, 0);
    assert.equal(state.rose.panY, 0);
    state.events.pointerup({ pointerId: 1 });
    state.rose.setZoom(240);
    assert.equal(state.rose.zoom, 240);
    state.rose.resetView();
    assert.equal(state.rose.pitch, 0.65);
    assert.equal(state.rose.rotation, -0.35);
  }
});

test('petals and leaves have finite unit normals for lighting from every angle', () => {
  const { rose } = setup(true);
  assert.ok(rose.surfaces.some((surface) => surface.green));
  assert.ok(rose.surfaces.some((surface) => !surface.green));
  for (const surface of rose.surfaces) {
    const n = surface.normal;
    const length = Math.hypot(n.x, n.y, n.z);
    assert.ok(Number.isFinite(length));
    assert.ok(length === 0 || Math.abs(length - 1) < 1e-9);
  }
  for (const pitch of [0, Math.PI / 2, Math.PI, Math.PI * 1.5, Math.PI * 2]) {
    rose.pitch = pitch;
    rose.draw();
  }
});

test('flower effect clock freezes when paused and stays static with reduced motion', () => {
  const state = setup();
  state.frame(1000);
  state.frame(1100);
  assert.ok(state.rose.effectTime > 0);
  state.rose.toggle();
  const time = state.rose.effectTime;
  state.frame(1200);
  state.rose.draw();
  state.rose.resize();
  assert.equal(state.rose.effectTime, time);
  const reduced = setup(true);
  reduced.rose.draw();
  reduced.rose.resize();
  assert.equal(reduced.rose.effectTime, 0);
});

test('flower generates bottom to top word by word in exactly twenty seconds', () => {
  const state = setup();
  state.rose.startGeneration();
  assert.equal(state.rose.visibleWordCount, 0);
  state.frame(2000);
  assert.equal(state.rose.visibleWordCount, 0);
  const order = state.rose.growthOrder;
  assert.ok(order[0].y > 1.6);
  assert.ok(order.every((p, i) => !i || p.arrival >= order[i - 1].arrival));
  state.frame(6000);
  assert.ok(state.rose.visibleWordCount > 0);
  assert.ok(order.slice(0, state.rose.visibleWordCount).every((p) => p.green));
  state.frame(11000);
  assert.ok(order.filter((p) => p.green).every((p) => p.revealIndex < state.rose.visibleWordCount));
  assert.ok(order.slice(0, state.rose.visibleWordCount).some((p) => !p.green));
  assert.ok(
    state.rose.surfaces
      .filter((s) => !s.green)
      .every((s) => s.corners[0].arrival < s.corners[1].arrival),
  );
  assert.equal(state.rose.zoom, 1);
  state.frame(20999);
  assert.ok(state.rose.visibleWordCount < state.rose.count);
  state.frame(21000);
  assert.equal(state.rose.visibleWordCount, state.rose.count);
  assert.equal(state.rose.generationElapsed, null);
  const reduced = setup(true);
  reduced.rose.startGeneration();
  assert.equal(reduced.rose.visibleWordCount, reduced.rose.count);
  assert.equal(reduced.callbacks.size, 0);
});

test('incoming energy uses glowing words only and clears at close zoom and completion', () => {
  const { rose, frame } = setup();
  const labels = [];
  rose.ctx.fillText = (text, x, y) => {
    assert.ok(text.trim() && rose.ctx.shadowBlur > 0);
    assert.ok(Number.isFinite(x) && Number.isFinite(y));
    labels.push([text, x, y]);
  };
  rose.startGeneration();
  frame(1900);
  assert.ok(labels.length > 0);
  labels.length = 0;
  frame(11000);
  assert.ok(labels.length > 0);
  const initial = labels.splice(0);
  rose.draw();
  assert.deepEqual(labels, initial);
  labels.length = 0;
  rose.ctx.arc = rose.ctx.stroke = () => assert.fail('unexpected spark or trail');
  rose.drawEnergy((p) => ({ x: p.x, y: p.y }));
  assert.ok(labels.length > 0);
  rose.ctx.arc = rose.ctx.stroke = () => {};
  let calls = 0;
  rose.drawEnergy = () => calls++;
  rose.setZoom(6);
  assert.equal(calls, 0);
  rose.resetView();
  calls = 0;
  frame(21000);
  assert.equal(calls, 0);
});

test('flower starts with incoming complete phrases without a heart outline', () => {
  const { rose, frame, textDraws } = setup();
  rose.startGeneration();
  textDraws.length = 0;
  frame(2000);
  const opening = textDraws.filter((_, i) => i % 2 === 0);
  assert.equal(opening[0].text, 'I love you');
  const translations = rose.constructor.translations.map(([, text]) => text);
  assert.ok(opening.every((label) => translations.includes(label.text)));
  assert.ok(opening.length > 0);
  assert.ok(rose.flights.every((flight) => !('slot' in flight)));
  const points = rose.flights.map((flight) => flight.point);
  assert.equal(new Set(points).size, points.length);
  assert.ok(points.every((p, i) => !i || p.arrival >= points[i - 1].arrival));
  assert.ok(new Set(points.map((p) => p.word)).size === 16);
  assert.equal(points.at(-1).arrival, 20);
});

test('default rose fits the opening at phone and desktop widths through a full turn', () => {
  const { rose, canvas } = setup(true);
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [1366, 768],
  ]) {
    canvas.getBoundingClientRect = () => ({ width, height, left: 0, top: 0 });
    rose.resize();
    for (let i = 0; i < 8; i++) {
      rose.rotation = (i * Math.PI) / 4;
      rose.draw();
      assert.ok(
        rose.points.every(
          ({ screen }) =>
            screen.x > 0 &&
            screen.x < width &&
            screen.y > (width < 600 ? 90 : 118) &&
            screen.y < height - (width < 600 ? 189 : 140),
        ),
        'flower must fit between title and controls at ' + width + 'px',
      );
    }
  }
});

test('phone rendering limits settled phrases and frame rate without delaying completion', () => {
  const state = setup();
  const { rose, canvas, frame } = state;
  canvas.getBoundingClientRect = () => ({ width: 390, height: 844 });
  const before = state.draws;
  rose.resize();
  assert.equal(canvas.width, 585);
  assert.equal(state.draws - before, Math.ceil(rose.count / 5) + 1, 'Sampled phrases plus one cached dedication layer');
  assert.ok(rose.smallSurfaces.length < rose.surfaces.length * 0.61);
  rose.startGeneration();
  frame(1016);
  assert.equal(rose.generation, 0);
  frame(1033);
  assert.equal(rose.generationElapsed, 33);
  frame(20999);
  frame(21000);
  assert.equal(rose.visibleWordCount, rose.count);
});
