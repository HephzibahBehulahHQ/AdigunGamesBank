import { advanceJourney, createJourney, JOURNEYS, journeyActions, journeyRoutes, resumeJourney, roadClosed, ROADS, SITES } from './engine.js';
import { campaign } from '../shared/progression.js';

const $ = id => document.getElementById(id);
const progress = campaign('samaritan-road');
const canvas = $('road'), help = $('help'), result = $('result');
const view = $('camera-view');
const map = $('route-map'), mapContext = map.getContext('2d');
const attemptKey = stage => `adigun.journey.v1.samaritan-road.${stage}`;
const initialStage = Math.min(JOURNEYS.length, progress.unlocked) - 1;
function loadAttempt(stage) {
  try {
    const saved = JSON.parse(localStorage.getItem(attemptKey(stage)) ?? 'null');
    const resumed = resumeJourney(stage, saved);
    if (resumed) return [resumed, saved];
  } catch {}
  return [createJourney(stage), []];
}
let [state, attempt] = loadAttempt(initialStage);
let scene;
let closeView = false;
const fallback = { road: [24, 68], ridge: [24, 45], shade: [73, 58], ford: [73, 36], inn: [48, 25] };
const stops = new Map(Object.entries(SITES).map(([id, name]) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.action = id;
  const cost = document.createElement('small');
  button.append(name, cost);
  button.addEventListener('click', () => act(id));
  $('stops').append(button);
  return [id, { button, cost }];
}));
const dock = [...document.querySelectorAll('.dock button')];

function drawRouteMap() {
  if (!mapContext || !map.clientWidth || !map.clientHeight) return;
  const width = map.clientWidth, height = map.clientHeight;
  const density = Math.min(devicePixelRatio, 2);
  map.width = Math.round(width * density);
  map.height = Math.round(height * density);
  mapContext.scale(density, density);
  const ground = mapContext.createLinearGradient(0, 0, 0, height);
  ground.addColorStop(0, '#695442');
  ground.addColorStop(1, '#2e241d');
  mapContext.fillStyle = ground;
  mapContext.fillRect(0, 0, width, height);
  const coordinate = id => {
    const [x, y] = fallback[id];
    return [x * width / 100, y * height / 100];
  };
  mapContext.lineWidth = 3;
  mapContext.lineCap = 'round';
  for (const [from, to, turns] of ROADS) {
    const closed = roadClosed(state, from, to, turns);
    mapContext.setLineDash(closed ? [7, 7] : []);
    mapContext.strokeStyle = closed ? '#dda18a' : '#e5c695';
    mapContext.beginPath();
    mapContext.moveTo(...coordinate(from));
    mapContext.lineTo(...coordinate(to));
    mapContext.stroke();
  }
}

function draw() {
  view.hidden = !scene;
  $('studio').dataset.camera = closeView && scene ? 'close' : 'overview';
  map.hidden = Boolean(scene);
  canvas.hidden = !scene;
  if (!scene) drawRouteMap();
  const positions = scene?.draw(state, closeView) ?? fallback;
  for (const [id, { button }] of stops) {
    const [x, y] = positions[id];
    button.style.left = `${x}%`;
    button.style.top = `${y}%`;
  }
}

