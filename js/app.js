const MORNING_QUOTES = [
  'Estote Parati, Capo! Il reparto (e il caffè) ti aspettano! ☕⚜️',
  'Forza futura Doc! Ogni esame è un passo verso il camice! 🩺📚',
  'Zaino in spalla e stetoscopio pronto: oggi spacchi tutto! 🐾🧭',
  'Buona Caccia oggi, Ale! Niente pisolino, sei già in piedi! 🏕️☀️',
  'Un cucciolo alla volta, un esame alla volta: vai fortissimo! 🐶🩺',
  'Il sentiero migliore inizia sempre con un bel caffè caldo! ☕🌲',
  'Futura veterinaria all’opera: oggi il mondo ha bisogno di te! 🐾💚',
  'Capo Reparto sveglia prima del sole (o quasi!): bravissima Ale! ⚜️✨',
  'Ogni mattina vinta è una tacca in più sul tuo bastone scout! 🧭🔥',
  'Stetoscopio nel cuore, fazzolettone al collo: si parte! 🩺⚜️',
  'Anche oggi hai battuto il piumone 1 a 0! Buona giornata Ale! 🏆☀️',
  'Studio, passione e un sorriso: non ti ferma nessuno! 📚🐾'
];

const HISTORY_KEY = 'svegliale_regalo_history_v1';
const WEEK_DAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];

function getIsoDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getTimeHHMM(d = new Date()) {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function loadHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(HISTORY_KEY));
    if (parsed && typeof parsed === 'object' && parsed.days) return parsed;
  } catch (e) {}
  return { days: {}, bestStreak: 0 };
}

function saveHistory(hist) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(hist));
}

function computeStreak(daysObj, refDate = new Date()) {
  let count = 0;
  const cursor = new Date(refDate);
  const todayIso = getIsoDate(cursor);

  // Se oggi non ha ancora timbrato, contiamo da ieri per non azzerare la serie prima del risveglio
  if (!daysObj[todayIso]) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (daysObj[getIsoDate(cursor)]) {
    count++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return count;
}

function getQuoteForToday() {
  const now = new Date();
  const seed = now.getFullYear() * 1000 + (now.getMonth() + 1) * 40 + now.getDate();
  return MORNING_QUOTES[seed % MORNING_QUOTES.length];
}

function getGreeting(h) {
  if (h >= 5 && h < 12) return 'Buongiorno Ale! ☀️';
  if (h >= 12 && h < 18) return 'Buon pomeriggio Ale! 🐾';
  return 'Buonasera Ale! 🌙';
}

function updateClock() {
  const now = new Date();
  document.getElementById('liveClock').textContent = getTimeHHMM(now);
  document.getElementById('heroGreeting').textContent = getGreeting(now.getHours());
  document.getElementById('liveDate').textContent = now.toLocaleDateString('it-IT', {
    weekday: 'long', day: 'numeric', month: 'long'
  });
}

function renderDashboard() {
  const hist = loadHistory();
  const todayIso = getIsoDate();
  const todayTime = hist.days[todayIso];
  const streak = computeStreak(hist.days);
  const total = Object.keys(hist.days).length;
  const best = Math.max(hist.bestStreak || 0, streak);

  document.getElementById('streakVal').textContent = streak;
  document.getElementById('bestVal').textContent = best;
  document.getElementById('totalVal').textContent = total;
  document.getElementById('headerStreakChip').textContent = `🔥 ${streak}g`;
  document.getElementById('dailyQuote').textContent = getQuoteForToday();

  const hero = document.getElementById('heroCard');
  const badge = document.getElementById('todayStatusBadge');
  if (todayTime) {
    hero.classList.add('won');
    badge.textContent = `✅ Sveglia vinta oggi alle ${todayTime}!`;
  } else {
    hero.classList.remove('won');
    badge.textContent = '🏷️ Tocca il Tag NFC al risveglio';
  }

  renderWeekGrid(hist.days);
}

function renderWeekGrid(daysObj) {
  const now = new Date();
  const jsDay = now.getDay(); // 0=Dom .. 6=Sab
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  const todayIso = getIsoDate(now);

  const grid = document.getElementById('weekGrid');
  grid.innerHTML = WEEK_DAYS.map((lbl, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const iso = getIsoDate(d);
    const done = Boolean(daysObj[iso]);
    const isToday = iso === todayIso;
    return `
      <div class="week-day ${done ? 'done' : ''} ${isToday ? 'today' : ''}">
        <div class="week-dot">${done ? '🐾' : '·'}</div>
        <div class="week-lbl">${lbl}</div>
      </div>
    `;
  }).join('');
}

function recordWakeup(showCelebration = true) {
  const now = new Date();
  const todayIso = getIsoDate(now);
  const timeStr = getTimeHHMM(now);
  const hist = loadHistory();

  if (!hist.days[todayIso]) {
    hist.days[todayIso] = timeStr;
  }
  const streak = computeStreak(hist.days, now);
  hist.bestStreak = Math.max(hist.bestStreak || 0, streak);
  saveHistory(hist);
  renderDashboard();

  if (showCelebration) {
    document.getElementById('gmTime').textContent = `Sveglia vinta alle ${hist.days[todayIso]}!`;
    document.getElementById('gmStreakBadge').textContent = `🔥 Serie: ${streak} giorn${streak === 1 ? 'o' : 'i'} di fila!`;
    document.getElementById('gmQuote').textContent = MORNING_QUOTES[Math.floor(Math.random() * MORNING_QUOTES.length)];
    document.getElementById('goodMorningOverlay').classList.add('open');
  }
}

function handleNfcUrlParam() {
  const params = new URLSearchParams(window.location.search);
  const nfcVal = params.get('nfc');
  if (!nfcVal) return;
  window.history.replaceState({}, document.title, window.location.pathname);
  recordWakeup(true);
}

function simulateWakeup() {
  switchTab('tabToday');
  recordWakeup(true);
}

function closeGoodMorning() {
  document.getElementById('goodMorningOverlay').classList.remove('open');
}

function switchTab(tabId) {
  document.querySelectorAll('.tab-view').forEach(v => v.classList.toggle('active', v.id === tabId));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function openMemoryModal() {
  setupMemoryGame();
  document.getElementById('memoryModal').classList.add('open');
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

function handleBackdropClick(event, id) {
  if (event.target && event.target.id === id) closeModal(id);
}

function getCleanNfcUrl() {
  const path = window.location.pathname.replace(/index\.html$/i, '');
  const norm = path.endsWith('/') ? path : `${path}/`;
  return `${window.location.origin}${norm}?nfc=stop`;
}

function copyNfcUrl() {
  const url = getCleanNfcUrl();
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(url)
      .then(() => showToast('URL NFC copiato! 📋'))
      .catch(() => showToast('Copia il link manualmente'));
  } else {
    showToast('Copia il link manualmente');
  }
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('visible');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => t.classList.remove('visible'), 2600);
}

function init() {
  const urlBox = document.getElementById('nfcUrlBox');
  if (urlBox) urlBox.textContent = getCleanNfcUrl();
  updateClock();
  setInterval(updateClock, 1000);
  renderDashboard();
  handleNfcUrlParam();

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeGoodMorning();
      closeModal('memoryModal');
    }
  });
}

init();
