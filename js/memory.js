const MEMORY_ICONS = ['🐶', '🩺', '📚', '⚜️', '🏕️', '🧭'];
let memCards = [];
let memFlipped = [];
let memMatched = 0;
let memCompleted = false;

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
  if (el) {
    el.textContent = `Trova tutte le coppie Vet & Scout! (${memMatched}/${MEMORY_ICONS.length})`;
  }
}

function setupMemoryGame() {
  memCards = shuffleArray([...MEMORY_ICONS, ...MEMORY_ICONS]);
  memFlipped = [];
  memMatched = 0;
  memCompleted = false;
  updateMemoryStatus();
  document.getElementById('memoryGrid').innerHTML = memCards.map((_, idx) => `
    <button type="button" class="mem-card" data-idx="${idx}" onclick="flipCard(${idx})">❓</button>
  `).join('');
}

function flipCard(idx) {
  if (memCompleted) return;
  const cards = document.querySelectorAll('.mem-card');
  const card = cards[idx];
  if (!card || card.classList.contains('flipped') || card.classList.contains('matched') || memFlipped.length >= 2) {
    return;
  }

  card.classList.add('flipped');
  card.textContent = memCards[idx];
  memFlipped.push({ idx, icon: memCards[idx] });

  if (memFlipped.length === 2) {
    const [a, b] = memFlipped;
    if (a.icon === b.icon) {
      cards[a.idx].classList.add('matched');
      cards[b.idx].classList.add('matched');
      memMatched++;
      memFlipped = [];
      updateMemoryStatus();
      if (memMatched === MEMORY_ICONS.length) {
        memCompleted = true;
        setTimeout(() => stopAlarm(true), 450);
      }
    } else {
      setTimeout(() => {
        cards[a.idx].classList.remove('flipped');
        cards[a.idx].textContent = '❓';
        cards[b.idx].classList.remove('flipped');
        cards[b.idx].textContent = '❓';
        memFlipped = [];
      }, 650);
    }
  }
}
