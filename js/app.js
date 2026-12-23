const DEFAULT_ALARMS = [
  { id: 1, time: '07:15', label: 'Lezione & Studio Vet 📚🐾', days: [1, 2, 3, 4, 5], sound: 'melodia', mission: 'nfc', enabled: true },
  { id: 2, time: '06:30', label: 'Uscita di Reparto ⚜️🏕️', days: [6, 0], sound: 'energica', mission: 'memory', enabled: false }
];

const WAKE_MESSAGES = [
  'Estote Parati, Capo! Il reparto (e il caffè) ti aspettano! ☕⚜️',
  'Forza futura Doc! Ogni esame è un passo verso il camice! 🩺📚',
  'Zaino in spalla e stetoscopio pronto: si parte! 🐾🧭',
  'Buona Caccia oggi, Ale! Niente pisolino! 🏕️☀️',
  'Un passo alla volta: oggi spacchi tutto, futura veterinaria! 🐶🩺'
];

const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
const STORAGE_KEY = 'svegliale_vet_scout_alarms_v1';
const STREAK_KEY = 'svegliale_morning_streak_v1';
const IOS_SHORTCUT_NAME = 'Imposta SvegliAle';

let alarms = loadAlarms();
let activeAlarm = null;
let lastTriggeredKey = '';
let wakeLock = null;
let isNightMode = false;
let selectedDays = [1, 2, 3, 4, 5];
let lastDeletedAlarm = null;

function init() {
  unlockAudioOnFirstGesture();
  renderDaysSelector();
  renderAlarms();
  updateStreakUI();
  updateClock();
  setInterval(updateClock, 1000);
  loadNfcSettings();
  updateNotifUI();
  handleNfcUrlParam();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && alarms.some(a => a.enabled)) {
      const banner = document.getElementById('warnBanner');
      if (banner) banner.classList.add('visible');
      sendLocalNotification(
        '⚠️ SvegliAle! in pausa',
        'Riapri l’app e attiva la Modalità Comodino così la sveglia suonerà di sicuro!'
      );
    } else if (!document.hidden && isNightMode) {
      requestWakeLock();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal('alarmModal');
      closeGoodMorning();
    }
  });

  setupEmergencyHold();
}

// Navigazione a Tab
function switchTab(tabId) {
  document.querySelectorAll('.tab-view').forEach(v => v.classList.toggle('active', v.id === tabId));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tabId));
  if (tabId === 'tabNfc') renderNfcLinks();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function dismissWarnBanner() {
  const banner = document.getElementById('warnBanner');
  if (banner) banner.classList.remove('visible');
}

// Notifiche locali
function updateNotifUI() {
  const statusEl = document.getElementById('notifStatusText');
  const btn = document.getElementById('notifBtn');
  if (!statusEl || !btn) return;
  if (!('Notification' in window)) {
    statusEl.textContent = '🔕 Avvisi non supportati qui';
    btn.style.display = 'none';
    return;
  }
  if (Notification.permission === 'granted') {
    statusEl.textContent = '✅ Avvisi in background attivi';
    btn.textContent = 'Testa';
    btn.style.display = 'inline-flex';
  } else if (Notification.permission === 'denied') {
    statusEl.textContent = '⚠️ Avvisi bloccati in Impostazioni';
    btn.style.display = 'none';
  } else {
    statusEl.textContent = '🔔 Avvisi in background';
    btn.textContent = 'Attiva';
    btn.style.display = 'inline-flex';
  }
}

function requestNotifPermission() {
  if (!('Notification' in window)) return;
  if (Notification.permission === 'granted') {
    sendLocalNotification('SvegliAle! 🐾⚜️', 'Notifiche funzionanti! Buona Caccia!');
    return;
  }
  Notification.requestPermission().then(perm => {
    updateNotifUI();
    if (perm === 'granted') {
      showToast('Avvisi attivati! 🔔');
      sendLocalNotification('SvegliAle! 🐾⚜️', 'Ti avviserò se metti l’app in background!');
    }
  });
}

function sendLocalNotification(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    if (navigator.serviceWorker && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready.then(reg => {
        reg.showNotification(title, { body, icon: './assets/icons/icon.png', tag: 'svegliale-bg' });
      });
    } else {
      new Notification(title, { body, icon: './assets/icons/icon.png' });
    }
  } catch (e) {}
}

