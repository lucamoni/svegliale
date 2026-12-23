const MEMORY_ICONS = ['🐶', '🩺', '📚', '⚜️', '🏕️', '🧭'];
let memCards = [];
let memFlipped = [];
let memMatched = 0;

function setupMemoryGame() {
  memCards = [...MEMORY_ICONS, ...MEMORY_ICONS].sort(() => Math.random() - 0.5);
  memFlipped = [];
  memMatched = 0;
  document.getElementById('memoryGrid').innerHTML = memCards.map((_, idx) => `
    <button class="mem-card" data-idx="${idx}" onclick="flipCard(${idx})">❓</button>
  `).join('');
}

function flipCard(idx) {
  const cards = document.querySelectorAll('.mem-card');
  const card = cards[idx];
  if (card.classList.contains('flipped') || card.classList.contains('matched') || memFlipped.length >= 2) return;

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
      if (memMatched === MEMORY_ICONS.length) {
        setTimeout(() => stopAlarm(), 500);
      }
    } else {
      setTimeout(() => {
        cards[a.idx].classList.remove('flipped'); cards[a.idx].textContent = '❓';
        cards[b.idx].classList.remove('flipped'); cards[b.idx].textContent = '❓';
        memFlipped = [];
      }, 700);
    }
  }
}
