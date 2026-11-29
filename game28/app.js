import { advanceShelterPlan, createShelterPlan, passageLimits, PATHS, resumeShelterPlan, SCENARIOS, STOPS } from './engine.js';
import { createThebezScene } from './scene.js';
import { campaign } from '../shared/progression.js';

const byId = id => document.getElementById(id);
const canvas = byId('district');
const ctx = canvas.getContext('2d');
const result = byId('result');
const advance = byId('advance');
const help = byId('help');
const scenarioSelect = byId('scenario-select');
const allocations = {};
const progress = campaign('thebez');
const attemptKey = 'adigun.thebez.plan.v1';
let state = createShelterPlan(Math.min(progress.unlocked, SCENARIOS.length) - 1);
let rounds = [];
try {
  const saved = JSON.parse(localStorage.getItem(attemptKey));
  if (saved?.stage < progress.unlocked) {
    const resumed = resumeShelterPlan(saved.stage, saved.rounds);
    if (resumed) {
      state = resumed;
      rounds = saved.rounds;
    }
  }
} catch {}
let plannedGroups = state.groups;
const town = byId('town');
let scene;
try {
  scene = createThebezScene(town);
  scene.onResize(draw);
} catch {
  town.hidden = true;
}
town.addEventListener('stage-lost', () => {
  scene?.dispose();
  scene = undefined;
  town.hidden = true;
  draw();
});

function available(path, index) {
  const otherAssignments = PATHS.filter(other => other.from === path.from && other !== path)
    .reduce((sum, other) => sum + (allocations[other.id] ?? 0), 0);
  return Math.min(passageLimits(state)[index], state.groups[path.from] - otherAssignments);
}

const tiles = PATHS.map((path, index) => {
  const button = document.createElement('button');
  button.className = 'route';
  const number = document.createElement('small');
  number.textContent = index + 1;
  const count = document.createElement('b');
  button.append(number, count);
  button.addEventListener('click', () => {
    const current = allocations[path.id] ?? 0;
    allocations[path.id] = current >= available(path, index) ? 0 : current + 1;
    render();
  });
  byId('routes').append(button);
  return { button, count };
});

function draw() {
  if (!ctx) return;
  const { width, height } = canvas.getBoundingClientRect();
  const density = Math.min(devicePixelRatio, 2);
  const bufferWidth = Math.round(width * density), bufferHeight = Math.round(height * density);
  if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
    canvas.width = bufferWidth;
    canvas.height = bufferHeight;
  }
  ctx.setTransform(density, 0, 0, density, 0, 0);
  ctx.clearRect(0, 0, width, height);
  const limits = passageLimits(state);
  const projected = scene?.draw(allocations, limits);
  if (!projected) drawGround(width, height);

  const half = Math.min(width * .26, 210);
  const center = width / 2;
  const points = projected ?? {
    market: [center - half, height * .72],
    terraces: [center + half, height * .72],
    courtyard: [center - half, height * .47],
    stair: [center + half, height * .47],
    shelter: [center, height * .24]
  };
  PATHS.forEach(({ id, from, to }, index) => {
    const count = allocations[id] ?? 0;
    const [x0, y0] = points[from], [x1, y1] = points[to];
    if (!projected) {
      ctx.strokeStyle = count ? '#ffda92' : limits[index] === 0 ? '#806b65' : '#c7a883';
      ctx.lineWidth = count ? 4 : 1.5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
    const t = index === 1 || index === 2 ? .39 : .55;
    textBox(limits[index] === 0 ? `×${index + 1}` : String(index + 1),
      x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, count ? '#705130' : '#26252c');
  });
  for (const [stop, [x, y]] of Object.entries(points)) {
    const current = state.groups[stop], planned = plannedGroups[stop];
    const count = current === planned ? current : `${current} → ${planned}`;
    textBox(`${STOPS[stop]} · ${count}`, x, y, current === planned ? (stop === 'shelter' ? '#574638' : '#252831') : '#705130');
  }
}