function render() {
  const plan = JOURNEYS[state.stage];
  const available = new Map(journeyActions(state).map(action => [action.id, action]));
  const light = plan.daylight - state.elapsed;
  const fordWait = Math.max(0, plan.fordOpens - state.elapsed);
  const fordRemaining = plan.fordCloses === undefined ? null : Math.max(0, plan.fordCloses - state.elapsed);
  const routes = state.passenger && state.phase === 'travel' && !(plan.stayAtInn && state.place === 'inn')
    ? journeyRoutes(state) : [];
  const connected = new Set(routes.map(route => route.id));
  const closed = new Set(routes.filter(route => route.closed).map(route => route.id));
  const tired = new Map(routes.filter(route => !route.closed && route.effort > state.stamina)
    .map(route => [route.id, route.effort]));
  $('light').textContent = state.overnight ? '☼ AM' : `☼ ${light}`;
  $('stamina').textContent = `◆ ${state.stamina}`;
  $('place').textContent = state.place === 'ford' && fordRemaining !== null && fordRemaining > 0
    ? `Ford · ${fordRemaining}☼` : SITES[state.place];
  for (const [id, { button, cost }] of stops) {
    const action = available.get(id);
    button.disabled = !action;
    button.toggleAttribute('data-connected', connected.has(id));
    if (state.place === id) button.setAttribute('aria-current', 'location');
    else button.removeAttribute('aria-current');
    cost.textContent = action ? `${action.turns}☼ · ${action.effort}◆`
      : id === 'ford' && fordWait ? `Opens in ${fordWait}`
        : closed.has(id) || (id === 'ridge' && plan.blockedRidge) ? 'Closed'
          : tired.has(id) ? `Needs ${tired.get(id)}◆` : '';
    if (id === 'ford' && !fordWait && fordRemaining !== null) {
      const window = fordRemaining ? `Closes in ${fordRemaining}` : 'Flooded';
      cost.textContent += cost.textContent ? ` · ${window}` : window;
    }
  }
  for (const button of dock) button.hidden = !available.has(button.dataset.action);
  $('status').textContent = state.overnight
    ? `${plan.title}. Morning at the inn. The traveler is resting. Pay the innkeeper to complete the handoff.`
    : `${plan.title}. ${SITES[state.place]}. ${light} daylight turns. ${state.stamina} stamina.${fordWait ? ` The ford opens in ${fordWait} turns.` : ''}`;
  if (!fordWait && fordRemaining !== null) {
    $('status').textContent += fordRemaining ? ` The ford closes in ${fordRemaining} turns.` : ' The ford has flooded again.';
  }
  for (const [id, effort] of tired) $('status').textContent += ` ${SITES[id]} needs ${effort} stamina.`;
  draw();
}

function act(id) {
  const next = advanceJourney(state, id);
  if (next === state) return;
  state = next;
  if (state.phase === 'travel') {
    attempt.push(id);
    try { localStorage.setItem(attemptKey(state.stage), JSON.stringify(attempt)); } catch {}
  } else clearAttempt();
  render();
  if (state.phase === 'travel') {
    if (document.activeElement === document.body || document.activeElement.disabled || document.activeElement.hidden) {
      (dock.find(button => !button.hidden) ?? $('help-open')).focus();
    }
    return;
  }
  const success = state.phase === 'sheltered';
  if (success) progress.complete(state.stage + 1);
  $('result-title').textContent = success ? 'Traveler sheltered' : 'Nightfall';
  $('result-copy').textContent = success ? 'The innkeeper accepted two denarii and took over care.' : 'Daylight ran out before the handoff.';
  $('next').hidden = !success || state.stage === JOURNEYS.length - 1;
  result.returnValue = '';
  result.showModal();
}

function clearAttempt() {
  attempt = [];
  try { localStorage.removeItem(attemptKey(state.stage)); } catch {}
}

function restart(stage) {
  if (state.stage === stage) {
    clearAttempt();
    state = createJourney(stage);
  } else [state, attempt] = loadAttempt(stage);
  render();
  (dock.find(button => !button.hidden) ?? $('help-open')).focus();
}

for (const button of dock) button.addEventListener('click', () => act(button.dataset.action));
$('help-open').addEventListener('click', () => {
  $('help-journey').textContent = JOURNEYS[state.stage].title;
  help.returnValue = '';
  help.showModal();
});
help.addEventListener('close', () => {
  if (help.returnValue === 'restart') restart(state.stage);
});
view.addEventListener('click', () => {
  closeView = !closeView;
  view.setAttribute('aria-pressed', String(closeView));
  draw();
});
result.addEventListener('close', () => {
  restart(state.stage + Number(result.returnValue === 'next'));
});
canvas.addEventListener('stage-lost', () => {
  const cameraFocused = document.activeElement === view;
  scene?.dispose();
  scene = undefined;
  closeView = false;
  view.setAttribute('aria-pressed', 'false');
  draw();
  if (cameraFocused) $('help-open').focus();
});
new ResizeObserver(draw).observe(canvas);
render();
if (window.WebGL2RenderingContext) {
  import('./scene.js').then(({ createRoadScene }) => {
    canvas.hidden = false;
    scene = createRoadScene(canvas);
    draw();
  }).catch(() => { draw(); });
}
