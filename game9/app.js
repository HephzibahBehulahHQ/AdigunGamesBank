import { campaign, LEVEL_COUNT, tierFor } from '../shared/progression.js';
import { STEP, SAFETY_LINE, advance, clear, clearanceAt, createDrill, incomingAt, nextFeed } from './clearance.js';

const byId = (id) => document.getElementById(id);
const save = campaign('goal-line');
const levelInput = byId('level');
const angle = byId('angle');
const buttons = [...document.querySelectorAll('[data-move]')];
const next = byId('next');
const clearButton = byId('clear');
const canvas = byId('pitch');
const quality = byId('quality');
const graphics = byId('graphics');
let level = save.unlocked;
let state;
let pitch, noticeTimer;
function showNotice(value) {
  const notice = byId('message');
  if (notice.textContent === value) return;
  clearTimeout(noticeTimer);
  notice.textContent = value;
  notice.classList.toggle('sr-only', !value);
  if (value) noticeTimer = setTimeout(() => notice.classList.add('sr-only'), 3400);
}

function sideways(x) {
  if (Math.abs(x) < 0.005) return 'centre';
  return Math.abs(x).toFixed(2) + ' m ' + (x < 0 ? 'left' : 'right');
}

function update(message) {
  const feed = state.feeds[state.index];
  const ball = incomingAt(feed, state.tick * STEP);
  const aiming = Number(angle.value);
  const ready = state.result === 'ready';
  const finished = state.result === 'cleared' && state.index === state.feeds.length - 1;
  const safeEdge = feed.halfWidth;
  const projection = clearanceAt(ball, aiming, feed.drift, SAFETY_LINE);
  byId('campaign').textContent = 'Drill ' + level + ' of 10,000 · ' + tierFor(level) + ' · ' + save.completed + ' cleared';
  byId('ball').textContent = sideways(ball.x) + ', ' + Math.abs(ball.z).toFixed(2) + ' m ' + (ball.z < 0 ? 'behind' : 'from') + ' goal line';
  byId('defender').textContent = sideways(state.defender);
  byId('gate').textContent = sideways(feed.channel - safeEdge) + ' to ' + sideways(feed.channel + safeEdge);
  byId('projection').textContent = ball.z <= 2.3 ? sideways(projection.x) : 'Available inside contact zone';
  byId('angle-value').textContent = aiming + '°';
  byId('goal-aim').textContent = aiming + '°';
  byId('goal-distance').textContent = ball.z.toFixed(1) + 'm';
  byId('goal-position').textContent = state.defender.toFixed(1) + 'm';
  const inReach = Math.abs(ball.x - state.defender) <= 0.62 && ball.z <= 2.3 && ready;
  byId('contact').textContent = inReach ? 'Ball in reach.' : 'Close the gap before clearing.';
  clearButton.dataset.ready = String(inReach);
  if (message !== undefined) showNotice(message);
  levelInput.max = save.unlocked;
  buttons.forEach((button) => { button.disabled = !ready; });
  angle.disabled = clearButton.disabled = !ready;
  clearButton.hidden = !ready;
  document.querySelector('.goal-movement').hidden = !ready;
  document.querySelector('.goal-angle').hidden = !ready;
  next.hidden = state.result !== 'cleared' || (finished && level === LEVEL_COUNT);
  next.textContent = finished ? 'Next drill' : 'Next ball';
  pitch?.draw(state, feed, ball, aiming);
}

function load(levelNumber, moveFocus = false) {
  level = levelNumber;
  levelInput.value = levelNumber;
  state = createDrill(levelNumber);
  angle.value = 0;
  update('Ball 1 of ' + state.feeds.length + '. Move into its path.');
  if (moveFocus) buttons[1].focus();
}

buttons.forEach((button) => button.addEventListener('click', () => {
  advance(state, Number(button.dataset.move));
  if (state.result === 'conceded') {
    update('Goal conceded. Restart the drill to try again.');
    byId('retry').focus();
    return;
  }
  update('Ball ' + (state.index + 1) + ': ' + byDistance());
}));

function byDistance() {
  const ball = incomingAt(state.feeds[state.index], state.tick * STEP);
  return sideways(ball.x) + ', ' + ball.z.toFixed(2) + ' m from goal.';
}

angle.addEventListener('input', () => update());
clearButton.addEventListener('click', () => {
  if (clear(state, Number(angle.value))) {
    const finished = state.index === state.feeds.length - 1;
    if (finished) save.complete(level);
    update(finished ? 'Drill cleared. Progress saved in this browser.' : 'Safe clearance. Prepare for the next ball.');
    (next.hidden ? byId('retry') : next).focus();
    return;
  }
  update(state.result === 'missed' ? 'Missed contact. Restart the drill.' : 'Clearance missed the safe channel. Restart the drill.');
  byId('retry').focus();
});
next.addEventListener('click', () => {
  if (nextFeed(state)) {
    angle.value = 0;
    update('Ball ' + (state.index + 1) + ' of ' + state.feeds.length + '. Move into its path.');
    buttons[1].focus();
  } else if (state.result === 'cleared' && level < LEVEL_COUNT) {
    load(level + 1, true);
  }
});
byId('retry').addEventListener('click', () => load(level, true));
byId('help-open').addEventListener('click', () => byId('studio-help').showModal());
byId('load').addEventListener('click', () => {
  levelInput.max = save.unlocked;
  if (levelInput.reportValidity()) { byId('studio-help').close(); load(levelInput.valueAsNumber, true); }
});

function fallback() {
  byId('goal-fallback').append(byId('detail-readings'));
  byId('goal-fallback').hidden = false;
  canvas.hidden = true;
  quality.disabled = true;
  graphics.textContent = '3D unavailable. Use the drill controls and position readings to play.';
}
canvas.addEventListener('stage-lost', fallback);
load(level);

import('./pitch.js').then(({ createPitch }) => {
  pitch = createPitch({ canvas, qualitySelect: quality, status: graphics });
  update();
  const render = () => update();
  quality.addEventListener('change', render);
  new ResizeObserver(render).observe(canvas);
}).catch(fallback);
