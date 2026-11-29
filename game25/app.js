import { advanceWatch, createWatch, lapseLimit, resumeWatch, STAGES, supportNeeded, WATCHES } from './engine.js';
import { campaign } from '../shared/progression.js';

const byId = id => document.getElementById(id);
const canvas = byId('terrain');
const terrain = byId('terrain-3d');
const ctx = canvas.getContext('2d');
const helpers = ['aaron', 'hur'].map(byId);
const readouts = ['aaron-demand', 'hur-demand'].map(byId);
const advance = byId('advance');
const help = byId('studio-help');
const result = byId('result');
const stageSelect = byId('stage-select');
const progress = campaign('rephidim');
const attemptKey = 'adigun.rephidim.watch.v1';
const plate = new Image();
plate.addEventListener('load', draw);
plate.src = new URL('./rephidim.jpg', import.meta.url);
let state = createWatch(Math.min(progress.unlocked, STAGES.length) - 1);
let choices = [];
try {
  const saved = JSON.parse(localStorage.getItem(attemptKey));
  if (saved?.stage >= 0 && saved.stage < Math.min(progress.unlocked, STAGES.length)) {
    const restored = resumeWatch(saved.stage, saved.choices);
    if (restored) {
      state = restored;
      choices = saved.choices;
    }
  }
} catch {}
const support = [false, false];
let scene;

function discardAttempt() {
  choices = [];
  try { localStorage.removeItem(attemptKey); } catch {}
}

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

}

function render() {
  scene?.setWatch(Math.min(1, state.turn / WATCHES), support, state.moses);
  const demand = supportNeeded(state.turn, state.stage);
  const available = state.moses.map((strength, side) => strength + (support[side] ? 3 : 0));
  byId('watch').textContent = `${Math.min(state.turn + 1, WATCHES)}/${WATCHES}`;
  const limit = lapseLimit(state.stage);
  byId('lapses').textContent = `${state.lapses}/${limit}`;
  helpers.forEach((button, side) => {
    const name = side === 0 ? 'Aaron' : 'Hur';
    button.disabled = state.phase !== 'playing' || state.helpers[side] < 2;
    button.setAttribute('aria-pressed', String(support[side]));
    button.setAttribute('aria-label', `Brace with ${name}, energy ${state.helpers[side]}`);
    button.querySelector('b').textContent = state.helpers[side];
    readouts[side].querySelector('b').textContent = `${available[side]}/${demand[side]}`;
    readouts[side].classList.toggle('shortfall', available[side] < demand[side]);
  });
  advance.disabled = state.phase !== 'playing';
  byId('status').textContent = state.phase === 'playing'
    ? `${STAGES[state.stage]}. Watch ${state.turn + 1}. ${state.lapses} of ${limit} lapses. Aaron’s side has ${available[0]}, needs ${demand[0]}. Hur’s side has ${available[1]}, needs ${demand[1]}.`
    : `Run finished after ${state.turn} watches with ${state.lapses} lapses.`;
}

helpers.forEach((button, side) => button.addEventListener('click', () => {
  support[side] = !support[side];
  render();
}));
advance.addEventListener('click', () => {
  const next = advanceWatch(state, support);
  if (next === state) return;
  state = next;
  choices.push([...support]);
  if (state.phase === 'playing') {
    try { localStorage.setItem(attemptKey, JSON.stringify({ stage: state.stage, choices })); } catch {}
  } else discardAttempt();
  support.fill(false);
  render();
  if (state.phase !== 'playing') {
    const won = state.phase === 'won';
    if (won) progress.complete(state.stage + 1);
    const finalStage = state.stage === STAGES.length - 1;
    byId('result-title').textContent = won ? (finalStage ? 'Held until sunset' : `${STAGES[state.stage]} cleared`) : 'Support gave way';
    byId('next-stage').hidden = !won || finalStage;
    result.returnValue = '';
    result.showModal();
  }
});
result.addEventListener('close', () => {
  state = createWatch(result.returnValue === 'next' ? state.stage + 1 : state.stage);
  render();
  advance.focus();
});
byId('help-open').addEventListener('click', () => {
  stageSelect.replaceChildren(...STAGES.map((name, index) => {
    const option = new Option(name, index, false, index === state.stage);
    option.disabled = index >= progress.unlocked;
    return option;
  }));
  help.returnValue = '';
  help.showModal();
});
help.addEventListener('close', () => {
  if (help.returnValue !== 'stage') return;
  const stage = Number(stageSelect.value);
  if (!Number.isInteger(stage) || stage < 0 || stage >= Math.min(progress.unlocked, STAGES.length)) return;
  state = createWatch(stage);
  discardAttempt();
  support.fill(false);
  render();
  advance.focus();
});
addEventListener('resize', draw);
render();
draw();
if (window.WebGL2RenderingContext) {
  import('./scene.js').then(({ createRephidimScene }) => {
    terrain.hidden = false;
    scene = createRephidimScene(terrain);
    scene.setWatch(Math.min(1, state.turn / WATCHES), support, state.moses);
    canvas.hidden = true;
  }).catch(() => { terrain.hidden = true; });
  terrain.addEventListener('stage-lost', () => {
    scene?.dispose();
    scene = undefined;
    terrain.hidden = true;
    canvas.hidden = false;
    draw();
  });
}
