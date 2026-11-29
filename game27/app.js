import { createCarry, stepCarry, TRAIL, windPressure } from './engine.js';
import { createTrailScene } from './scene.js';
import { campaign } from '../shared/progression.js';

const byId = id => document.getElementById(id);
const canvas = byId('trail');
const start = byId('start');
const pause = byId('pause');
const pace = byId('pace');
const brace = byId('brace');
const help = byId('help');
const result = byId('result');
const controls = [...document.querySelectorAll('.carry-control'), pause];
const progress = campaign('samson-ascent');
let state = createCarry(progress.unlocked > 1);
let scene, lastTime, started = false, paused = false;

function setText(id, value) {
  const node = byId(id);
  if (node.textContent !== value) node.textContent = value;
}

function draw() {
  scene?.draw(state);
  setText('distance', `${Math.floor(state.distance)}/${TRAIL.at(-1).end} m`);
  setText('lean', `${Math.round(state.lean * 180 / Math.PI)}°`);
  setText('fatigue', `${Math.round(state.fatigue * 100)}%`);
  const wind = windPressure(state);
  byId('wind-pill').hidden = !state.crosswind;
  setText('wind', Math.abs(wind) < .01 ? '—' : `${wind < 0 ? '←' : '→'} ${Math.round(Math.abs(wind) / .37 * 100)}%`);
}

function frame(time) {
  const seconds = lastTime === undefined ? 0 : (time - lastTime) / 1000;
  lastTime = time;
  if (started && !paused && !help.open && !result.open && !document.hidden) {
    stepCarry(state, { pace: Number(pace.value) / 100, brace: Number(brace.value) / 100 }, seconds);
    draw();
    if (state.phase !== 'carrying') {
      setText('result-title', state.phase === 'summit' ? 'Summit reached' : 'The gate fell');
      if (state.phase === 'summit') progress.complete(state.crosswind ? 2 : 1);
      byId('crosswind-next').hidden = state.phase !== 'summit' || state.crosswind;
      result.returnValue = '';
      result.showModal();
    }
  }
  requestAnimationFrame(frame);
}

function graphicsLost() {
  scene?.dispose();
  scene = undefined;
  canvas.hidden = true;
}
canvas.addEventListener('stage-lost', graphicsLost);
try {
  scene = createTrailScene(canvas);
} catch {
  graphicsLost();
}
start.addEventListener('click', () => {
  started = true;
  start.hidden = true;
  for (const element of controls) element.hidden = false;
  pace.focus();
});
function setPaused(value) {
  paused = value;
  lastTime = undefined;
  pause.setAttribute('aria-pressed', String(paused));
  pause.setAttribute('aria-label', paused ? 'Resume ascent' : 'Pause ascent');
  pause.textContent = paused ? '▶' : 'Ⅱ';
}
pause.addEventListener('click', () => setPaused(!paused));
const routeSelect = byId('ascent-route');
byId('help-open').addEventListener('click', () => {
  routeSelect.options[1].disabled = progress.unlocked < 2;
  routeSelect.value = state.crosswind ? 'crosswind' : 'standard';
  help.returnValue = '';
  help.showModal();
});
function resetAscent(crosswind) {
  state = createCarry(crosswind);
  started = false;
  setPaused(false);
  pace.value = brace.value = '0';
  for (const element of controls) element.hidden = true;
  start.hidden = false;
  start.textContent = state.crosswind ? 'Start crosswind ascent' : 'Start ascent';
  start.focus();
  draw();
}
result.addEventListener('close', () => {
  resetAscent(state.crosswind || result.returnValue === 'crosswind');
});
help.addEventListener('close', () => {
  if (help.returnValue === 'route') resetAscent(routeSelect.value === 'crosswind' && progress.unlocked >= 2);
});
start.textContent = state.crosswind ? 'Start crosswind ascent' : 'Start ascent';
document.addEventListener('visibilitychange', () => {
  if (document.hidden && started && state.phase === 'carrying') setPaused(true);
});
draw();
requestAnimationFrame(frame);
