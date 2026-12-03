/* Shared optional controls. Requires a .study-preferences container with #study-theme and #study-audio buttons. */
(() => {
  const themeButton = document.querySelector('#study-theme');
  const audioButton = document.querySelector('#study-audio');
  const status = document.querySelector('#study-audio-status');
  if (!themeButton || !audioButton) return;

  const safelyGet = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const safelySet = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  function setTheme(enabled) {
    document.body.classList.toggle('dark', enabled);
    themeButton.setAttribute('aria-pressed', String(enabled));
    themeButton.setAttribute('aria-label', enabled ? 'Turn off dark mode' : 'Turn on dark mode');
    themeButton.textContent = enabled ? '☀ Light' : '☾ Dark';
    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.content = enabled ? '#191923' : '#f7f6f1';
    safelySet('fraction-dark-mode', String(enabled));
  }
  setTheme(safelyGet('fraction-dark-mode') === 'true');
  themeButton.addEventListener('click', () => setTheme(!document.body.classList.contains('dark')));

  let context = null;
  let master = null;
  let oscillators = [];
  let isPlaying = false;
  function setAudioButton(playing) {
    isPlaying = playing;
    audioButton.setAttribute('aria-pressed', String(playing));
    audioButton.setAttribute('aria-label', playing ? 'Turn off ambient study tones' : 'Turn on ambient study tones');
    audioButton.textContent = playing ? '♫ Sound off' : '♫ Study sounds';
    if (status) status.textContent = playing ? 'Soft ambient study tones are on. Use the same button to stop.' : 'Study sounds are off.';
  }
  async function startAudio() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) { if (status) status.textContent = 'Audio is not available in this browser.'; return; }
    try {
      context = new AudioContext();
      await context.resume();
      master = context.createGain();
      master.gain.value = 0.0001;
      master.connect(context.destination);
      [[174.61, .012], [220, .008], [261.63, .006]].forEach(([frequency, volume], index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = index === 0 ? 'sine' : 'triangle';
        oscillator.frequency.value = frequency;
        gain.gain.value = volume;
        oscillator.connect(gain);
        gain.connect(master);
        oscillator.start();
        oscillators.push(oscillator);
      });
      master.gain.setTargetAtTime(.32, context.currentTime, 1.2);
      setAudioButton(true);
    } catch {
      if (context) context.close();
      context = null;
      if (status) status.textContent = 'Could not start audio. Please try again.';
    }
  }
  async function stopAudio() {
    if (!context) { setAudioButton(false); return; }
    master.gain.setTargetAtTime(.0001, context.currentTime, .25);
    const oldContext = context;
    const oldOscillators = oscillators;
    context = null;
    master = null;
    oscillators = [];
    setAudioButton(false);
    window.setTimeout(() => {
      oldOscillators.forEach(oscillator => { try { oscillator.stop(); } catch {} });
      oldContext.close().catch(() => {});
    }, 900);
  }
  audioButton.addEventListener('click', () => isPlaying ? stopAudio() : startAudio());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && isPlaying) stopAudio();
  });
})();
