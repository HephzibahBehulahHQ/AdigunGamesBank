import { advanceHarvest, createHarvest, HARVESTS, harvestActions, LOCATIONS, wellWait } from './engine.js';
import { campaign } from '../shared/progression.js';

const plots = {
  home: { name: 'Naomi’s home', x: .31, y: .70 },
  well: { name: 'Well', x: .72, y: .60 },
  near: { name: 'Near row', x: .29, y: .46 },
  ridge: { name: 'Ridge row', x: .71, y: .35 },
  far: { name: 'Far row', x: .34, y: .23 }
};
const byId = id => document.getElementById(id);
const canvas = byId('map');
const ctx = canvas.getContext('2d');
const help = byId('help');
const result = byId('result');
const progress = campaign('ruth-harvest');
let state = createHarvest(Math.min(HARVESTS.length, progress.unlocked) - 1);
let scene;
const buttons = Object.fromEntries(Object.entries(plots).map(([id, plot]) => {
  const button = document.createElement('button');
  button.className = 'location';
  button.style.left = `${plot.x * 100}%`;
  button.style.top = `${plot.y * 100}%`;
  button.dataset.place = id;
  const badge = document.createElement('small');
  button.append(plot.name, badge);
  button.addEventListener('click', () => act(`walk:${id}`));
  byId('field').append(button);
  return [id, { button, badge }];
}));
const actions = ['glean', 'drink', 'unload', 'wait'];

function draw() {
  if (scene) {
    for (const [id, point] of Object.entries(scene.draw(state) ?? {})) {
      buttons[id].button.style.left = `${point.x}%`;
      buttons[id].button.style.top = `${point.y}%`;
    }
    return;
  }
  if (!ctx) return;
  const { width, height } = canvas.getBoundingClientRect();
  const density = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  ctx.scale(density, density);
  const light = ctx.createLinearGradient(0, 0, width, height);
  light.addColorStop(0, '#99804f');
  light.addColorStop(.56, '#5d5538');
  light.addColorStop(1, '#2d3021');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, width, height);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#e3c59186';
  for (const [from, neighbors] of Object.entries(LOCATIONS)) {
    for (const to of neighbors) {
      if (from >= to) continue;
      ctx.beginPath();
      ctx.moveTo(plots[from].x * width, plots[from].y * height);
      ctx.lineTo(plots[to].x * width, plots[to].y * height);
      ctx.stroke();
    }
  }
}

function render() {
  const plan = HARVESTS[state.stage];
  const legal = harvestActions(state);
  const waitForWell = wellWait(state);
  byId('daylight').textContent = plan.turns - state.turn;
  byId('energy').textContent = state.energy;
  byId('basket').textContent = `${state.basket}/${plan.basket}`;
  byId('bank').textContent = `${state.bank}/${plan.goal}`;
  for (const [id, { button, badge }] of Object.entries(buttons)) {
    const readyIn = plan.ripe[id] - state.turn;
    const bundleIn = plan.bundle?.place === id ? plan.bundle.turn - state.turn : 0;
    badge.textContent = id in state.grain
      ? readyIn > 0 ? `Clears in ${readyIn}` : bundleIn > 0 ? `${state.grain[id]} · +${plan.bundle.grain} in ${bundleIn}` : `${state.grain[id]} grain`
      : id === 'well' && waitForWell ? `Queue · ${waitForWell}` : '';
    if (state.place === id) button.setAttribute('aria-current', 'location');
    else button.removeAttribute('aria-current');
    button.disabled = !legal.includes(`walk:${id}`);
  }
  for (const action of actions) byId(action).disabled = !legal.includes(action);
  byId('status').textContent = `${plots[state.place].name}. ${plan.turns - state.turn} turns left. Energy ${state.energy}. Basket ${state.basket} of ${plan.basket}. Delivered ${state.bank} of ${plan.goal}.`;
  if (waitForWell) byId('status').textContent += ` The well is available in ${waitForWell} turns.`;
  if (plan.bundle && state.turn < plan.bundle.turn) {
    byId('status').textContent += ` Reapers leave ${plan.bundle.grain} grain at the ${plots[plan.bundle.place].name} in ${plan.bundle.turn - state.turn} turns.`;
  }
  if (scene) draw();
}

function act(action) {
  const next = advanceHarvest(state, action);
  if (next === state) return;
  const focused = document.activeElement;
  state = next;
  render();
  if (state.phase === 'gleaning') {
    if (focused.disabled) {
      const nextAction = actions.slice(0, 3).map(byId).find(button => !button.disabled);
      const nextLocation = Object.values(buttons).find(({ button }) => !button.disabled);
      (nextAction ?? nextLocation?.button ?? byId('wait')).focus();
    }
    return;
  }
  const cleared = state.phase === 'delivered';
  if (cleared) progress.complete(state.stage + 1);
  byId('result-title').textContent = cleared ? 'Harvest delivered' : 'Sunset';
  byId('result-copy').textContent = `${state.bank} of ${HARVESTS[state.stage].goal} measures reached Naomi’s home.`;
  byId('next').hidden = !cleared || state.stage + 1 === HARVESTS.length;
  result.returnValue = '';
  result.showModal();
}

function restart(stage) {
  state = createHarvest(stage);
  render();
  byId('field').focus();
}
for (const action of actions) byId(action).addEventListener('click', () => act(action));
byId('help-open').addEventListener('click', () => {
  byId('stage').replaceChildren(...HARVESTS.map(({ title }, index) => {
    const option = new Option(title, index, false, state.stage === index);
    option.disabled = index >= progress.unlocked;
    return option;
  }));
  help.returnValue = '';
  help.showModal();
});
help.addEventListener('close', () => {
  if (help.returnValue === 'restart') restart(Number(byId('stage').value));
});
result.addEventListener('close', () => restart(state.stage + Number(result.returnValue === 'next')));
new ResizeObserver(draw).observe(canvas);
draw();
render();
const terrain = byId('harvest-scene');
if (window.WebGL2RenderingContext) {
  import('./scene.js').then(({ createHarvestScene }) => {
    terrain.hidden = false;
    scene = createHarvestScene(terrain);
    draw();
  }).catch(() => { terrain.hidden = true; });
  terrain.addEventListener('stage-lost', () => {
    scene?.dispose();
    scene = undefined;
    terrain.hidden = true;
    for (const [id, plot] of Object.entries(plots)) {
      buttons[id].button.style.left = `${plot.x * 100}%`;
      buttons[id].button.style.top = `${plot.y * 100}%`;
    }
    draw();
  });
}
