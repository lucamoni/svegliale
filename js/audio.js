let audioCtx = null;
let soundTimer = null;
let audioUnlocked = false;

function ensureAudioCtx() {
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

// Sblocca Web Audio su iOS Safari al primo tocco dell'utente
function unlockAudioOnFirstGesture() {
  if (audioUnlocked) return;
  const unlock = () => {
    const ctx = ensureAudioCtx();
    if (ctx) {
      try {
        const buffer = ctx.createBuffer(1, 1, 22050);
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.connect(ctx.destination);
        src.start(0);
        audioUnlocked = true;
      } catch (e) {}
    }
    document.removeEventListener('touchstart', unlock);
    document.removeEventListener('click', unlock);
  };
  document.addEventListener('touchstart', unlock, { passive: true });
  document.addEventListener('click', unlock, { passive: true });
}

function playTone(freq, duration, type = 'triangle', gainVal = 0.45, startOffset = 0) {
  const ctx = ensureAudioCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.connect(gain);
  gain.connect(ctx.destination);
  const t = ctx.currentTime + startOffset;
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(gainVal, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

function playSoundPattern(soundType) {
  if (soundType === 'melodia') {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((n, i) =>
      playTone(n, 0.22, 'triangle', 0.55, i * 0.22)
    );
  } else if (soundType === 'energica') {
    [440, 554.37, 659.25, 880, 659.25, 880].forEach((n, i) =>
      playTone(n, 0.18, 'square', 0.3, i * 0.18)
    );
  } else {
    playTone(980, 0.15, 'sawtooth', 0.35, 0);
    playTone(980, 0.15, 'sawtooth', 0.35, 0.22);
    playTone(1180, 0.22, 'sawtooth', 0.4, 0.44);
  }
}

function startAlarmSound(soundType) {
  stopAlarmSound();
  playSoundPattern(soundType);
  if (navigator.vibrate) {
    try { navigator.vibrate([300, 150, 300]); } catch (e) {}
  }
  soundTimer = setInterval(() => {
    playSoundPattern(soundType);
    if (navigator.vibrate) {
      try { navigator.vibrate([300, 150, 300]); } catch (e) {}
    }
  }, 1600);
}

function stopAlarmSound() {
  if (soundTimer) {
    clearInterval(soundTimer);
    soundTimer = null;
  }
  if (navigator.vibrate) {
    try { navigator.vibrate(0); } catch (e) {}
  }
}

function previewSelectedSound() {
  const sel = document.getElementById('alarmSound');
  const btn = document.getElementById('previewSoundBtn');
  if (sel) playSoundPattern(sel.value);
  if (btn) {
    btn.textContent = '🔊';
    clearTimeout(window.__previewTimer);
    window.__previewTimer = setTimeout(() => { btn.textContent = '▶'; }, 1200);
  }
}