// Calcolo reale della prossima occorrenza
function getNextOccurrence(alarm, now = new Date()) {
  if (!alarm || !alarm.enabled || !alarm.time) return null;
  const [hStr, mStr] = alarm.time.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;

  for (let offset = 0; offset <= 7; offset++) {
    const candidate = new Date(now);
    candidate.setDate(now.getDate() + offset);
    candidate.setHours(h, m, 0, 0);
    if (candidate <= now) continue;
    if (alarm.days.length === 0 || alarm.days.includes(candidate.getDay())) {
      return candidate;
    }
  }
  return null;
}

function formatNextAlarmSummary(alarm, nextDate, now = new Date()) {
  const diffMin = Math.max(1, Math.round((nextDate - now) / 60000));
  const hours = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  const rel = hours >= 24
    ? `tra ${Math.floor(hours / 24)}g ${hours % 24}h`
    : hours > 0
    ? `tra ${hours}h ${mins}m`
    : `tra ${mins}m`;

  const todayStr = now.toDateString();
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  const dayLabel = nextDate.toDateString() === todayStr
    ? 'Oggi'
    : nextDate.toDateString() === tomorrow.toDateString()
    ? 'Domani'
    : DAY_NAMES[nextDate.getDay()];

  return `⏰ ${dayLabel} ${alarm.time} • ${rel}`;
}

function formatDaysShort(days) {
  if (!days || days.length === 0) return 'Una volta';
  if (days.length === 7) return 'Ogni giorno';
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.length === 5 && sorted.join(',') === '1,2,3,4,5') return 'Lun–Ven';
  if (sorted.length === 2 && sorted.join(',') === '0,6') return 'Weekend';
  return [1, 2, 3, 4, 5, 6, 0].filter(d => days.includes(d)).map(d => DAY_NAMES[d]).join(', ');
}

function getGreetingForHour(h) {
  if (h >= 5 && h < 12) return 'Buongiorno Ale ☀️';
  if (h >= 12 && h < 18) return 'Buon pomeriggio Ale 🐾';
  return 'Buonasera Ale 🌙';
}

// Orologio & controllo sveglie
function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const currentHHMM = `${hh}:${mm}`;

  document.getElementById('liveClockHM').textContent = currentHHMM;
  document.getElementById('liveClockS').textContent = `:${ss}`;
  document.getElementById('nightClock').textContent = currentHHMM;
  document.getElementById('heroGreeting').textContent = getGreetingForHour(now.getHours());
  document.getElementById('liveDate').textContent = now.toLocaleDateString('it-IT', {
    weekday: 'long', day: 'numeric', month: 'long'
  });

  if (ss === '00') {
    updateNextAlarmPill(now);
  }

  if (!activeAlarm) {
    const day = now.getDay();
    const key = `${now.toDateString()}-${currentHHMM}`;
    if (key !== lastTriggeredKey) {
      const match = alarms.find(
        a => a.enabled && a.time === currentHHMM && (a.days.length === 0 || a.days.includes(day))
      );
      if (match) {
        lastTriggeredKey = key;
        if (match.days.length === 0) {
          match.enabled = false;
          saveAlarmsToStorage();
          renderAlarms();
        }
        triggerAlarm(match);
      }
    }
  }
}

function updateNextAlarmPill(now = new Date()) {
  const pill = document.getElementById('nextAlarmPill');
  const nightNext = document.getElementById('nightNextAlarm');
  const nightTabNext = document.getElementById('nightTabNext');

  const upcoming = alarms
    .filter(a => a.enabled)
    .map(a => ({ alarm: a, date: getNextOccurrence(a, now) }))
    .filter(x => x.date !== null)
    .sort((a, b) => a.date - b.date);

  if (upcoming.length === 0) {
    const emptyText = 'Nessuna sveglia attiva';
    if (pill) pill.textContent = emptyText;
    if (nightNext) nightNext.textContent = emptyText;
    if (nightTabNext) nightTabNext.textContent = emptyText;
  } else {
    const best = upcoming[0];
    const summary = formatNextAlarmSummary(best.alarm, best.date, now);
    if (pill) pill.textContent = summary;
    if (nightNext) nightNext.textContent = `${summary} • ${best.alarm.label}`;
    if (nightTabNext) nightTabNext.textContent = `${summary} • ${best.alarm.label}`;
  }
}

