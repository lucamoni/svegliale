const NFC_MODE_KEY = 'svegliale_nfc_mode_v1';
const NFC_LINKED_KEY = 'svegliale_nfc_linked_v1';
const RING_STATE_KEY = 'svegliale_active_ring_v1';

function getCleanBaseUrl() {
  const path = window.location.pathname.replace(/index\.html$/i, '');
  const normalizedPath = path.endsWith('/') ? path : `${path}/`;
  return window.location.origin + normalizedPath;
}

function getRequiredTags() {
  const mode = localStorage.getItem(NFC_MODE_KEY) || 'any';
  if (mode === 'seq2') return ['bagno', 'cucina'];
  if (mode === 'seq3') return ['bagno', 'cucina', 'ingresso'];
  return [];
}

function getLinkedTags() {
  try {
    const parsed = JSON.parse(localStorage.getItem(NFC_LINKED_KEY));
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function toggleTagLinked(param) {
  let linked = getLinkedTags();
  linked = linked.includes(param) ? linked.filter(t => t !== param) : [...linked, param];
  localStorage.setItem(NFC_LINKED_KEY, JSON.stringify(linked));
  renderNfcLinks();
  showToast(linked.includes(param) ? `Tag "${param}" segnato come collegato ✅` : `Tag "${param}" scollegato`);
}

function openNfcModal() {
  renderNfcLinks();
  document.getElementById('nfcModal').classList.add('open');
}

function loadNfcSettings() {
  const sel = document.getElementById('nfcModeSelect');
  if (sel) sel.value = localStorage.getItem(NFC_MODE_KEY) || 'any';
}

function saveNfcSettings() {
  const sel = document.getElementById('nfcModeSelect');
  if (!sel) return;
  localStorage.setItem(NFC_MODE_KEY, sel.value);
  renderNfcLinks();
  showToast('Impostazioni NFC salvate');
}

function renderNfcLinks() {
  const base = getCleanBaseUrl();
  const mode = localStorage.getItem(NFC_MODE_KEY) || 'any';
  const linked = getLinkedTags();
  const tags = mode === 'any'
    ? [{ name: 'Tag Universale (Bagno/Cucina)', param: 'stop' }]
    : mode === 'seq2'
    ? [{ name: '1° Tag — Bagno', param: 'bagno' }, { name: '2° Tag — Cucina', param: 'cucina' }]
    : [{ name: '1° Tag — Bagno', param: 'bagno' }, { name: '2° Tag — Cucina', param: 'cucina' }, { name: '3° Tag — Ingresso', param: 'ingresso' }];

  const linkedCount = tags.filter(t => linked.includes(t.param)).length;
  const badge = document.getElementById('nfcSummaryBadge');
  if (badge) {
    badge.textContent = `Tag NFC collegati: ${linkedCount} su ${tags.length}`;
    badge.style.background = linkedCount === tags.length ? '#D8F3DC' : '#FFF3CD';
    badge.style.color = linkedCount === tags.length ? '#1B4332' : '#7A4B00';
  }

  const container = document.getElementById('nfcLinksContainer');
  if (!container) return;

  container.innerHTML = tags.map(t => {
    const url = `${base}?nfc=${t.param}`;
    const isLinked = linked.includes(t.param);
    return `
      <div class="nfc-box" style="border-color:${isLinked ? '#2D6A4F' : 'rgba(27,153,139,0.2)'};">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
          <div style="font-weight:800; font-size:0.9rem; color:var(--scout);">🏷️ ${t.name}</div>
          <span style="font-size:0.75rem; font-weight:800; padding:3px 9px; border-radius:99px; background:${isLinked ? '#D8F3DC' : '#FFE5E5'}; color:${isLinked ? '#1B4332' : '#B91C1C'};">
            ${isLinked ? '✅ Collegato' : '⏳ Da collegare'}
          </span>
        </div>
        <div class="nfc-url">${escapeHtml(url)}</div>
        <div style="display:flex; gap:8px;">
          <button type="button" class="btn btn-secondary" style="flex:1; padding:8px; font-size:0.82rem;" data-copy-url="${escapeHtml(url)}" onclick="copyText(this.dataset.copyUrl)">📋 Copia URL</button>
          <button type="button" class="btn btn-outline" style="padding:8px 10px; font-size:0.82rem;" onclick="toggleTagLinked('${t.param}')">${isLinked ? 'Scollega' : 'Segna OK'}</button>
        </div>
      </div>
    `;
  }).join('');
}

function handleNfcUrlParam() {
  const params = new URLSearchParams(window.location.search);
  const nfcVal = params.get('nfc');
  if (!nfcVal) return;
  window.history.replaceState({}, document.title, window.location.pathname);
  processNfcTag(nfcVal.trim().toLowerCase(), true);
}

function processNfcTag(tagName, fromUrl = false) {
  let linked = getLinkedTags();
  if (!linked.includes(tagName)) {
    linked.push(tagName);
    localStorage.setItem(NFC_LINKED_KEY, JSON.stringify(linked));
  }

  const req = getRequiredTags();
  let state = null;
  try { state = JSON.parse(localStorage.getItem(RING_STATE_KEY)); } catch (e) {}

  if (tagName === 'stop' || req.length === 0) {
    stopAlarm(true, fromUrl ? 'Tag NFC letto! Sveglia spenta! 🐾⚜️' : null);
    return;
  }

  if (!state || !Array.isArray(state.progress)) state = { progress: [] };
  if (!state.progress.includes(tagName)) state.progress.push(tagName);
  localStorage.setItem(RING_STATE_KEY, JSON.stringify(state));

  const remaining = req.filter(t => !state.progress.includes(t));
  if (remaining.length === 0) {
    stopAlarm(true, 'Tutti i tag completati! Sveglia spenta! ⚜️');
  } else {
    updateNfcProgressUI(state.progress);
    showToast(`Tag "${tagName}" OK! Mancano: ${remaining.join(' → ')}`);
  }
}

function updateNfcProgressUI(progressArr = null) {
  const req = getRequiredTags();
  const el = document.getElementById('nfcProgressText');
  if (!el) return;
  if (req.length === 0) {
    el.textContent = 'Tocca il tuo Tag NFC lontano dal letto per spegnermi.';
    return;
  }
  let prog = progressArr;
  if (!prog) {
    try { prog = (JSON.parse(localStorage.getItem(RING_STATE_KEY)) || {}).progress || []; } catch (e) { prog = []; }
  }
  const remaining = req.filter(t => !prog.includes(t));
  el.textContent = `Tag mancanti (${remaining.length}/${req.length}): ${remaining.join(' → ')}`;
}

function simulateNfcTap() {
  const req = getRequiredTags();
  if (req.length === 0) { processNfcTag('stop', false); return; }
  let prog = [];
  try { prog = (JSON.parse(localStorage.getItem(RING_STATE_KEY)) || {}).progress || []; } catch (e) {}
  processNfcTag(req.find(t => !prog.includes(t)) || req[0], false);
}

function setupEmergencyHold() {
  const btn = document.getElementById('emergencyHoldBtn');
  const fill = document.getElementById('emergencyFill');
  const label = document.getElementById('emergencyLabel');
  if (!btn || !fill || !label) return;

  let timer = null;
  let holding = false;

  const start = (e) => {
    if (holding) return;
    if (e.type === 'mousedown' && 'ontouchstart' in window) return;
    holding = true;
    label.textContent = 'Tieni premuto...';
    fill.classList.remove('holding');
    void fill.offsetWidth;
    fill.classList.add('holding');
    timer = setTimeout(() => {
      cancel();
      stopAlarm(false);
    }, 3000);
  };

  const cancel = () => {
    if (!holding) return;
    holding = false;
    clearTimeout(timer);
    timer = null;
    fill.classList.remove('holding');
    label.textContent = 'Tieni premuto 3 sec (Emergenza)';
  };

  btn.addEventListener('touchstart', start, { passive: true });
  btn.addEventListener('touchend', cancel);
  btn.addEventListener('touchcancel', cancel);
  btn.addEventListener('mousedown', start);
  btn.addEventListener('mouseup', cancel);
  btn.addEventListener('mouseleave', cancel);
}
