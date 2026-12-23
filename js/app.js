const DEFAULT_ALARMS = [
  { id: 1, time: '07:15', label: 'Lezione & Studio Vet 📚🐾', days: [1, 2, 3, 4, 5], sound: 'melodia', mission: 'nfc', enabled: true },
  { id: 2, time: '06:30', label: 'Uscita di Reparto ⚜️🏕️', days: [6, 0], sound: 'energica', mission: 'memory', enabled: false }
];

const WAKE_MESSAGES = [
  'Estote Parati, Capo! Il reparto (e il caffè) ti aspettano! ☕⚜️',
  'Forza futura Doc! Ogni esame è un passo verso il camice! 🩺📚',
  'Zaino in spalla e stetoscopio pronto: si parte! 🐾🧭',
  'Buona Caccia oggi, Ale! Niente pisolino! 🏕️☀️'
];

const DAY_NAMES = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
const STORAGE_KEY = 'svegliale_vet_scout_alarms_v1';

let alarms = loadAlarms();
let activeAlarm = null;
let lastTriggeredKey = '';
let wakeLock = null;
let selectedDays = [1, 2, 3, 4, 5];

function init() {
  renderDaysSelector();
  renderAlarms();
  updateClock();
  setInterval(updateClock, 1000);
  loadNfcSettings();
  updateNotifUI();
  handleNfcUrlParam();

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && alarms.some(a => a.enabled)) {
      document.getElementById('warnBanner').style.display = 'block';
      sendLocalNotification(
        '⚠️ SvegliAle! in pausa',
        'Riapri l’app e premi "Vado a dormire" così la sveglia suonerà di sicuro!'
      );
    }
  });

  setupEmergencyHold();
}

// Notifiche locali
function updateNotifUI() {
  const statusEl = document.getElementById('notifStatusText');
  const btn = document.getElementById('notifBtn');
  if (!('Notification' in window)) {
    statusEl.textContent = '🔕 Notifiche non supportate qui';
    btn.style.display = 'none';
    return;
  }
  if (Notification.permission === 'granted') {
    statusEl.textContent = '✅ Notifiche attive';
    btn.textContent = 'Testa';
  } else if (Notification.permission === 'denied') {
    statusEl.textContent = '⚠️ Notifiche bloccate in Impostazioni';
    btn.style.display = 'none';
  } else {
    statusEl.textContent = '🔔 Avvisami se chiudo l’app';
    btn.textContent = 'Attiva';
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
      showToast('Notifiche attivate! 🔔');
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

// Clock & prossimo allarme
function updateClock() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const currentHHMM = `${hh}:${mm}`;

  document.getElementById('liveClock').textContent = `${hh}:${mm}:${ss}`;
  document.getElementById('nightClock').textContent = currentHHMM;
  document.getElementById('liveDate').textContent = now.toLocaleDateString('it-IT', {
    weekday: 'long', day: 'numeric', month: 'long'
  });

  if (ss === '00' && !activeAlarm) {
    const day = now.getDay();
    const key = `${now.toDateString()}-${currentHHMM}`;
    if (key !== lastTriggeredKey) {
      const match = alarms.find(a => a.enabled && a.time === currentHHMM && (a.days.length === 0 || a.days.includes(day)));
      if (match) {
        lastTriggeredKey = key;
        triggerAlarm(match);
      }
    }
  }
}

function updateNextAlarmPill() {
  const pill = document.getElementById('nextAlarmPill');
  const active = alarms.filter(a => a.enabled).sort((a, b) => a.time.localeCompare(b.time));
  if (active.length === 0) {
    pill.textContent = 'Nessuna sveglia attiva';
  } else {
    pill.textContent = `⏰ Prossima: ${active[0].time} — ${active[0].label}`;
  }
}

// Sveglie CRUD
function loadAlarms() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_ALARMS;
  } catch (e) { return DEFAULT_ALARMS; }
}
function saveAlarmsToStorage() { localStorage.setItem(STORAGE_KEY, JSON.stringify(alarms)); }

