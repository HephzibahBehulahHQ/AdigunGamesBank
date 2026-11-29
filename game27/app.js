import { createCarry, stepCarry, TRAIL } from './engine.js';
import { createTrailScene } from './scene.js';

const byId = id => document.getElementById(id);
const canvas = byId('trail');
const start = byId('start');
const pause = byId('pause');
const pace = byId('pace');
const brace = byId('brace');
const help = byId('help');
const result = byId('result');
const controls = [...document.querySelectorAll('.carry-control'), pause];
let state = createCarry();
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
}

function frame(time) {
  const seconds = lastTime === undefined ? 0 : (time - lastTime) / 1000;
  lastTime = time;
  if (started && !paused && !help.open && !result.open && !document.hidden) {
    stepCarry(state, { pace: Number(pace.value) / 100, brace: Number(brace.value) / 100 }, seconds);
    draw();
    if (state.phase !== 'carrying') {
      setText('result-title', state.phase === 'summit' ? 'Summit reached' : 'The gate fell');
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
pause.addEventListener('click', () => {
  paused = !paused;
  pause.setAttribute('aria-pressed', String(paused));
  pause.setAttribute('aria-label', paused ? 'Resume ascent' : 'Pause ascent');
  pause.textContent = paused ? '▶' : 'Ⅱ';
});
byId('help-open').addEventListener('click', () => help.showModal());
result.addEventListener('close', () => {
  state = createCarry();
  started = false;
  pace.value = brace.value = '0';
  for (const element of controls) element.hidden = true;
  start.hidden = false;
  start.focus();
  draw();
});
document.addEventListener('visibilitychange', () => { lastTime = undefined; });
draw();
requestAnimationFrame(frame);
