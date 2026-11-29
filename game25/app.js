import { advanceWatch, createWatch, supportNeeded } from './engine.js';

const byId = id => document.getElementById(id);
const canvas = byId('terrain');
const ctx = canvas.getContext('2d');
const helpers = ['aaron', 'hur'].map(byId);
const advance = byId('advance');
const help = byId('studio-help');
const result = byId('result');
let state = createWatch();
const support = [false, false];

function draw() {
  if (!ctx) return;
  const { width, height } = canvas.getBoundingClientRect();
  const scale = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#251c36');
  sky.addColorStop(.55, '#b76146');
  sky.addColorStop(1, '#403044');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  for (let ridge = 0; ridge < 4; ridge++) {
    ctx.beginPath();
    ctx.moveTo(0, height);
    for (let point = 0; point <= 40; point++) {
      const t = point / 40;
      const slope = Math.sin(t * 9 + ridge) * .067 + Math.sin(t * 21 - ridge) * .024;
      ctx.lineTo(width * t, height * (.49 + .1 * ridge + slope));
    }
    ctx.lineTo(width, height);
    ctx.fillStyle = ['#81504d', '#60404a', '#433247', '#302438'][ridge];
    ctx.fill();
  }

  const span = Math.min(width * .37, 190);
  const y = height * .52;
  const demand = supportNeeded(state.turn);
  helpers.forEach((_, side) => {
    const x = width / 2 + (side === 0 ? -.75 : .75) * span;
    ctx.fillStyle = support[side] ? '#f8d183' : '#f5e2c8';
    ctx.textAlign = 'center';
    ctx.font = '600 15px system-ui';
    ctx.fillText(side === 0 ? 'Aaron' : 'Hur', x, y - 16);
    ctx.fillText(`${state.moses[side]} / ${demand[side]}`, x, y + 22);
    ctx.fillRect(x - 32, y, 8 * state.moses[side], 4);
  });
}

function render() {
  const demand = supportNeeded(state.turn);
  byId('watch').textContent = `${Math.min(state.turn + 1, 12)}/12`;
  byId('lapses').textContent = `${state.lapses}/2`;
  helpers.forEach((button, side) => {
    const name = side === 0 ? 'Aaron' : 'Hur';
    button.disabled = state.phase !== 'playing' || state.helpers[side] < 2;
    button.setAttribute('aria-pressed', String(support[side]));
    button.setAttribute('aria-label', `Brace with ${name}, energy ${state.helpers[side]}`);
    button.querySelector('b').textContent = state.helpers[side];
  });
  advance.disabled = state.phase !== 'playing';
  byId('status').textContent = `Watch ${state.turn + 1}. ${state.lapses} lapses. Aaron’s side has ${state.moses[0]}, needs ${demand[0]}. Hur’s side has ${state.moses[1]}, needs ${demand[1]}.`;
  draw();
}

helpers.forEach((button, side) => button.addEventListener('click', () => {
  support[side] = !support[side];
  render();
}));
advance.addEventListener('click', () => {
  state = advanceWatch(state, support);
  support.fill(false);
  render();
  if (state.phase !== 'playing') {
    byId('result-title').textContent = state.phase === 'won' ? 'Held until sunset' : 'Support gave way';
    result.showModal();
  }
});
result.addEventListener('close', () => {
  state = createWatch();
  render();
  advance.focus();
});
byId('help-open').addEventListener('click', () => help.showModal());
addEventListener('resize', draw);
render();
