import { createCarry, restoreCarry, stepCarry, TRAIL, windPressure } from './engine.js';
import { createTrailScene } from './scene.js';
import { campaign } from '../shared/progression.js';

const byId = id => document.getElementById(id);
const canvas = byId('trail');
const map = byId('trail-map');
const mapContext = map.getContext('2d');
const start = byId('start');
const pause = byId('pause');
const pace = byId('pace');
const brace = byId('brace');
const help = byId('help');
const result = byId('result');
const controls = [...document.querySelectorAll('.carry-control'), pause];
const progress = campaign('samson-ascent');
const checkpointKey = 'adigun.samson-ascent.carry.v1';
let checkpoint;
try { checkpoint = restoreCarry(JSON.parse(localStorage.getItem(checkpointKey)), progress.unlocked > 1); } catch {}
let state = checkpoint ?? createCarry(progress.unlocked > 1);
let scene, lastTime, started = false, paused = false;
let nextSave = state.elapsed + 3;

function saveCarry() {
  if (!started || state.phase !== 'carrying' || state.elapsed <= 0) return;
  try { localStorage.setItem(checkpointKey, JSON.stringify(state)); } catch {}
}

function clearCarry() {
  try { localStorage.removeItem(checkpointKey); } catch {}
}

function setText(id, value) {
  const node = byId(id);
  if (node.textContent !== value) node.textContent = value;
}

function draw() {
  scene?.draw(state);
  if (!map.hidden && mapContext) drawTrailMap();
  setText('distance', `${Math.floor(state.distance)}/${TRAIL.at(-1).end} m`);
  setText('lean', `${Math.round(state.lean * 180 / Math.PI)}°`);
  setText('fatigue', `${Math.round(state.fatigue * 100)}%`);
  const wind = windPressure(state);
  byId('wind-pill').hidden = !state.crosswind;
  setText('wind', Math.abs(wind) < .01 ? '—' : `${wind < 0 ? '←' : '→'} ${Math.round(Math.abs(wind) / .37 * 100)}%`);
}

function drawTrailMap() {
  const { width, height } = map.getBoundingClientRect();
  const scale = Math.min(devicePixelRatio, 2);
  const bufferWidth = Math.round(width * scale), bufferHeight = Math.round(height * scale);
  if (map.width !== bufferWidth || map.height !== bufferHeight) {
    map.width = bufferWidth;
    map.height = bufferHeight;
  }
  const ctx = mapContext, length = TRAIL.at(-1).end;
  const x = distance => width * (.13 + .74 * distance / length);
  const y = elevation => height * (.70 - .018 * elevation);
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = '#d7be91';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x(0), y(0));
  let start = 0, elevation = 0, playerElevation = 0;
  for (const segment of TRAIL) {
    playerElevation += Math.max(0, Math.min(segment.end, state.distance) - start) * segment.grade;
    elevation += (segment.end - start) * segment.grade;
    ctx.lineTo(x(segment.end), y(elevation));
    start = segment.end;
  }
  ctx.stroke();
  ctx.save();
  ctx.translate(x(state.distance), y(playerElevation) - 16);
  ctx.rotate(-state.lean);
  ctx.strokeStyle = '#f2d29a';
  ctx.strokeRect(-12, -14, 24, 28);
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.lineTo(0, 14);
  ctx.stroke();
  ctx.restore();
}

function frame(time) {
  const seconds = lastTime === undefined ? 0 : (time - lastTime) / 1000;
  lastTime = time;
  if (started && !paused && !help.open && !result.open && !document.hidden) {
    stepCarry(state, { pace: Number(pace.value) / 100, brace: Number(brace.value) / 100 }, seconds);
    draw();
    if (state.phase !== 'carrying') {
      clearCarry();
      setText('result-title', state.phase === 'summit' ? 'Summit reached' : 'The gate fell');
      if (state.phase === 'summit') progress.complete(state.crosswind ? 2 : 1);
      byId('crosswind-next').hidden = state.phase !== 'summit' || state.crosswind;
      result.returnValue = '';
      result.showModal();
    } else if (state.elapsed >= nextSave) {
      saveCarry();
      nextSave = state.elapsed + 3;
    }
  }
  requestAnimationFrame(frame);
}

function graphicsLost() {
  scene?.dispose();
  scene = undefined;
  canvas.hidden = true;
  map.hidden = false;
  draw();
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
  if (paused) saveCarry();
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
  clearCarry();
  state = createCarry(crosswind);
  nextSave = 3;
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
start.textContent = checkpoint ? 'Resume saved ascent' : state.crosswind ? 'Start crosswind ascent' : 'Start ascent';
document.addEventListener('visibilitychange', () => {
  if (document.hidden && started && state.phase === 'carrying') setPaused(true);
});
addEventListener('pagehide', saveCarry);
addEventListener('resize', () => { if (!map.hidden) draw(); });
draw();
requestAnimationFrame(frame);
