// Local browser checks and recording. Uses installed Chrome and Node built-ins.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const out = path.join(root, '.test-artifacts');
fs.mkdirSync(out, { recursive: true });
const mode = process.argv[2] || 'check';
const built = process.argv.includes('--built') || mode === 'release-browser';
const servedRoot = built ? path.join(root, 'cloudflare-dist') : root;
let testWorker;
let releaseTestClock;
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let recordingDone = false;
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (testWorker) {
    const reply = await testWorker.fetch(new Request(url, {method:req.method, headers:req.headers}), {
      ASSETS: {fetch: () => null} // Delegate unlocked requests to the local static server below.
    });
    if (reply) {
      res.writeHead(reply.status, Object.fromEntries(reply.headers));
      res.end(Buffer.from(await reply.arrayBuffer()));
      return;
    }
  }
  if (url.pathname === '/save' && req.method === 'POST') {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    fs.mkdirSync(path.join(root, 'media'), { recursive: true });
    const file = path.join(root, 'media', 'kumkum-rose-hd.webm');
    fs.writeFileSync(file, Buffer.concat(chunks));
    console.log('Saved video', file, fs.statSync(file).size, 'bytes');
    recordingDone = true;
    res.end('ok');
    return;
  }
  const file = path.resolve(
    servedRoot,
    '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname),
  );
  if (!file.startsWith(servedRoot + path.sep)) {
    res.writeHead(403);
    res.end();
    return;
  }
  try {
    const mime = {
      '.html': 'text/html',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.svg': 'image/svg+xml',
      '.webm': 'video/webm',
      '.wav': 'audio/wav',
      '.jpg': 'image/jpeg',
    };
    res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
    const bytes = fs.readFileSync(file);
    res.setHeader('Accept-Ranges', 'bytes');
    const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '');
    if (range) {
      const start = Number(range[1]),
        end = range[2] ? Math.min(Number(range[2]), bytes.length - 1) : bytes.length - 1;
      res.writeHead(206, {
        'Content-Range': 'bytes ' + start + '-' + end + '/' + bytes.length,
        'Content-Length': end - start + 1,
      });
      res.end(bytes.subarray(start, end + 1));
    } else {
      res.setHeader('Content-Length', bytes.length);
      res.end(bytes);
    }
  } catch {
    res.writeHead(404);
    res.end();
  }
});
let chrome, ws;
(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = 'http://127.0.0.1:' + server.address().port;
  const profile = path.join(out, 'chrome-' + Date.now());
  chrome = spawn(
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    [
      '--headless',
      '--no-first-run',
      '--disable-background-networking',
      ...(mode.startsWith('audio') ? [] : ['--autoplay-policy=no-user-gesture-required']),
      '--disable-renderer-backgrounding',
      '--remote-debugging-port=0',
      '--user-data-dir=' + profile,
      'about:blank',
    ],
    { windowsHide: true, stdio: 'ignore' },
  );
  let port;
  for (let i = 0; i < 100; i++) {
    try {
      port = fs.readFileSync(path.join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0];
      break;
    } catch {}
    await delay(200);
  }
  if (!port) throw Error('Chrome did not start');
  const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
  let id = 0;
  const pending = new Map(),
    errors = [],
    contexts = [];
  ws.addEventListener('message', (event) => {
    const data = JSON.parse(event.data);
    if (data.method === 'Runtime.executionContextCreated') contexts.push(data.params.context);
    if (data.method === 'Runtime.exceptionThrown') errors.push(data.params.exceptionDetails);
    const slot = pending.get(data.id);
    if (slot) {
      pending.delete(data.id);
      data.error ? slot.reject(data.error) : slot.resolve(data.result);
    }
  });
  const call = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const key = ++id;
      pending.set(key, { resolve, reject });
      ws.send(JSON.stringify({ id: key, method, params }));
    });
  const evaluate = async (expression, contextId) => {
    const r = await call('Runtime.evaluate', {
      expression,
      contextId,
      returnByValue: true,
      awaitPromise: true,
    });
    if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  await call('Runtime.enable');
  await call('Page.enable');
  await call('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  if (mode === 'release-browser') {
    // Simulate only the server clock inside this in-memory copy of the built Worker.
    const workerSource = fs.readFileSync(path.join(servedRoot, '_worker.js'), 'utf8');
    releaseTestClock = {now:Date.parse('2026-12-26T18:29:58Z')};
    globalThis.releaseTestClock = releaseTestClock;
    const clock = 'const Date = class extends globalThis.Date { static now() { return globalThis.releaseTestClock.now; } };';
    testWorker = (await import('data:text/javascript;base64,' + Buffer.from(clock + workerSource).toString('base64'))).default;
  }
  await call('Page.navigate', {
    url:
      mode === 'entry-file' || mode === 'audio-file'
        ? require('node:url').pathToFileURL(path.join(root, 'index.html')).href
        : base +
          (mode === 'video'
            ? '/scripts/video-preview.html'
            : mode === 'verify-video'
              ? '/media/preview.html'
              : '/'),
  });
  if (mode === 'release-browser') {
    for (let i=0; i<50 && !(await evaluate("!!document.querySelector('.clock')")); i++) await delay(60);
    const locked = await evaluate(`(async()=>({
      clock:!!document.querySelector('.clock'),
      privateStatus:(await fetch('/assets/js/config.js')).status,
      overflow:document.documentElement.scrollWidth > innerWidth
    }))()`);
    console.log('Countdown', locked);
    if (!locked.clock || locked.privateStatus !== 404 || locked.overflow) throw Error('Countdown or asset lock failed');
    releaseTestClock.now += 2000;
    for (let i=0;i<200 && !(await evaluate("!!document.querySelector('#opening-skip')"));i++) await delay(100);
    if (!(await evaluate("!!document.querySelector('#opening-skip')"))) throw Error('Automatic entry failed');
    console.log('Countdown automatically reloaded into birthday intro');
    if (errors.length) throw Error(JSON.stringify(errors));
  } else if (mode === 'rose-lettering') {
    await call('Emulation.setEmulatedMedia', {features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    for (const [width,height] of [[390,844],[1366,768]]) {
      await call('Emulation.setDeviceMetricsOverride', {width,height,deviceScaleFactor:1,mobile:width<600});
      await call('Page.navigate', {url:base+'/index.html?flower'});
      for (let i=0;i<100 && !(await evaluate("!!document.querySelector('.intro-stage canvas')"));i++) await delay(100);
      if (!(await evaluate("!!document.querySelector('.intro-stage canvas')"))) throw Error('Rose is missing');
      await delay(1000);
      const png = await call('Page.captureScreenshot', {format:'png'});
      fs.writeFileSync(path.join(out,'rose-lettering-'+width+'.png'),Buffer.from(png.data,'base64'));
    }
    if (errors.length) throw Error(JSON.stringify(errors));
  } else if (mode === 'mobile-layout') {
    for (const width of [320, 390, 430]) {
      await call('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: 2, mobile: true });
      await call('Page.navigate', { url: base + '/' });
      for (let i = 0; i < 150; i++) {
        if (await evaluate("!!document.querySelector('#welcome iframe')?.contentWindow.openingTimeline")) break;
        await delay(100);
      }
      const intro = await evaluate(`(() => {
        const iframe = document.querySelector('#welcome iframe'), win = iframe.contentWindow;
        win.openingTimeline.seek(1.8).pause();
        const box = win.document.querySelector('.container > .one').getBoundingClientRect();
        const frame = iframe.getBoundingClientRect();
        return {dx:box.x + box.width/2 - win.innerWidth/2, dy:box.y + box.height/2 - win.innerHeight/2,
          frameFits: frame.left === 0 && frame.top === 0 && frame.width === innerWidth && frame.height === innerHeight};
      })()`);
      if (!intro.frameFits || Math.abs(intro.dx) > 1 || Math.abs(intro.dy) > 2) throw Error(JSON.stringify(intro));
      if (width === 390) {
        for (const state of ['before-sound', 'after-sound']) {
          const focus = await evaluate(`(() => {
            const el = document.activeElement, css = getComputedStyle(el);
            return { target: el.tagName, outline: css.outline };
          })()`);
          console.log(state, focus);
          if (focus.target === 'DIALOG' || focus.target === 'IFRAME') throw Error('Viewport received focus');
          const png = await call('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(out, state + '.png'), Buffer.from(png.data, 'base64'));
          if (state === 'before-sound') {
            const point = await evaluate("(()=>{const r=document.querySelector('.birthday-sound-toggle').getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
            await call('Input.dispatchMouseEvent', { type: 'mousePressed', ...point, button: 'left', clickCount: 1 });
            await call('Input.dispatchMouseEvent', { type: 'mouseReleased', ...point, button: 'left', clickCount: 1 });
          }
        }
      }
      await evaluate("document.querySelector('#opening-skip').click()");
      for (let i = 0; i < 100 && !(await evaluate("!!document.querySelector('.intro-stage .rose-controls')")); i++) await delay(100);
      const bar = await evaluate(`(() => {
        const bar = document.querySelector('.intro-stage .rose-controls');
        const rect = bar.getBoundingClientRect();
        const sound = document.querySelector('.birthday-sound-toggle').getBoundingClientRect();
        const enter = document.querySelector('.intro-stage .intro-skip').getBoundingClientRect();
        const heading = document.querySelector('.offering-title').getBoundingClientRect();
        if (sound.top < heading.bottom || sound.right > enter.left) throw Error('Rose controls overlap on phone');

        bar.querySelector('.rose-more').click();
        const accessible = [...bar.querySelectorAll('button')].every(b => b.getBoundingClientRect().width > 0);
        return {width:rect.width, height:rect.height, accessible};
      })()`);
      console.log(width, intro, bar);
      if (bar.height > 48 || bar.width > width || !bar.accessible) throw Error('Toolbar layout failed');
    }
    if (errors.length) throw Error(JSON.stringify(errors));
  } else if (mode === 'candles') {
    await call('Page.addScriptToEvaluateOnNewDocument', { source: `
      navigator.mediaDevices.getUserMedia = async () => {
        window.micRequests = (window.micRequests || 0) + 1;
        const ctx = new AudioContext();
        const source = ctx.createBufferSource();
        source.buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const noise = source.buffer.getChannelData(0);
        for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 2 - 1;
        source.loop = true;
        window.level = ctx.createGain();
        level.gain.value = 0;
        const dest = ctx.createMediaStreamDestination();
        source.connect(level).connect(dest);
        source.start();
        await ctx.resume();
        return window.testStream = dest.stream;
      };
    ` });
    await call('Page.navigate', { url: base + '/second.html' });
    for (let i = 0; i < 100 && !(await evaluate("!!document.querySelector('#wish-mic')")); i++) {
      await delay(100);
    }
    const result = await evaluate(`(async () => {
      const wait = ms => new Promise(done => setTimeout(done, ms));
      const lit = () => document.querySelectorAll('.candle:not(.out)').length;
      const mic = document.querySelector('#wish-mic'), tap = document.querySelector('#blow-candles');
      if (lit() !== 21) throw Error('Missing candles');
      for (let i = 0; i < 100 && !document.getElementById('wish-status').textContent.includes('pause between'); i++) await wait(100);
      if (window.micRequests !== 1) throw Error('Missing microphone request on entry');
      await wait(650);
      const counts = [lit()];
      level.gain.value = .3;
      await wait(2800);
      level.gain.value = 0;
      await wait(900);
      if (!document.getElementById('wish-status').textContent.includes('pause between')) throw Error('Continuous noise counted');
      async function puff(amplitude) {
        level.gain.value = amplitude;
        await wait(650);
        level.gain.value = 0;
        await wait(750);
      }
      for (let i = 0; i < 2; i++) {
        await puff(.25);
        counts.push(lit());
      }
      if (!(counts[1] > 0 && counts[1] < 21 && counts[2] === 0)) throw Error('Strong puff counts: ' + counts);
      if (testStream.getTracks()[0].readyState !== 'ended') throw Error('Mic still open');
      tap.click();
      if (lit() !== 21) throw Error('Replay failed');
      mic.click();
      for (let i = 0; i < 100 && !document.getElementById('wish-status').textContent.includes('pause between'); i++) await wait(100);
      await wait(650);
      const gentle = [lit()];
      for (let i = 0; i < 3; i++) {
        await puff(.05);
        gentle.push(lit());
      }
      if (!(gentle[1] > counts[1] && gentle[1] < 21 && gentle[2] > 0 && gentle[2] < gentle[1] && gentle[3] === 0)) throw Error('Gentle puff counts: ' + gentle);
      tap.click();
      navigator.mediaDevices.getUserMedia = async () => {throw Error('denied')};
      mic.click(); await wait(200);
      for (let i = 0; i < 3; i++) {
        tap.click();
        if (lit() !== [11, 1, 0][i]) throw Error('Tap fallback failed');
      }
      return {strong: counts, gentle};
    })()`);
    console.log('Lit candles after simulated puffs', result);
    if (errors.length) throw Error(JSON.stringify(errors));
  } else if (mode.startsWith('audio')) {
    let soundContext;
    for (let i = 0; i < 150; i++) {
      if (mode === 'audio-file') {
        for (const c of contexts.filter((c) => c.auxData?.isDefault)) {
          try {
            if (
              await evaluate(
                "location.href.includes('/opening/index.html') && !!window.openingTimeline",
                c.id,
              )
            ) {
              soundContext = c.id;
              break;
            }
          } catch {}
        }
        if (soundContext && (await evaluate("!!document.querySelector('.birthday-sound-toggle')")))
          break;
      } else if (
        await evaluate(
          "!!document.querySelector('.birthday-sound-toggle') && !!document.querySelector('#welcome iframe')?.contentWindow.openingTimeline",
        )
      )
        break;
      await delay(200);
    }
    await evaluate(
      'window.testTracks=[];const originalPlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){if(!testTracks.includes(this))testTracks.push(this);return originalPlay.call(this)};true',
    );
    const pos = await evaluate(
      "(()=>{const r=document.querySelector('.birthday-sound-toggle').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()",
    );
    await call('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      ...pos,
      button: 'left',
      clickCount: 1,
    });
    await call('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      ...pos,
      button: 'left',
      clickCount: 1,
    });
    await delay(300);
    if (soundContext)
      await evaluate(
        'openingTimeline.seek(openingTimeline.duration(),false).pause();true',
        soundContext,
      );
    else
      await evaluate(
        "document.querySelector('#welcome iframe').contentWindow.openingTimeline.seek(document.querySelector('#welcome iframe').contentWindow.openingTimeline.duration(),false).pause();true",
      );
    await delay(1200);
    const states = await evaluate(
      'testTracks.map(a=>({src:a.src,paused:a.paused,time:a.currentTime,duration:a.duration,error:a.error?.message}))',
    );
    console.log('audio cues', states);
    const theme = states.find((a) => a.src.endsWith('birthday-theme.wav'));
    const crackers = states.find((a) => a.src.endsWith('firecrackers.wav'));
    if (!theme?.paused || !crackers || crackers.paused || crackers.time <= 0)
      throw Error('Opening sound order failed');
    for (let i = 0; i < 150; i++) {
      if (await evaluate('testTracks.some(a=>a.loop && !a.paused && a.currentTime>0)')) break;
      await delay(100);
    }
    if (!(await evaluate('testTracks.every(a=>a.loop ? !a.paused : a.paused)')))
      throw Error('Theme handoff failed');
    await evaluate(
      "document.querySelector('#opening-skip').click();const song=testTracks.find(a=>a.loop);song.currentTime=song.duration-.2;true",
    );
    await delay(800);
    if (!(await evaluate('song.currentTime<2 && !song.paused')))
      throw Error('Continuous theme loop failed');
    await evaluate("document.querySelector('.birthday-sound-toggle').click();true");
    if (!(await evaluate('testTracks.every(a=>a.paused)'))) throw Error('Mute failed');
    console.log('mute stops both tracks; browser errors', JSON.stringify(errors));
    if (errors.length) process.exitCode = 1;
  } else if (mode === 'entry-file') {
    let child;
    for (let i = 0; i < 150 && !child; i++) {
      for (const c of contexts.filter((c) => c.auxData?.isDefault)) {
        try {
          if (
            await evaluate(
              "location.href.includes('/opening/index.html') && !!window.openingTimeline",
              c.id,
            )
          ) {
            child = c.id;
            break;
          }
        } catch {}
      }
      if (!child) await delay(200);
    }
    if (!child) throw Error('File intro did not load');
    await evaluate('openingTimeline.seek(openingTimeline.duration()).pause();true', child);
    const hit = await evaluate(
      `(()=>{const a=document.getElementById('enter-website'),r=a.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2,target:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML.slice(0,200)}})()`,
      child,
    );
    console.log('local file entry hit', hit);
    await call('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: hit.x,
      y: hit.y,
      button: 'left',
      clickCount: 1,
    });
    await call('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: hit.x,
      y: hit.y,
      button: 'left',
      clickCount: 1,
    });
    await delay(2200);
    const result = await evaluate(
      "({url:location.href,welcome:!!document.querySelector('#welcome[open]'),flower:!!document.querySelector('.intro-stage')})",
    );
    console.log('local file result', result);
    console.log('file errors', JSON.stringify(errors));
    if (result.welcome || !result.flower || errors.length) process.exitCode = 1;
  } else if (mode === 'entry') {
    let ready = false;
    for (let i = 0; i < 150; i++) {
      ready = await evaluate(
        "!!document.querySelector('#welcome iframe')?.contentWindow.openingTimeline",
      );
      if (ready) break;
      await delay(200);
    }
    if (!ready) throw Error('Opening timeline unavailable');
    await evaluate(
      "document.querySelector('#welcome iframe').contentWindow.openingTimeline.seek(document.querySelector('#welcome iframe').contentWindow.openingTimeline.duration()-.6).pause();true",
    );
    await delay(200);
    const hit = await evaluate(`(()=>{
      const frame=document.querySelector('#welcome iframe'), d=frame.contentDocument;
      const a=d.getElementById('enter-website'),r=a.getBoundingClientRect(),f=frame.getBoundingClientRect();
      return {target:d.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML.slice(0,200),x:f.x+r.x+r.width/2,y:f.y+r.y+r.height/2};
    })()`);
    console.log('entry hit', hit);
    await call('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      x: hit.x,
      y: hit.y,
      button: 'left',
      clickCount: 1,
    });
    await call('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      x: hit.x,
      y: hit.y,
      button: 'left',
      clickCount: 1,
    });
    await delay(1800);
    const state = await evaluate(
      "({welcome:!!document.querySelector('#welcome[open]'),flower:!!document.querySelector('.intro-stage')})",
    );
    console.log('entry result', state, 'errors', JSON.stringify(errors));
    if (state.welcome || !state.flower || errors.length) process.exitCode = 1;
    await call('Page.navigate', { url: base + '/opening/index.html' });
    for (let i = 0; i < 150; i++) {
      if (await evaluate('!!window.openingTimeline')) break;
      await delay(100);
    }
    await evaluate('openingTimeline.seek(openingTimeline.duration()).pause();true');
    const direct = await evaluate(
      "(()=>{const r=document.getElementById('enter-website').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()",
    );
    await call('Input.dispatchMouseEvent', {
      type: 'mousePressed',
      ...direct,
      button: 'left',
      clickCount: 1,
    });
    await call('Input.dispatchMouseEvent', {
      type: 'mouseReleased',
      ...direct,
      button: 'left',
      clickCount: 1,
    });
    await delay(2000);
    const standalone = await evaluate(
      "({url:location.pathname+location.search,flower:!!document.querySelector('.intro-stage'),welcome:!!document.querySelector('#welcome[open]')})",
    );
    console.log('standalone entry result', standalone);
    if (!standalone.flower || standalone.welcome) process.exitCode = 1;
  } else if (mode === 'verify-video') {
    for (let i = 0; i < 100; i++) {
      if (await evaluate("document.querySelector('video')?.readyState>=1")) break;
      await delay(200);
    }
    console.log(
      'video metadata',
      await evaluate(
        "({width:document.querySelector('video').videoWidth,height:document.querySelector('video').videoHeight,duration:document.querySelector('video').duration})",
      ),
    );
    for (const time of [1, 9, 29, 34.5]) {
      console.log(
        'seek',
        await evaluate(`new Promise((resolve,reject)=>{
        const v=document.querySelector('video');v.onseeked=()=>resolve({time:v.currentTime,ready:v.readyState,error:v.error});
        v.currentTime=${time};setTimeout(()=>reject(new Error('Seek timed out')),10000);
      })`),
      );
      const png = await call('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(out, 'video-' + time + '.png'), Buffer.from(png.data, 'base64'));
    }
    console.log('video errors', JSON.stringify(errors));
    if (errors.length) process.exitCode = 1;
  } else if (mode === 'video') {
    for (let i = 0; i < 240 && !recordingDone; i++) {
      await delay(500);
      if (errors.length) throw Error(JSON.stringify(errors));
    }
    if (!recordingDone) throw Error('Video recording timed out');
  } else {
    for (let i = 0; i < 100; i++) {
      if (
        await evaluate(
          "!!document.getElementById('opening-skip') && !!document.getElementById('rose-canvas')",
        )
      )
        break;
      await delay(200);
    }
    console.log(
      'before skip',
      await evaluate(
        "({welcome:!!document.querySelector('#welcome[open]'),canvas:!!document.querySelector('#rose-canvas')})",
      ),
    );
    await evaluate("document.getElementById('opening-skip').click()");
    await delay(4200);
    console.log(
      'after skip',
      await evaluate(
        "({welcome:!!document.querySelector('#welcome[open]'),stage:!!document.querySelector('.intro-stage'),canvas:document.querySelector('#rose-canvas')?.getBoundingClientRect().toJSON()})",
      ),
    );
    console.log('browser errors', JSON.stringify(errors));
    const screenshot = await call('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(out, 'skip-to-flower.png'), Buffer.from(screenshot.data, 'base64'));
    for (const [page, ready, action] of [
      [
        '/home.html',
        "!!document.getElementById('celebrate-birthday')",
        "document.getElementById('celebrate-birthday').click()",
      ],
      [
        '/second.html',
        "!!document.getElementById('blow-candles')",
        "document.getElementById('blow-candles').click()",
      ],
      [
        '/third.html',
        "window.BIRTHDAY?.photos.length > 0 && document.querySelectorAll('.memory-card').length===BIRTHDAY.photos.length",
        "document.querySelector('#memory-grid').lastElementChild.click()",
      ],
    ]) {
      await call('Page.navigate', { url: base + page });
      for (let i = 0; i < 100; i++) {
        if (await evaluate(ready)) break;
        await delay(100);
      }
      const layout = await evaluate(`(async () => {
        const title = document.querySelector('main h1');
        await document.fonts.ready;
        return {
          width: document.documentElement.clientWidth,
          content: document.documentElement.scrollWidth,
          heading: getComputedStyle(title).fontFamily,
          displayFontLoaded: [...document.fonts].some(face => face.family.includes('Cormorant') && face.status === 'loaded')
        };
      })()`);
      console.log('phone layout', page, layout);
      if (layout.content > layout.width || !layout.heading.includes('Cormorant')) throw Error('Chapter layout or heading failed: ' + page);
      if (page === '/third.html') {
        const result = await evaluate(`(() => {
          const grid = document.getElementById('memory-grid');
          const layout = () => [...grid.children].map(card => [card.getAttribute('aria-label'), card.style.left, card.style.top]);
          const before = JSON.stringify(layout());
          document.getElementById('shuffle-memories').click();
          const top = grid.lastElementChild, under = top.previousElementSibling;
          const a = top.getBoundingClientRect(), b = under.getBoundingClientRect();
          if (Math.min(a.right,b.right) <= Math.max(a.left,b.left) || Math.min(a.bottom,b.bottom) <= Math.max(a.top,b.top))
            throw Error('Top two cards do not overlap');
          if (before === JSON.stringify(layout())) throw Error('Shuffle did not change the pile');
          top.scrollIntoView({block:'center', behavior:'instant'});
          const grip = top.querySelector('.paper-grip').getBoundingClientRect();
          const hit = document.elementFromPoint(grip.x+grip.width/2, grip.y+grip.height/2);
          if (hit !== top.querySelector('.paper-grip')) throw Error('Grip covered by ' + hit?.outerHTML.slice(0,150));
          return {x:grip.x+grip.width/2, y:grip.y+grip.height/2, left:top.offsetLeft, top:top.offsetTop, dx:+top.dataset.x > .5 ? -32 : 32, dy:+top.dataset.y > .5 ? -24 : 24};
        })()`);
        await call('Emulation.setTouchEmulationEnabled', {enabled:true});
        await call('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x:result.x,y:result.y}]});
        await call('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x:result.x+result.dx,y:result.y+result.dy}]});
        await call('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]});
        await delay(150);
        const moved = await evaluate("(()=>{const c=document.querySelector('#memory-grid').lastElementChild;return [c.offsetLeft,c.offsetTop]})()");
        if (result.left === moved[0] && result.top === moved[1]) throw Error('Card handle did not move');
        const point = await evaluate("(()=>{const r=document.querySelector('#memory-grid').lastElementChild.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
        await call('Input.dispatchMouseEvent', {type:'mousePressed', ...point, button:'left', clickCount:1});
        await call('Input.dispatchMouseEvent', {type:'mouseReleased', ...point, button:'left', clickCount:1});
        if (!(await evaluate("document.querySelector('#memory-dialog').open"))) throw Error('Raised card did not open');
        await evaluate("document.querySelector('#memory-dialog').close()");
      }
      await evaluate(action);
      await delay(1300);
      console.log(
        'chapter effects',
        page,
        await evaluate(
          "({fireworks:document.querySelectorAll('.celebration-fireworks').length,stars:document.querySelectorAll('.celebration-aura span').length})",
        ),
      );
      if (page === '/home.html') {
        const pic = await call('Page.captureScreenshot', { format: 'png' });
        fs.writeFileSync(path.join(out, 'birthday-fireworks.png'), Buffer.from(pic.data, 'base64'));
      }
    }
    console.log('all chapter errors', JSON.stringify(errors));
    if (errors.length) process.exitCode = 1;
  }
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    ws?.close();
    chrome?.kill();
    server.close();
  });
