/* Process microphone levels on the device. The input is never connected to speakers. */
window.setupBirthdayCandles = function (name, celebrate) {
  const candles = [...document.querySelectorAll('.candle')];
  const scene = document.getElementById('cake-scene');
  const status = document.getElementById('wish-status');
  const mic = document.getElementById('wish-mic');
  const tap = document.getElementById('blow-candles');
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  let remaining, blowsLeft, stream, inputContext, soundContext, frame, request = 0;

  candles.forEach((candle, i) => {
    const row = Math.floor(i / 7);
    candle.style.setProperty('--x', (25 + (i % 7) * 27 + row * 7) + 'px');
    candle.style.setProperty('--base', (136 - row * 12) + 'px');
  });

  function reset() {
    remaining = candles.slice();
    blowsLeft = 2 + Math.floor(Math.random() * 4);
    for (const candle of candles) candle.classList.remove('out');
    scene.setAttribute('aria-label', 'A pink birthday cake with 21 lit candles');
    status.textContent = '21 candles lit. Enable the microphone or tap to blow.';
    tap.textContent = 'Tap to blow';
    mic.hidden = false;
  }

  function stopMic() {
    request++;
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    inputContext?.close().catch(() => {});
    inputContext = null;
    scene.style.removeProperty('--lean');
    mic.textContent = 'Enable microphone';
  }

  function prepareSound() {
    if (!AudioEngine) return;
    soundContext ||= new AudioEngine();
    if (soundContext.state === 'suspended') soundContext.resume().catch(() => {});
  }

  function puffSound(strength) {
    if (!soundContext || document.querySelector('.birthday-sound-toggle')?.getAttribute('aria-pressed') !== 'true') return;
    const ctx = soundContext;
    const duration = .12 + strength * .16;
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    let smooth = 0;
    for (let i = 0; i < samples.length; i++) {
      smooth += (.12 + strength * .12) * (Math.random() * 2 - 1 - smooth);
      samples[i] = smooth * (.1 + strength * .2) * Math.sin(Math.PI * i / samples.length) ** 2;
    }
    const sound = ctx.createBufferSource();
    sound.buffer = buffer;
    sound.connect(ctx.destination);
    sound.onended = () => sound.disconnect();
    sound.start();
  }

  function blow(strength) {
    if (!remaining.length) return;
    // Reserve at least one flame for each remaining puff.
    const count = blowsLeft === 1 ? remaining.length : Math.min(remaining.length - blowsLeft + 1,
      Math.max(1, Math.round(remaining.length / blowsLeft * (.7 + strength * .65))));
    blowsLeft--;
    puffSound(strength);
    for (let i = 0; i < count; i++) {
      const [candle] = remaining.splice(Math.floor(Math.random() * remaining.length), 1);
      candle.style.setProperty('--delay', (i / count * (.35 - strength * .23)) + 's');
      candle.style.setProperty('--fade', (.35 - strength * .22) + 's');
      candle.classList.add('out');
    }
    scene.setAttribute('aria-label', 'A pink birthday cake with ' + remaining.length + ' candles lit');
    if (remaining.length) {
      status.textContent = remaining.length + ' still glowing. Take another breath.';
    } else {
      stopMic();
      mic.hidden = true;
      tap.textContent = 'Make another wish';
      status.textContent = 'May your wish find its way to you, ' + name + '.';
      celebrate();
    }
  }

  async function listen() {
    if (inputContext) {
      stopMic();
      status.textContent = 'Microphone off. You can still tap to blow.';
      return;
    }
    if (!AudioEngine || !navigator.mediaDevices?.getUserMedia) {
      status.textContent = 'Microphone unavailable here. Tap to blow, or open the site over HTTPS.';
      return;
    }
    const token = ++request;
    try {
      prepareSound();
      inputContext = new AudioEngine();
      const ready = inputContext.resume();
      ready.catch(() => {});
      mic.textContent = 'Cancel microphone';
      status.textContent = 'Allow microphone access to blow out the candles.';
      const capture = await navigator.mediaDevices.getUserMedia({audio: {
        echoCancellation: true, autoGainControl: false, noiseSuppression: false
      }});
      if (request !== token) { capture.getTracks().forEach(track => track.stop()); return; }
      stream = capture;
      await ready;
      if (request !== token) return;
      const analyser = inputContext.createAnalyser();
      analyser.fftSize = 1024;
      inputContext.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      const started = performance.now();
      let baseline = 0, calibrationFrames = 0, loudSince = null, quietSince = null, armed = true;
      mic.textContent = 'Turn microphone off';
      status.textContent = 'Listening to the room for a moment…';
      function sample(now) {
        if (token !== request) return;
        analyser.getFloatTimeDomainData(samples);
        let energy = 0;
        for (const value of samples) energy += value * value;
        const level = Math.sqrt(energy / samples.length);
        if (now - started < 650) {
          baseline += (level - baseline) / ++calibrationFrames;
        } else {
          if (calibrationFrames >= 0) {
            status.textContent = 'Blow toward the microphone, then pause between puffs.';
            calibrationFrames = -1;
          }
          const threshold = Math.max(.018, baseline * 2.6);
          const strength = Math.min(1, level / (threshold * 4));
          scene.style.setProperty('--lean', Math.round(strength * 30) + 'deg');
          if (level > threshold) {
            quietSince = null;
            loudSince ??= now;
            if (armed && now - loudSince >= 150) { armed = false; blow(strength); }
          } else {
            loudSince = null;
            if (level < threshold * .75) {
              quietSince ??= now;
              if (now - quietSince > 330) armed = true;
            } else quietSince = null;
          }
        }
        if (token === request) frame = requestAnimationFrame(sample);
      }
      stream.getAudioTracks()[0].onended = () => {
        if (request === token) { stopMic(); status.textContent = 'Microphone disconnected. Tap to blow.'; }
      };
      frame = requestAnimationFrame(sample);
    } catch {
      if (request !== token) return;
      stopMic();
      status.textContent = 'Couldn’t use the microphone. You can still tap to blow.';
    }
  }

  mic.addEventListener('click', listen);
  tap.addEventListener('click', () => {
    if (!remaining.length) return reset();
    prepareSound();
    blow(.6);
  });
  scene.addEventListener('click', () => tap.click());
  function leave() {
    const listening = !!inputContext;
    stopMic();
    if (listening) status.textContent = 'Microphone paused. Enable it again or tap to blow.';
    soundContext?.close().catch(() => {});
    soundContext = null;
  }
  window.addEventListener('pagehide', leave);
  document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); });
  reset();
};
