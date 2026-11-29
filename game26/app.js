import { createDistrictRun, DELIVERY_SECONDS, DEPOT, interactInDistrict, moveInDistrict, WORKSHOP } from './engine.js';
import { createDistrictScene } from './scene.js';

const byId = id => document.getElementById(id);
const canvas = byId('district');
const help = byId('help');
const result = byId('result');
const sprintButton = byId('sprint');
const pressed = new Set();
const keys = new Set(['w', 'a', 's', 'd', 'q', 'e', 'shift', 'f']);
let run = createDistrictRun();
let yaw = 0, dragging = null, dragX = 0, sprint = false, previousTime;
let scene;

function renderHud() {
  const delivering = run.mission === 'deliver';
  const target = delivering ? WORKSHOP : DEPOT;
  const dx = target.x - run.x, dz = target.z - run.z;
  const bearing = yaw - Math.atan2(dx, dz);
  byId('bearing').style.transform = `rotate(${bearing}rad)`;
  showText('objective', delivering ? 'Workshop' : 'Depot');
  showText('distance', `${Math.ceil(Math.hypot(dx, dz))} m`);
  byId('clock').hidden = !delivering;
  showText('clock', `${Math.ceil(DELIVERY_SECONDS - run.seconds)} s`);
}

function showText(id, value) {
  const node = byId(id);
  if (node.textContent !== value) node.textContent = value;
}

function interact() {
  if (!scene || help.open || result.open || !interactInDistrict(run)) return;
  renderHud();
  if (run.mission === 'delivered') conclude('Delivery complete');
  else scene.draw(run, yaw);
}

function conclude(title) {
  pressed.clear();
  byId('result-title').textContent = title;
  result.showModal();
}

function frame(time) {
  if (!scene) return;
  const elapsed = previousTime === undefined ? 0 : (time - previousTime) / 1000;
  previousTime = time;
  if (!document.hidden && !help.open && !result.open) {
    const forward = Number(pressed.has('w')) - Number(pressed.has('s'));
    const right = Number(pressed.has('d')) - Number(pressed.has('a'));
    const turn = Number(pressed.has('e')) - Number(pressed.has('q'));
    yaw -= turn * Math.min(elapsed, .25) * 1.6;
    moveInDistrict(run, {
      x: forward * Math.sin(yaw) - right * Math.cos(yaw),
      z: forward * Math.cos(yaw) + right * Math.sin(yaw),
      sprint: sprint || pressed.has('shift')
    }, elapsed);
    renderHud();
    if (forward || right || turn) scene.draw(run, yaw);
    if (run.mission === 'expired') conclude('Delivery time expired');
  }
  requestAnimationFrame(frame);
}

function graphicsUnavailable() {
  scene?.dispose();
  scene = null;
  document.querySelector('.controls').hidden = true;
  byId('graphics-error').hidden = false;
}

canvas.addEventListener('stage-lost', graphicsUnavailable);
try {
  scene = createDistrictScene(canvas);
} catch {
  graphicsUnavailable();
}

addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (!keys.has(key) || help.open || result.open || event.ctrlKey || event.altKey || event.metaKey) return;
  event.preventDefault();
  if (key === 'f') {
    if (!event.repeat) interact();
  } else pressed.add(key);
});
addEventListener('keyup', event => pressed.delete(event.key.toLowerCase()));
addEventListener('blur', () => pressed.clear());
document.addEventListener('visibilitychange', () => {
  previousTime = undefined;
  pressed.clear();
});
for (const button of document.querySelectorAll('[data-move]')) {
  const key = button.dataset.move;
  button.addEventListener('pointerdown', event => {
    button.setPointerCapture(event.pointerId);
    pressed.add(key);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, () => pressed.delete(key));
  }
}
canvas.addEventListener('pointerdown', event => {
  if (dragging !== null) return;
  dragging = event.pointerId;
  dragX = event.clientX;
  canvas.setPointerCapture(dragging);
});
canvas.addEventListener('pointermove', event => {
  if (event.pointerId !== dragging || !scene) return;
  yaw -= (event.clientX - dragX) * .008;
  dragX = event.clientX;
  renderHud();
  scene.draw(run, yaw);
});
canvas.addEventListener('lostpointercapture', () => { dragging = null; });
byId('interact').addEventListener('click', interact);
sprintButton.addEventListener('click', () => {
  sprint = !sprint;
  sprintButton.setAttribute('aria-pressed', String(sprint));
});
byId('help-open').addEventListener('click', () => {
  pressed.clear();
  help.showModal();
});
result.addEventListener('close', () => {
  run = createDistrictRun();
  yaw = 0;
  scene?.draw(run, yaw);
  renderHud();
  canvas.focus();
});
renderHud();
scene?.draw(run, yaw);
requestAnimationFrame(frame);
