const MEMORY_ICONS = ['☕', '🥐', '☀️', '💙', '✨', '⏰'];
let memCards = [];
let memFlipped = [];
let memMatched = 0;
let memMoves = 0;
let memDone = false;

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function updateMemoryStatus() {
  const el = document.getElementById('memoryStatus');
  if (!el) return;
  el.textContent = memDone
    ? `🎉 Completato in ${memMoves} mosse! Buongiorno more! 💙`
    : `Coppie: ${memMatched}/${MEMORY_ICONS.length} • Mosse: ${memMoves}`;
}

function setupMemoryGame() {
  memCards = shuffleArray([...MEMORY_ICONS, ...MEMORY_ICONS]);
  memFlipped = [];
  memMatched = 0;
  memMoves = 0;
  memDone = false;
  updateMemoryStatus();
  document.getElementById('memoryGrid').innerHTML = memCards.map((_, idx) => `
    <button type="button" class="mem-card" data-idx="${idx}" onclick="flipCard(${idx})">💙</button>
  `).join('');
}

function flipCard(idx) {
  if (memDone) return;
  const cards = document.querySelectorAll('.mem-card');
  const card = cards[idx];
  if (!card || card.classList.contains('flipped') || card.classList.contains('matched') || memFlipped.length >= 2) {
    return;
  }

  card.classList.add('flipped');
  card.textContent = memCards[idx];
  memFlipped.push({ idx, icon: memCards[idx] });

  if (memFlipped.length === 2) {
    memMoves++;
    const [a, b] = memFlipped;
    if (a.icon === b.icon) {
      cards[a.idx].classList.add('matched');
      cards[b.idx].classList.add('matched');
      memMatched++;
      memFlipped = [];
      if (memMatched === MEMORY_ICONS.length) {
        memDone = true;
        showToast(`Bravissima more! Memory vinto in ${memMoves} mosse! 💙✨`);
      }
      updateMemoryStatus();
    } else {
      updateMemoryStatus();
      setTimeout(() => {
        cards[a.idx].classList.remove('flipped');
        cards[a.idx].textContent = '💙';
        cards[b.idx].classList.remove('flipped');
        cards[b.idx].textContent = '💙';
        memFlipped = [];
      }, 650);
    }
  }
}
