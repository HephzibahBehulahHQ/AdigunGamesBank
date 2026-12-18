import { GRAVITY } from '../game23/engine.js';
import { gameTours } from './game-tours.js';
const overview = document.querySelector('#overview');
const arena = document.querySelector('#studio');
const frame = document.querySelector('#arena-game');
const back = document.querySelector('#arena-back');
const picker = document.querySelector('#arena-select');
const shellMenu = document.querySelector('.shell-tools');
const tour = document.querySelector('#arena-tour');
const tourBack = document.querySelector('#arena-tour-back');
const tourNext = document.querySelector('#arena-tour-next');
const speedInput = document.querySelector('#flight-speed');
const speedValue = document.querySelector('#flight-speed-value');
const prediction = document.querySelector('#flight-prediction');
function showStudioChrome(active) {
  for (const element of document.querySelectorAll('[data-studio-only]')) element.hidden = !active;
  document.querySelector('[data-open-studio]').hidden = active;
  document.querySelector('.shell-tools').open = false;
}
const canvas = document.querySelector('#flight-preview');
const timeReadout = document.querySelector('#flight-time');
const pause = document.querySelector('#flight-pause');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const context = canvas.getContext('2d');
let selectedGame = null;
let overviewScroll = 0;
let returnFocus;
let previewFrame = 0;
let paused = false;
let elapsed = .5;
let tourIndex = 0;

function showTourStep() {
  const steps = gameTours[selectedGame];
  document.querySelector('#arena-tour-step').textContent = steps[tourIndex];
  tourBack.disabled = tourIndex === 0;
  tourNext.textContent = tourIndex === steps.length - 1 ? 'Done' : 'Next';
}

document.querySelector('#arena-tour-open').addEventListener('click', () => {
  if (arena.inert || !gameTours[selectedGame]) return;
  shellMenu.open = false;
  tourIndex = 0;
  document.querySelector('#arena-tour-title').textContent = picker.selectedOptions[0]?.textContent || 'How to play';
  showTourStep();
  tour.showModal();
  tourNext.focus();
});
tourBack.addEventListener('click', () => {
  tourIndex--;
  showTourStep();
  if (tourBack.disabled) tourNext.focus();
});
tourNext.addEventListener('click', () => {
  if (tourIndex === gameTours[selectedGame].length - 1) tour.close();
  else {
    tourIndex++;
    showTourStep();
  }
});
tour.addEventListener('close', () => {
  if (!arena.hidden) shellMenu.querySelector('summary').focus({ preventScroll: true });
});
let mouseX, mouseY;
function trackMenuMouse(event, outside) {
  if (event.pointerType !== 'mouse') return;
  const moved = mouseX !== event.screenX || mouseY !== event.screenY;
  mouseX = event.screenX;
  mouseY = event.screenY;
  if (moved && outside && shellMenu.open) shellMenu.open = false;
}
// Screen coordinates stay stable when language changes move the header
// and when the pointer first crosses into the game's coordinate space.
document.addEventListener('pointerdown', event => trackMenuMouse(event, false), { capture: true });
document.addEventListener('pointermove', event => {
  trackMenuMouse(event, !shellMenu.contains(event.target));
}, { capture: true });
frame.addEventListener('load', () => {
  frame.contentDocument?.addEventListener('pointermove', event => trackMenuMouse(event, true), { capture: true });
});

function updateRoute() {
  if (tour.open) tour.close();
  const match = location.hash.match(/^#studio(?:\?game=(game(?:[1-9]|1\d|2[0-4]|26)))?$/);
  if (match) {
    if (!selectedGame) {
      overviewScroll = scrollY;
      returnFocus = document.activeElement;
    }
    const game = match[1] ?? 'game24';
    showStudioChrome(true);
    picker.value = game;
    for (const video of overview.querySelectorAll('video')) video.pause();
    overview.hidden = true;
    arena.hidden = false;
    document.documentElement.classList.add('arena-active');
    if (selectedGame !== game) frame.src = new URL(`../${game}/`, import.meta.url);
    selectedGame = game;
    back.focus({ preventScroll: true });
    return;
  }

  if (!selectedGame) return;
  showStudioChrome(false);
  selectedGame = null;
  frame.removeAttribute('src');
  arena.hidden = true;
  overview.hidden = false;
  showOverviewView();
  document.documentElement.classList.remove('arena-active');
  if (!location.hash) scrollTo({ top: overviewScroll, behavior: 'instant' });
  const target = returnFocus?.matches('a[href^="#studio"]') && returnFocus.getClientRects().length ? returnFocus : document.querySelector('[data-open-studio]');
  target.focus({ preventScroll: true });
}

// Account expiry/unlock must preserve the existing iframe and game state.
picker.addEventListener('change', () => {
  if (/^game(?:[1-9]|1\d|2[0-4]|26)$/.test(picker.value)) location.hash = '#studio?game=' + picker.value;
});

back.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.pushState(null, '', location.pathname + location.search + '#library');
  updateRoute();
});
addEventListener('hashchange', updateRoute);
addEventListener('popstate', updateRoute);
updateRoute();

