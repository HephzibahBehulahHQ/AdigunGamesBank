const overview = document.querySelector('#overview');
const arena = document.querySelector('#studio');
const frame = document.querySelector('#arena-game');
const back = document.querySelector('#arena-back');
const canvas = document.querySelector('#flight-preview');
const timeReadout = document.querySelector('#flight-time');
const pause = document.querySelector('#flight-pause');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const context = canvas.getContext('2d');
let selectedGame = null;
let overviewScroll = 0;
let returnFocus;
let previewFrame = 0;
let paused = false;
let elapsed = .5;

function updateRoute() {
  const match = location.hash.match(/^#studio(?:\?game=(game(?:[1-9]|1\d|2[0-4])))?$/);
  if (match) {
    if (!selectedGame) {
      overviewScroll = scrollY;
      returnFocus = document.activeElement;
    }
    const game = match[1] ?? 'game24';
    overview.hidden = true;
    arena.hidden = false;
    document.documentElement.classList.add('arena-active');
    if (selectedGame !== game) frame.src = new URL(`../${game}/`, import.meta.url);
    selectedGame = game;
    back.focus({ preventScroll: true });
    return;
  }

  if (!selectedGame) return;
  selectedGame = null;
  frame.removeAttribute('src');
  arena.hidden = true;
  overview.hidden = false;
  document.documentElement.classList.remove('arena-active');
  if (!location.hash) scrollTo({ top: overviewScroll, behavior: 'instant' });
  const target = returnFocus?.matches('a[href^="#studio"]') ? returnFocus : document.querySelector('#headline');
  target.focus({ preventScroll: true });
}

// A deep link can initialize the game before the visitor signs in or starts
// the guest trial. Reload that game when the host account UI unlocks.
new MutationObserver(records => {
  if (selectedGame && !arena.inert && records.some(record => record.oldValue !== null)) {
    frame.src = new URL(`../${selectedGame}/`, import.meta.url);
  }
}).observe(arena, { attributes: true, attributeFilter: ['inert'], attributeOldValue: true });

back.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.pushState(null, '', location.pathname + location.search);
  updateRoute();
});
addEventListener('hashchange', updateRoute);
addEventListener('popstate', updateRoute);
updateRoute();

function paint(milliseconds) {
  if (!context || overview.hidden) return;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const density = Math.min(devicePixelRatio, 2);
  const pixelWidth = Math.round(width * density), pixelHeight = Math.round(height * density);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  context.setTransform(density, 0, 0, density, 0, 0);
  const glow = context.createRadialGradient(width * .58, height * .44, 0, width * .58, height * .44, width * .65);
  glow.addColorStop(0, '#291d50');
  glow.addColorStop(1, '#090e22');
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#9cacda28';
  for (let x = 0; x < width; x += 19) {
    for (let y = 0; y < height; y += 19) context.fillRect(x, y, 1, 1);
  }

  // Preview a lob with 4.9 m/s vertical speed and 9.8 m/s² gravity.
  const xAt = seconds => width * (.12 + .76 * seconds);
  const yAt = seconds => height * (.76 - 1.35 * (4.9 * seconds - 4.9 * seconds ** 2) / 4.9);
  context.beginPath();
  for (let i = 0; i <= 48; i++) context.lineTo(xAt(i / 48), yAt(i / 48));
  context.strokeStyle = '#9cf5ffad';
  context.lineWidth = 2;
  context.stroke();
  if (!reducedMotion.matches && !paused) elapsed = (milliseconds / 2400) % 1;
  context.beginPath();
  context.arc(xAt(elapsed), yAt(elapsed), 5, 0, 2 * Math.PI);
  context.fillStyle = '#bcfbff';
  context.shadowBlur = 16;
  context.shadowColor = '#66e9ff';
  context.fill();
  context.shadowBlur = 0;
  timeReadout.textContent = `${elapsed.toFixed(1)} s`;
}

function tick(time) {
  previewFrame = 0;
  paint(time);
  if (!reducedMotion.matches && !paused) restartPreview();
}

function restartPreview() {
  if (!overview.hidden && !previewFrame) previewFrame = requestAnimationFrame(tick);
}
addEventListener('hashchange', restartPreview);
addEventListener('popstate', restartPreview);
back.addEventListener('click', restartPreview);
reducedMotion.addEventListener('change', restartPreview);
pause.addEventListener('click', () => {
  paused = !paused;
  pause.setAttribute('aria-pressed', String(paused));
  restartPreview();
});
addEventListener('resize', () => { if (reducedMotion.matches || paused) paint(performance.now()); });
restartPreview();
