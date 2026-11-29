import { advanceWatch, createWatch, supportNeeded } from './engine.js';

const byId = id => document.getElementById(id);
const canvas = byId('terrain');
const ctx = canvas.getContext('2d');
const helpers = ['aaron', 'hur'].map(byId);
const advance = byId('advance');
const help = byId('studio-help');
const result = byId('result');
const plate = new Image();
plate.addEventListener('load', draw);
plate.src = new URL('./rephidim.jpg', import.meta.url);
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

  if (plate.naturalWidth) {
    const cover = Math.max(width / plate.naturalWidth, height / plate.naturalHeight);
    const fit = Math.min(cover, width * 1.45 / plate.naturalWidth);
    const plateWidth = plate.naturalWidth * fit;
    const plateHeight = plate.naturalHeight * fit;
    const left = (width - plateWidth) / 2;
    const top = (height - plateHeight) / 2;
    ctx.drawImage(plate, left, top, plateWidth, plateHeight);
    const shadow = ctx.createLinearGradient(0, top, 0, top + plateHeight);
    shadow.addColorStop(0, '#251c3655');
    shadow.addColorStop(.48, '#251c3600');
    shadow.addColorStop(1, '#211824ef');
    ctx.fillStyle = shadow;
    ctx.fillRect(0, top, width, plateHeight);
  }

  const span = Math.min(width * .37, 190);
  const y = height * .73;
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
  byId('status').textContent = state.phase === 'playing'
    ? `Watch ${state.turn + 1}. ${state.lapses} lapses. Aaron’s side has ${state.moses[0]}, needs ${demand[0]}. Hur’s side has ${state.moses[1]}, needs ${demand[1]}.`
    : `Run finished after ${state.turn} watches with ${state.lapses} lapses.`;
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