function renderAlarms() {
  const list = document.getElementById('alarmsList');
  const activeCount = alarms.filter(a => a.enabled).length;
  document.getElementById('alarmCount').textContent = `${activeCount} attiv${activeCount === 1 ? 'a' : 'e'}`;
  updateNextAlarmPill();

  if (alarms.length === 0) {
    list.innerHTML = `<div class="alarm-card" style="text-align:center;color:var(--muted);">Nessuna sveglia impostata. Tocca <strong>+ Nuova sveglia</strong>!</div>`;
    return;
  }

  list.innerHTML = alarms.map(a => {
    const daysLabel = a.days.length === 7 ? 'Ogni giorno'
      : a.days.length === 0 ? 'Una volta'
      : a.days.map(d => DAY_NAMES[d]).join(', ');
    const missionBadge = a.mission === 'nfc'
      ? `<span class="badge badge-nfc">🏷️ Tag NFC</span>`
      : a.mission === 'memory'
      ? `<span class="badge badge-memory">🧠 Memory Vet &amp; Scout</span>`
      : `<span class="badge">✨ Semplice</span>`;

    return `
      <div class="alarm-card ${a.enabled ? '' : 'disabled'}">
        <div class="alarm-top">
          <div>
            <div class="alarm-time">${a.time}</div>
            <div class="alarm-label">${escapeHtml(a.label || 'Sveglia')}</div>
          </div>
          <label class="switch">
            <input type="checkbox" ${a.enabled ? 'checked' : ''} onchange="toggleAlarm(${a.id})">
            <span class="slider"></span>
          </label>
        </div>
        <div class="alarm-meta">
          <span class="badge">📅 ${daysLabel}</span>
          ${missionBadge}
        </div>
        <div class="alarm-actions">
          <button class="btn btn-outline" onclick="openAlarmModal(${a.id})">✏️ Modifica</button>
          <button class="btn btn-danger" onclick="deleteAlarm(${a.id})">🗑️ Elimina</button>
        </div>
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
    showToast(a.enabled ? 'Sveglia attivata! 🐾' : 'Sveglia disattivata');
  }
}

function deleteAlarm(id) {
  alarms = alarms.filter(x => x.id !== id);
  saveAlarmsToStorage();
  renderAlarms();
  showToast('Sveglia eliminata');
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

function openAlarmModal(id = null) {
  document.getElementById('editAlarmId').value = id || '';
  if (id) {
    const a = alarms.find(x => x.id === id);
    document.getElementById('alarmModalTitle').textContent = 'Modifica sveglia';
    document.getElementById('alarmTime').value = a.time;
    document.getElementById('alarmLabel').value = a.label;
    document.getElementById('alarmSound').value = a.sound;
    document.getElementById('alarmMission').value = a.mission;
    selectedDays = [...a.days];
  } else {
    document.getElementById('alarmModalTitle').textContent = 'Nuova sveglia';
    document.getElementById('alarmTime').value = '07:15';
    document.getElementById('alarmLabel').value = '';
    document.getElementById('alarmSound').value = 'melodia';
    document.getElementById('alarmMission').value = 'nfc';
    selectedDays = [1, 2, 3, 4, 5];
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

  if (id) {
    const a = alarms.find(x => x.id === Number(id));
    if (a) {
      a.time = time; a.label = label; a.days = [...selectedDays];
      a.sound = sound; a.mission = mission; a.enabled = true;
    }
  } else {
    alarms.push({ id: Date.now(), time, label, days: [...selectedDays], sound, mission, enabled: true });
  }
  saveAlarmsToStorage();
  renderAlarms();
  closeModal('alarmModal');
  showToast('Sveglia salvata! ⚜️');
}

function closeModal(id) { document.getElementById(id).classList.remove('open'); }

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

function testAlarm() { triggerAlarm(alarms[0] || DEFAULT_ALARMS[0]); }

function stopAlarm() {
  stopAlarmSound();
  activeAlarm = null;
  localStorage.removeItem(RING_STATE_KEY);
  document.getElementById('ringOverlay').classList.remove('open');
  showToast('Bravissima Ale! Buona giornata! 🐾⚜️');
}

// Modalità Notte (Wake Lock)
async function enterNightMode() {
  ensureAudioCtx();
  document.getElementById('nightOverlay').classList.add('open');
  try {
    if ('wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
      document.getElementById('nightStatus').textContent = 'Schermo sempre attivo (Wake Lock ON). Buonanotte Ale! 🌙';
    }
  } catch (e) {
    document.getElementById('nightStatus').textContent = 'Tieni lo schermo acceso e il volume alto! Buonanotte! 🌙';
  }
}

function exitNightMode() {
  document.getElementById('nightOverlay').classList.remove('open');
  if (wakeLock) { wakeLock.release(); wakeLock = null; }
}

// Utility
function copyText(text) {
  navigator.clipboard.writeText(text).then(() => showToast('URL copiato! Incollalo in Comandi 📲'))
    .catch(() => showToast('Seleziona e copia il link manualmente'));
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.style.display = 'block';
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => { t.style.display = 'none'; }, 2800);
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
}

init();