// Sveglie CRUD
function loadAlarms() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : DEFAULT_ALARMS;
    return Array.isArray(parsed) ? parsed : DEFAULT_ALARMS;
  } catch (e) {
    return DEFAULT_ALARMS;
  }
}

function saveAlarmsToStorage() {
  alarms.sort((a, b) => a.time.localeCompare(b.time));
  localStorage.setItem(STORAGE_KEY, JSON.stringify(alarms));
}

function renderAlarms() {
  const list = document.getElementById('alarmsList');
  const activeCount = alarms.filter(a => a.enabled).length;
  document.getElementById('alarmCount').textContent = `${activeCount} attiv${activeCount === 1 ? 'a' : 'e'}`;
  updateNextAlarmPill();

  if (alarms.length === 0) {
    list.innerHTML = `<div class="empty-state">Nessuna sveglia impostata.<br>Tocca <strong>+</strong> in alto a destra per aggiungerne una.</div>`;
    return;
  }

  list.innerHTML = alarms.map(a => {
    const daysLabel = formatDaysShort(a.days);
    const missionHtml = a.mission === 'nfc'
      ? `<span class="mission-dot">🏷️ NFC</span>`
      : a.mission === 'memory'
      ? `<span class="mission-dot memory">🧠 Memory</span>`
      : `<span class="mission-dot simple">✨ Semplice</span>`;

    return `
      <div class="alarm-card ${a.enabled ? '' : 'disabled'}" onclick="openAlarmModal(${a.id})">
        <div class="alarm-main">
          <div class="alarm-time">${escapeHtml(a.time)}</div>
          <div class="alarm-label">${escapeHtml(a.label || 'Sveglia')}</div>
          <div class="alarm-sub">
            <span>${daysLabel}</span>
            ${missionHtml}
          </div>
        </div>
        <label class="switch" onclick="event.stopPropagation()">
          <input type="checkbox" ${a.enabled ? 'checked' : ''} onchange="toggleAlarm(${a.id})">
          <span class="slider"></span>
        </label>
      </div>
    `;
  }).join('');
}

function toggleAlarm(id) {
  const a = alarms.find(x => x.id === id);
  if (a) {
    a.enabled = !a.enabled;
    saveAlarmsToStorage();
    renderAlarms();
    showToast(a.enabled ? `Sveglia ${a.time} attivata 🐾` : `Sveglia ${a.time} spenta`);
  }
}

function deleteAlarm(id) {
  const target = alarms.find(x => x.id === id);
  if (!target) return;
  lastDeletedAlarm = { ...target, days: [...target.days] };
  alarms = alarms.filter(x => x.id !== id);
  saveAlarmsToStorage();
  renderAlarms();
  showToast(`Sveglia ${target.time} eliminata`, true);
}

function deleteEditingAlarm() {
  const id = Number(document.getElementById('editAlarmId').value);
  if (!id) return;
  closeModal('alarmModal');
  deleteAlarm(id);
}

function undoLastDelete() {
  if (!lastDeletedAlarm) return;
  alarms.push(lastDeletedAlarm);
  lastDeletedAlarm = null;
  saveAlarmsToStorage();
  renderAlarms();
  showToast('Sveglia ripristinata 🐾');
}

function renderDaysSelector() {
  document.getElementById('daysSelector').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => `
    <button type="button" class="day-btn ${selectedDays.includes(d) ? 'active' : ''}" onclick="toggleDay(${d})">${DAY_NAMES[d]}</button>
  `).join('');
}

function toggleDay(d) {
  selectedDays = selectedDays.includes(d) ? selectedDays.filter(x => x !== d) : [...selectedDays, d];
  renderDaysSelector();
}

function applyDayPreset(preset) {
  if (preset === 'weekdays') selectedDays = [1, 2, 3, 4, 5];
  else if (preset === 'weekend') selectedDays = [6, 0];
  else if (preset === 'all') selectedDays = [1, 2, 3, 4, 5, 6, 0];
  else selectedDays = [];
  renderDaysSelector();
}

function syncAlarmToIphone(time) {
  if (!time) return;
  const shortcutUrl = `shortcuts://run-shortcut?name=${encodeURIComponent(IOS_SHORTCUT_NAME)}&input=text&text=${encodeURIComponent(time)}`;
  showToast(`Imposto ${time} nell'Orologio di iPhone... 📲`);
  setTimeout(() => {
    window.location.href = shortcutUrl;
  }, 150);
}