function paint(milliseconds) {
  if (!context || overview.hidden) return;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  if (!width || !height) return;
  const density = Math.min(devicePixelRatio, 2);
  const pixelWidth = Math.round(width * density), pixelHeight = Math.round(height * density);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  context.setTransform(density, 0, 0, density, 0, 0);
  const glow = context.createRadialGradient(width * .58, height * .44, 0, width * .58, height * .44, width * .65);
  glow.addColorStop(0, '#291d50');
  glow.addColorStop(1, '#090e22');
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);
  context.fillStyle = '#9cacda28';
  for (let x = 0; x < width; x += 19) {
    for (let y = 0; y < height; y += 19) context.fillRect(x, y, 1, 1);
  }

  // Ideal ground-level launch: the native Valley engine's gravity, no drag.
  const velocity = Number(speedInput.value), duration = 2 * velocity / GRAVITY;
  const xAt = seconds => width * (.08 + .84 * seconds / (18 / GRAVITY));
  const yAt = seconds => height * (.48 - .075 * (velocity * seconds - GRAVITY * seconds ** 2 / 2));
  speedValue.textContent = `${velocity.toFixed(1)} m/s`;
  prediction.textContent = `Flight: ${duration.toFixed(2)} s · Peak: ${(velocity ** 2 / (2 * GRAVITY)).toFixed(2)} m`;
  context.beginPath();
  for (let i = 0; i <= 48; i++) context.lineTo(xAt(i / 48 * duration), yAt(i / 48 * duration));
  context.strokeStyle = '#9cf5ffad';
  context.lineWidth = 2;
  context.stroke();
  if (!reducedMotion.matches && !paused) elapsed = (milliseconds / (duration * 1000)) % 1;
  context.beginPath();
  context.arc(xAt(elapsed * duration), yAt(elapsed * duration), 5, 0, 2 * Math.PI);
  context.fillStyle = '#bcfbff';
  context.shadowBlur = 16;
  context.shadowColor = '#66e9ff';
  context.fill();
  context.shadowBlur = 0;
  timeReadout.textContent = `${(elapsed * duration).toFixed(2)} s`;
}

function tick(time) {
  previewFrame = 0;
  paint(time);
  if (!reducedMotion.matches && !paused) restartPreview();
}

function restartPreview() {
  if (!overview.hidden && canvas.getClientRects().length && !previewFrame) previewFrame = requestAnimationFrame(tick);
}
addEventListener('hashchange', restartPreview);
addEventListener('popstate', restartPreview);
back.addEventListener('click', restartPreview);
reducedMotion.addEventListener('change', restartPreview);
pause.addEventListener('click', () => {
  paused = !paused;
  pause.setAttribute('aria-pressed', String(paused));
  restartPreview();
});
addEventListener('resize', () => { if (reducedMotion.matches || paused) paint(performance.now()); });
restartPreview();

speedInput.addEventListener('input', () => { paint(performance.now()); restartPreview(); });

const compactHeader = matchMedia('(max-width: 650px)');
function placeThemeControl() {
  const button = document.querySelector('#theme');
  const focused = document.activeElement === button;
  document.querySelector(compactHeader.matches ? '#theme-menu-slot' : '#theme-desktop-slot').append(button);
  if (compactHeader.matches && focused) { document.querySelector('.shell-tools').open = true; button.focus({preventScroll:true}); }
}
compactHeader.addEventListener('change', placeThemeControl);
placeThemeControl();

// Long reference material has an explicit view; the lesson opens without page scrolling.
function showOverviewView() {
  const name = location.hash.slice(1);
  const selected = ['library', 'learning', 'films', 'project'].includes(name) ? name : 'home';
  for (const section of document.querySelectorAll('#overview main > section')) section.hidden = section.id !== selected;
  for (const link of document.querySelectorAll('.overview-tabs a')) {
    if (link.hash === '#' + selected) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.querySelector('#overview main').scrollTop = 0;
}
addEventListener('hashchange', showOverviewView);
addEventListener('popstate', showOverviewView);
showOverviewView();

addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  for (const disclosure of document.querySelectorAll('.shell-tools[open], .company-links[open]')) {
    disclosure.open = false;
    disclosure.querySelector('summary').focus({preventScroll: true});
  }
});
document.querySelector('.shell-popover').addEventListener('click', event => {
  if (event.target.closest('a')) document.querySelector('.shell-tools').open = false;
});

// Keep the product assistant above a footer expanded by real company links.
const companyFooter = document.querySelector('.hb-footer');
new ResizeObserver(() => {
  document.body.style.setProperty('--company-footer-height', companyFooter.getBoundingClientRect().height + 'px');
}).observe(companyFooter);
