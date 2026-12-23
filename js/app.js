const MORNING_QUOTES = [
  'Buongiorno more! Un caffè caldo, un sorriso e oggi spacchi tutto! ☕💙',
  'Anche oggi hai battuto il piumone 1 a 0! Buona giornata more! 🏆☀️',
  'Alzata! Il letto ti aspetta stasera, adesso vai a brillare! ✨💙',
  'Buongiorno more! Ricordati che sei fortissima, anche alle 7 del mattino! 💙☀️',
  'Primo traguardo della giornata raggiunto: sei in piedi! Ora caffè! ☕✨',
  'Ogni mattina con il piede giusto è già metà della vittoria. Buongiorno more! 💙',
  'Un passo alla volta e oggi sarà una bellissima giornata! ☀️💙',
  'Sveglia vinta! Ti auguro una giornata piena di cose belle, more! 💙✨',
  'Fuori dal letto e dritta verso il caffè: bravissima Ale! ☕💙',
  'Buongiorno more! Che oggi ti porti tanta energia e mille sorrisi! ☀️💙'
];

const HISTORY_KEY = 'svegliale_regalo_history_v1';
const WEEK_DAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'];
// Messaggi di Natale visibili fino al 6 gennaio 2027 alle 23:59:59
const CHRISTMAS_END = new Date(2027, 0, 6, 23, 59, 59);

function isChristmasActive(now = new Date()) {
  return now <= CHRISTMAS_END;
}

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
  if (!daysObj[getIsoDate(cursor)]) {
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
  if (h >= 5 && h < 12) return 'Buongiorno more! 💙';
  if (h >= 12 && h < 18) return 'Buon pomeriggio more! 💙';
  return 'Buonasera more! 💙';
}

function updateClock() {
  const now = new Date();
  document.getElementById('liveClock').textContent = getTimeHHMM(now);
  document.getElementById('heroGreeting').textContent = getGreeting(now.getHours());
  document.getElementById('liveDate').textContent = now.toLocaleDateString('it-IT', {
    weekday: 'long', day: 'numeric', month: 'long'
  });
}

function applyChristmasVisibility(now = new Date()) {
  const xmas = isChristmasActive(now);
  const giftLetter = document.getElementById('giftLetterCard');
  const giftIco = document.getElementById('giftTabIco');
  const giftLbl = document.getElementById('giftTabLbl');

  if (giftLetter) giftLetter.style.display = xmas ? '' : 'none';
  if (giftIco) giftIco.textContent = xmas ? '🎄' : '📲';
  if (giftLbl) giftLbl.textContent = xmas ? 'Regalo' : 'AlarmK';
}

function renderDashboard() {
  const now = new Date();
  applyChristmasVisibility(now);

  const hist = loadHistory();
  const todayIso = getIsoDate(now);
  const todayTime = hist.days[todayIso];
  const streak = computeStreak(hist.days, now);
  const total = Object.keys(hist.days).length;
  const best = Math.max(hist.bestStreak || 0, streak);

  document.getElementById('streakVal').textContent = streak;
  document.getElementById('bestVal').textContent = best;
  document.getElementById('totalVal').textContent = total;
  document.getElementById('headerStreakChip').textContent = `🔥 ${streak}g`;
  document.getElementById('dailyQuote').textContent = getQuoteForToday();

  const hero = document.getElementById('heroCard');
  const badge = document.getElementById('todayStatusBadge');
  const checkinBtn = document.getElementById('checkinBtn');
  if (todayTime) {
    hero.classList.add('won');
    badge.textContent = `✅ Sveglia vinta oggi alle ${todayTime}! 💙`;
    if (checkinBtn) checkinBtn.textContent = '✅ Fatto oggi!';
  } else {
    hero.classList.remove('won');
    badge.textContent = '☀️ Buongiorno Ale! 💙';
    if (checkinBtn) checkinBtn.textContent = '💙 Sono sveglia!';
  }

  renderWeekGrid(hist.days);
}

function renderWeekGrid(daysObj) {
  const now = new Date();
  const jsDay = now.getDay();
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
        <div class="week-dot">${done ? '💙' : '·'}</div>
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

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('visible');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => t.classList.remove('visible'), 2600);
}

function init() {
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