function openAlarmModal(id = null) {
  document.getElementById('editAlarmId').value = id || '';
  const deleteBtn = document.getElementById('deleteAlarmBtn');
  const syncCheckbox = document.getElementById('syncIosOnSave');

  if (id) {
    const a = alarms.find(x => x.id === id);
    if (!a) return;
    document.getElementById('alarmModalTitle').textContent = 'Modifica sveglia';
    document.getElementById('alarmTime').value = a.time;
    document.getElementById('alarmLabel').value = a.label;
    document.getElementById('alarmSound').value = a.sound;
    document.getElementById('alarmMission').value = a.mission;
    selectedDays = [...a.days];
    if (deleteBtn) deleteBtn.style.display = 'inline-flex';
    if (syncCheckbox) syncCheckbox.checked = true;
  } else {
    document.getElementById('alarmModalTitle').textContent = 'Nuova sveglia';
    document.getElementById('alarmTime').value = '07:15';
    document.getElementById('alarmLabel').value = '';
    document.getElementById('alarmSound').value = 'melodia';
    document.getElementById('alarmMission').value = 'nfc';
    selectedDays = [1, 2, 3, 4, 5];
    if (deleteBtn) deleteBtn.style.display = 'none';
    if (syncCheckbox) syncCheckbox.checked = true;
  }
  renderDaysSelector();
  document.getElementById('alarmModal').classList.add('open');
}

function saveAlarm() {
  const id = document.getElementById('editAlarmId').value;
  const time = document.getElementById('alarmTime').value || '07:15';
  const label = document.getElementById('alarmLabel').value.trim() || 'Sveglia Ale! 🐾⚜️';
  const sound = document.getElementById('alarmSound').value;
  const mission = document.getElementById('alarmMission').value;
  const shouldSyncIos = Boolean(document.getElementById('syncIosOnSave')?.checked);

  if (id) {
    const a = alarms.find(x => x.id === Number(id));
    if (a) {
      a.time = time;
      a.label = label;
      a.days = [...selectedDays];
      a.sound = sound;
      a.mission = mission;
      a.enabled = true;
    }
  } else {
    alarms.push({ id: Date.now(), time, label, days: [...selectedDays], sound, mission, enabled: true });
  }
  saveAlarmsToStorage();
  renderAlarms();
  closeModal('alarmModal');

  if (shouldSyncIos) {
    syncAlarmToIphone(time);
  } else {
    showToast('Sveglia salvata! ⚜️');
  }
}

function closeModal(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('open');
}

function handleBackdropClick(event, id) {
  if (event.target && event.target.id === id) {
    closeModal(id);
  }
}

// Attivazione & spegnimento sveglia
function triggerAlarm(alarm) {
  activeAlarm = alarm;
  localStorage.setItem(RING_STATE_KEY, JSON.stringify({ id: alarm.id, progress: [] }));
  document.getElementById('ringTime').textContent = alarm.time;
  document.getElementById('ringLabel').textContent = alarm.label;
  document.getElementById('ringMsg').textContent = WAKE_MESSAGES[Math.floor(Math.random() * WAKE_MESSAGES.length)];

  document.getElementById('missionNfcArea').style.display = 'none';
  document.getElementById('missionMemoryArea').style.display = 'none';
  document.getElementById('missionSimpleArea').style.display = 'none';

  if (alarm.mission === 'nfc') {
    document.getElementById('missionNfcArea').style.display = 'block';
    updateNfcProgressUI();
  } else if (alarm.mission === 'memory') {
    document.getElementById('missionMemoryArea').style.display = 'block';
    setupMemoryGame();
  } else {
    document.getElementById('missionSimpleArea').style.display = 'block';
  }

  document.getElementById('ringOverlay').classList.add('open');
  startAlarmSound(alarm.sound);
}

function testAlarm() {
  const candidate = alarms.find(a => a.enabled) || alarms[0] || DEFAULT_ALARMS[0];
  triggerAlarm(candidate);
}