function drawGround(width, height) {
  const ground = ctx.createRadialGradient(width * .5, height * .53, 0, width * .5, height * .53, Math.max(width, height) * .64);
  ground.addColorStop(0, '#6d5640');
  ground.addColorStop(1, '#232a32');
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = '#eec39419';
  ctx.lineWidth = 1;
  for (let band = 0; band < 19; band++) {
    ctx.beginPath();
    for (let step = 0; step <= 64; step++) {
      const x = width * step / 64;
      const y = height * (band * .062 - .1 + .065 * Math.sin(step / 10 + band / 3));
      if (step === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function textBox(text, x, y, background) {
  ctx.font = '600 12px system-ui';
  const width = ctx.measureText(text).width + 18;
  ctx.fillStyle = background;
  ctx.beginPath();
  ctx.roundRect(x - width / 2, y - 13, width, 26, 7);
  ctx.fill();
  ctx.fillStyle = '#fff0d8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

function render() {
  plannedGroups = Object.values(allocations).some(Boolean) ? advanceShelterPlan(state, allocations).groups : state.groups;
  PATHS.forEach((path, index) => {
    const { button, count } = tiles[index];
    const assigned = allocations[path.id] ?? 0;
    const capacity = available(path, index);
    count.textContent = assigned;
    button.disabled = capacity === 0 || state.phase !== 'planning';
    const description = passageLimits(state)[index] === 0 ? 'Closed this round' : `${assigned} of ${capacity} assigned`;
    button.setAttribute('aria-label', `Passage ${index + 1}, ${STOPS[path.from]} to ${STOPS[path.to]}. ${description}`);
    button.title = `${STOPS[path.from]} → ${STOPS[path.to]}`;
  });
  advance.disabled = state.phase !== 'planning';
  const scenario = SCENARIOS[state.stage];
  byId('round').textContent = `${state.round}/${scenario.rounds}`;
  byId('sheltered').textContent = `${state.groups.shelter}/${scenario.market + scenario.terraces}`;
  const counts = Object.entries(state.groups).map(([stop, count]) => {
    const planned = plannedGroups[stop];
    return count === planned ? `${STOPS[stop]} ${count}` : `${STOPS[stop]} ${count}, ${planned} after advance`;
  });
  byId('status').textContent = `${scenario.title}. Round ${state.round} of ${scenario.rounds}. ${counts.join('. ')}.`;
  draw();
}

advance.addEventListener('click', () => {
  state = advanceShelterPlan(state, allocations);
  scene?.animateWalk(allocations);
  rounds.push({ ...allocations });
  if (state.phase === 'planning') {
    try { localStorage.setItem(attemptKey, JSON.stringify({ stage: state.stage, rounds })); } catch {}
  } else discardAttempt();
  clearAssignments();
  render();
  if (state.phase !== 'planning') {
    if (state.phase === 'sheltered') progress.complete(state.stage + 1);
    byId('result-title').textContent = state.phase === 'sheltered' ? 'Everyone reached shelter' : 'The route plan ran out of rounds';
    const scenario = SCENARIOS[state.stage];
    byId('result-count').textContent = `${state.groups.shelter} of ${scenario.market + scenario.terraces} residents reached the tower.`;
    byId('continue').hidden = state.phase !== 'sheltered' || state.stage + 1 === SCENARIOS.length;
    result.returnValue = '';
    result.showModal();
  }
});
function clearAssignments() {
  for (const { id } of PATHS) delete allocations[id];
}

function discardAttempt() {
  rounds = [];
  try { localStorage.removeItem(attemptKey); } catch {}
}

result.addEventListener('close', () => {
  scene?.clearWalk();
  state = createShelterPlan(result.returnValue === 'next' ? state.stage + 1 : state.stage);
  render();
  tiles[0].button.focus();
});
byId('help-open').addEventListener('click', () => {
  scenarioSelect.replaceChildren(...SCENARIOS.map(({ title }, index) => {
    const option = new Option(title, index, false, index === state.stage);
    option.disabled = index >= progress.unlocked;
    return option;
  }));
  help.returnValue = '';
  help.showModal();
});
help.addEventListener('close', () => {
  if (help.returnValue !== 'scenario') return;
  const stage = Number(scenarioSelect.value);
  if (!Number.isInteger(stage) || stage < 0 || stage >= Math.min(progress.unlocked, SCENARIOS.length)) return;
  state = createShelterPlan(stage);
  scene?.clearWalk();
  discardAttempt();
  clearAssignments();
  render();
  tiles[0].button.focus();
});
addEventListener('resize', draw);
render();
