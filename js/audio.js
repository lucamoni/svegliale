let audioCtx = null;
let soundTimer = null;

function ensureAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
}

function playTone(freq, duration, type = 'triangle', gainVal = 0.45, startOffset = 0) {
  ensureAudioCtx();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  const t = audioCtx.currentTime + startOffset;
  gain.gain.setValueAtTime(0.001, t);
  gain.gain.linearRampToValueAtTime(gainVal, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

function playSoundPattern(soundType) {
  if (soundType === 'melodia') {
    [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((n, i) => playTone(n, 0.22, 'triangle', 0.55, i * 0.22));
  } else if (soundType === 'energica') {
    [440, 554.37, 659.25, 880, 659.25, 880].forEach((n, i) => playTone(n, 0.18, 'square', 0.3, i * 0.18));
  } else {
    playTone(980, 0.15, 'sawtooth', 0.35, 0);
    playTone(980, 0.15, 'sawtooth', 0.35, 0.22);
    playTone(1180, 0.22, 'sawtooth', 0.4, 0.44);
  }
}

function startAlarmSound(soundType) {
  playSoundPattern(soundType);
  soundTimer = setInterval(() => playSoundPattern(soundType), 1600);
}

function stopAlarmSound() {
  if (soundTimer) {
    clearInterval(soundTimer);
    soundTimer = null;
  }
}

function previewSelectedSound() {
  playSoundPattern(document.getElementById('alarmSound').value);
}
