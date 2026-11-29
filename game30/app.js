import { advanceJourney, createJourney, JOURNEYS, journeyActions, SITES } from './engine.js';
import { campaign } from '../shared/progression.js';

const $ = id => document.getElementById(id);
const progress = campaign('samaritan-road');
const canvas = $('road'), help = $('help'), result = $('result');
let state = createJourney(Math.min(JOURNEYS.length, progress.unlocked) - 1);
let scene;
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

function draw() {
  const positions = scene?.draw(state) ?? fallback;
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
  $('light').textContent = `☼ ${light}`;
  $('stamina').textContent = `◆ ${state.stamina}`;
  $('place').textContent = SITES[state.place];
  for (const [id, { button, cost }] of stops) {
    const action = available.get(id);
    button.disabled = !action;
    if (state.place === id) button.setAttribute('aria-current', 'location');
    else button.removeAttribute('aria-current');
    cost.textContent = action ? `${action.turns}☼ · ${action.effort}◆`
      : id === 'ford' && fordWait ? `Opens in ${fordWait}`
        : id === 'ridge' && plan.blockedRidge ? 'Closed' : '';
  }
  for (const button of dock) button.hidden = !available.has(button.dataset.action);
  $('status').textContent = `${plan.title}. ${SITES[state.place]}. ${light} daylight turns. ${state.stamina} stamina.${fordWait ? ` The ford opens in ${fordWait} turns.` : ''}`;
  draw();
}

function act(id) {
  const next = advanceJourney(state, id);
  if (next === state) return;
  state = next;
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

for (const button of dock) button.addEventListener('click', () => act(button.dataset.action));
$('help-open').addEventListener('click', () => help.showModal());
result.addEventListener('close', () => {
  state = createJourney(state.stage + Number(result.returnValue === 'next'));
  render();
  dock[0].focus();
});
canvas.addEventListener('stage-lost', () => {
  scene?.dispose();
  scene = undefined;
  draw();
});
new ResizeObserver(draw).observe(canvas);
render();
if (window.WebGL2RenderingContext) {
  import('./scene.js').then(({ createRoadScene }) => {
    scene = createRoadScene(canvas);
    draw();
  }).catch(() => { draw(); });
}