function stopAlarm(celebrate = false, customToast = null) {
  stopAlarmSound();
  activeAlarm = null;
  localStorage.removeItem(RING_STATE_KEY);
  document.getElementById('ringOverlay').classList.remove('open');

  if (celebrate) {
    const streak = recordMorningWakeup();
    showGoodMorning(streak);
    if (customToast) showToast(customToast);
  } else {
    showToast(customToast || 'Sveglia spenta! Buona giornata Ale! 🐾⚜️');
  }
}

// Serie Buongiorno (Streak)
function getTodayIsoDate(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function loadStreak() {
  try {
    const data = JSON.parse(localStorage.getItem(STREAK_KEY));
    if (data && typeof data.count === 'number') return data;
  } catch (e) {}
  return { count: 0, lastDate: '' };
}

function recordMorningWakeup() {
  const today = getTodayIsoDate();
  const yesterdayDate = new Date();
  yesterdayDate.setDate(yesterdayDate.getDate() - 1);
  const yesterday = getTodayIsoDate(yesterdayDate);

  const streak = loadStreak();
  if (streak.lastDate === today) {
    updateStreakUI();
    return streak.count;
  }
  const nextCount = streak.lastDate === yesterday ? streak.count + 1 : 1;
  localStorage.setItem(STREAK_KEY, JSON.stringify({ count: nextCount, lastDate: today }));
  updateStreakUI();
  return nextCount;
}

function updateStreakUI() {
  const pill = document.getElementById('streakPill');
  if (!pill) return;
  const streak = loadStreak();
  if (streak.count > 0) {
    pill.textContent = `🔥 ${streak.count}g`;
    pill.style.display = 'inline-flex';
  } else {
    pill.style.display = 'none';
  }
}

function showGoodMorning(streakCount) {
  const badge = document.getElementById('gmStreakBadge');
  const quote = document.getElementById('gmQuote');
  if (badge) {
    badge.textContent = `🔥 Serie risvegli: ${streakCount} giorn${streakCount === 1 ? 'o' : 'i'} di fila!`;
  }
  if (quote) {
    quote.textContent = WAKE_MESSAGES[Math.floor(Math.random() * WAKE_MESSAGES.length)];
  }
  document.getElementById('goodMorningOverlay').classList.add('open');
}

function closeGoodMorning() {
  document.getElementById('goodMorningOverlay').classList.remove('open');
}

// Modalità Comodino (OLED + Wake Lock + Dim)
async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.addEventListener('release', () => { wakeLock = null; });
      document.getElementById('nightStatus').textContent = 'Schermo attivo (Wake Lock ON) • Buonanotte Ale';
      return;
    }
  } catch (e) {}
  document.getElementById('nightStatus').textContent = 'Tieni lo schermo acceso e il volume alto • Buonanotte!';
}

async function enterNightMode() {
  ensureAudioCtx();
  isNightMode = true;
  updateNextAlarmPill();
  document.getElementById('nightOverlay').classList.add('open');
  await requestWakeLock();
}

function toggleNightDim() {
  const overlay = document.getElementById('nightOverlay');
  const btn = document.getElementById('nightDimBtn');
  if (!overlay || !btn) return;
  const dimmed = overlay.classList.toggle('dimmed');
  btn.textContent = dimmed ? '☀️ Normale' : '🌑 Soffuso';
}

function exitNightMode() {
  isNightMode = false;
  const overlay = document.getElementById('nightOverlay');
  if (overlay) overlay.classList.remove('open', 'dimmed');
  const btn = document.getElementById('nightDimBtn');
  if (btn) btn.textContent = '🌑 Soffuso';
  if (wakeLock) {
    wakeLock.release().catch(() => {});
    wakeLock = null;
  }
}

// Utility
function copyText(text) {
  if (!text) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text)
      .then(() => showToast('URL copiato! 📋'))
      .catch(() => showToast('Seleziona e copia il link manualmente'));
  } else {
    showToast('Seleziona e copia il link manualmente');
  }
}

function showToast(msg, withUndo = false) {
  const t = document.getElementById('toast');
  const textEl = document.getElementById('toastText');
  const undoBtn = document.getElementById('toastUndoBtn');
  if (!t || !textEl) return;

  textEl.textContent = msg;
  if (undoBtn) undoBtn.style.display = withUndo ? 'inline-block' : 'none';
  t.classList.add('visible');
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    t.classList.remove('visible');
    if (withUndo) lastDeletedAlarm = null;
  }, withUndo ? 4500 : 2800);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}

init();
