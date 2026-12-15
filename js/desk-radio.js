// The original range remains the single source of truth for the dial and ECG.
export function initRadio(dialog) {
  const get = selector => dialog.querySelector(selector);
  const range = get('#heart-rate'), freeze = get('#signal-toggle');
  const shell = document.createElement('div');
  shell.className = 'radio-body';
  shell.innerHTML = `
    <div class="radio-handle" aria-hidden="true"></div>
    <div class="radio-face">
      <div class="radio-badge"><i aria-hidden="true"></i></div>
      <div class="radio-grille" aria-hidden="true"><b>xw</b></div>
      <div class="radio-receiver">
        <div class="radio-band" aria-hidden="true">
          <strong>FM</strong><span>88</span><span>92</span><span>96</span><span>100</span><span>104</span><span>108</span>
          <i></i>
        </div>
      </div>
      <div class="radio-buttons">
        <button type="button" class="radio-audio" aria-pressed="false"></button>
      </div>
      <div class="radio-tuner">
        <div class="radio-number"></div>
        <div class="radio-dial"><i aria-hidden="true"></i></div>
      </div>
    </div>`;
  dialog.append(shell);
  get('.radio-badge').append(get('.eyebrow'));
  get('.radio-receiver').append(get('.signal-display'));
  get('.radio-buttons').prepend(freeze);
  get('.radio-number').append(get('.signal-controls label'),get('.dialog-lead'));
  get('.radio-dial').append(range);
  shell.append(get('.close-button'));
  const dial = get('.radio-dial'), audio = get('.radio-audio');
  const min = Number(range.min), max = Number(range.max);
  let context, timer, error = false;
  const text = (en, zh) => window.SitePreferences?.language === 'zh' ? zh : en;
  function localize() {
    range.setAttribute('aria-label', text('Simulated heart rate in beats per minute', '模拟心率，每分钟心跳次数'));
    get('#signal-canvas').setAttribute('aria-label', text('Simulated ECG', '模拟心电图'));
    audio.textContent = error ? text('Audio unavailable','音频不可用') :
      context ? text('Mute sound', '静音') : text('Play heartbeat','播放心跳声');
    audio.setAttribute('aria-pressed',String(Boolean(context)));
  }
  function tune() {
    const fraction = (Number(range.value) - min) / (max - min);
    shell.style.setProperty('--radio-turn', (fraction * 270 - 135) + 'deg');
    shell.style.setProperty('--radio-frequency', (10 + 84 * fraction) + '%');
  }
  range.addEventListener('input', tune);
  // Capture outside the rim, and avoid snapping at the dead zone below 6 o'clock.
  let lastAngle;
  function turn(event) {
    const box = dial.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2, y = event.clientY - box.top - box.height / 2;
    if (Math.hypot(x,y) < box.width * .1) return;
    const angle = Math.atan2(x, -y) * 180 / Math.PI;
    if (lastAngle != null && Math.abs(angle - lastAngle) > 180) return;
    lastAngle = angle;
    const value = Math.round(min + Math.max(0, Math.min(1, (angle + 135) / 270)) * (max - min));
    if (Number(range.value) !== value) {
      range.value = value;
      range.dispatchEvent(new Event('input',{ bubbles:true }));
    }
  }
  dial.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    event.preventDefault(); range.focus({ preventScroll:true });
    dial.setPointerCapture(event.pointerId); lastAngle = null; turn(event);
  });
  dial.addEventListener('pointermove', event => { if (dial.hasPointerCapture(event.pointerId)) turn(event); });
  dial.addEventListener('lostpointercapture', () => range.dispatchEvent(new Event('change',{ bubbles:true })));

  // Two soft, short pulses. No audio context exists before explicit activation.
  function stop() {
    clearTimeout(timer);
    context?.close().catch(() => {});
    context = null; localize();
  }
  function beat() {
    if (!context || !dialog.open || document.hidden) { stop(); return; }
    const interval = 60 / Number(range.value);
    for (const [delay, hz, volume] of [[0,113,.12],[interval * .3,139,.065]]) {
      const start = context.currentTime + delay;
      const oscillator = context.createOscillator(), gain = context.createGain();
      oscillator.frequency.setValueAtTime(hz,start);
      oscillator.frequency.exponentialRampToValueAtTime(54,start + .115);
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(volume,start + .015);
      gain.gain.exponentialRampToValueAtTime(.0001,start + .15);
      oscillator.connect(gain); gain.connect(context.destination);
      oscillator.start(start); oscillator.stop(start + .16);
    }
    timer = setTimeout(beat,interval * 1000);
  }
  audio.addEventListener('click', async () => {
    if (context) { stop(); return; }
    error = false;
    let active;
    try {
      active = new AudioContext();
      context = active; localize();
      await active.resume();
      if (active === context) beat();
    } catch {
      if (!active || active === context) { error = true; stop(); }
    }
  });
  dialog.addEventListener('close', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
  window.addEventListener('blur', stop);
  window.addEventListener('xw:languagechange', localize);
  tune(); localize();
}
