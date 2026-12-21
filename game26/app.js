import { acceptDistrictContract, advanceDistrictDrive, canAdvanceDistrictWalkingCue, confirmWorkshopStage, CLINIC_DRIVE, CONTRACTS, createDistrictRun, CROSSINGS, DEPOT, DEPOT_DRIVE, DISTRICT, districtCanSprint, districtDeliveryAction, districtDrivingTarget, districtLandmarkAt, districtShuttleClearance, districtShuttleRoutes, districtShuttleExit, districtSurface, districtTarget, districtWalkingRoute, driveDistrictVehicle, exploreDistrict, inWorkshopBay, interactInDistrict, LANDMARKS, moveInDistrict, nearbyContracts, nearbyLandmark, NORTH_CROSSING, OVERLOOK_PAVING, PARK_BEDS, PLAZA_BORDER_BEDS, PLAZA_FOUNTAIN, PLAZA_PASSAGE, PLAZA_PAVING, PLAZA_PLANTERS, restoreDistrictContract, restoreDistrictRoam, restoreWorkshopPanel, SHUTTLE_ROUTES, SHUTTLE_STOPS, SOUTH_PLAZA, SPRINT_RESERVE, toggleWorkshopCircuit, validDrivingPose, validParkedShuttle, WEST_CORRIDOR_WALK, WEST_DEPOT_SHELTER, WORKSHOP, WORKSHOP_BAY, WORKSHOP_SERVICE_POINT, WORKSHOP_CIRCUITS, WORKSHOP_LIMIT, workshopLoad } from './engine.js';
import { createDistrictScene } from './scene.js';
import {cityContractCheckpoint,cityRoamCheckpoint,cityTrialCheckpoint,cityWorkshopCheckpoint,cityRecordsCheckpoint,captureCityCurrentModel,persistCityRecovery} from './native-progress.js';

const byId = id => document.getElementById(id);
const canvas = byId('district');
const help = byId('help');
const nativeRenderMode = byId('native-render-mode');
const graphicsRecovery = byId('graphics-error');
graphicsRecovery.addEventListener('cancel', event => event.preventDefault());
const graphicsExitNative = byId('graphics-exit-native');
const graphicsRetry = byId('graphics-retry');
graphicsRetry.addEventListener('click', () => location.reload());
const native16KRequested = new URLSearchParams(location.search).get('render') === '16k';
const pauseRide = byId('pause-ride');
const ridePause = byId('ride-pause');
const result = byId('result');
const driveResult = byId('drive-result');
const workshopPanel = byId('workshop-panel');
const offer = byId('offer');
const offerContract = byId('offer-contract');
const lighting = byId('lighting');
const quality = byId('quality');
const audioButton = byId('delivery-audio');
let deliverySound = true;
const map = byId('district-map');
const sprintButton = byId('sprint');
const pressed = new Map();
const keys = new Set(['w', 'a', 's', 'd', 'q', 'e', 'arrowup', 'arrowdown', 'home', 'shift', 'f', 'm']);
const clampPitch = angle => Math.max(-1.1, Math.min(1.1, angle));
const contractKey = 'adigun-city-contract';
const bestTimesKey = 'adigun-city-best-times';
const discoveriesKey = 'adigun-city-discoveries';
const roamKey = 'adigun-city-roam';
const runKey = 'adigun-city-active-run';
const parkingKey = 'adigun-city-parked-shuttle';
const drivingTrialKey = 'adigun-city-active-driving-trial';
const workshopPowerKey = 'adigun-city-workshop-restored';
const workshopStateKey = 'adigun-city-workshop-service';
let legacyWorkshopPower = false;
let savedWorkshop;
try {
  legacyWorkshopPower = (globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(workshopPowerKey) === 'yes';
  savedWorkshop = JSON.parse((globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(workshopStateKey));
} catch {}
const freeWorkshopPanel = restoreWorkshopPanel(savedWorkshop?.panel);
let panel = freeWorkshopPanel;
let workshopViewDirty = false;
let resultViewDirty = false;
let resultActionPending = false;
let workshopPowered = legacyWorkshopPower || savedWorkshop?.powered === true || freeWorkshopPanel.step === 2;

function saveWorkshop() {
  try { persistCityRecovery((globalThis.GamesBankPrivateStore||globalThis.localStorage), workshopStateKey, cityWorkshopCheckpoint(workshopPowered, freeWorkshopPanel)); } catch {}
  if (panel !== freeWorkshopPanel) saveProgress();
}
function syncWorkshopCircuits() {
  const contractService = run.mission !== 'roam' && run.route.workshopService;
  scene?.setWorkshopCircuits(contractService ? (run.servicePanel?.mask ?? 0) : freeWorkshopPanel.mask);
}
const graphicsKey = 'adigun-city-graphics';
const walkingCameraKey = 'adigun-city-walking-camera';
const audioKey = 'adigun-city-delivery-audio';
const routeSelect = byId('contract-select');
const headings = ['south', 'southeast', 'east', 'northeast', 'north', 'northwest', 'west', 'southwest'];
const waypointSelect = byId('waypoint-select');
waypointSelect.append(...LANDMARKS.map(({ name }, index) => new Option(name, index)));
const parkedWaypointName = 'Parked shuttle';
const parkedWaypointOption = new Option(parkedWaypointName, 'parked-shuttle');
waypointSelect.append(parkedWaypointOption);
const serviceBayOption = new Option(WORKSHOP_SERVICE_POINT.name, 'service-bay');
waypointSelect.append(serviceBayOption);
let contract = 0;
let storedTimes;
try {
  const stored = Number((globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(contractKey));
  if (Number.isInteger(stored) && stored >= 0 && stored < CONTRACTS.length) contract = stored;
  storedTimes = JSON.parse((globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(bestTimesKey) ?? 'null');
} catch {}
const bestTimes = CONTRACTS.map(({ time, recordVersion }, index) => {
  const record = Array.isArray(storedTimes) ? storedTimes[index] : null;
  const value = recordVersion ? (record?.version === recordVersion ? record.seconds : null) : record;
  return Number.isFinite(value) && value > 0 && value <= time ? value : null;
});
const discoveries = new Set();
try {
  const stored = JSON.parse((globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(discoveriesKey) ?? 'null');
  if (Array.isArray(stored)) {
    for (const { name } of LANDMARKS) if (stored.includes(name)) discoveries.add(name);
  }
} catch {}
let unlocked = contract;
let run = createDistrictRun(contract);
let parkedShuttle = { x: SOUTH_PLAZA.x + 3, z: 56.5, yaw: Math.PI / 2 };
try {
  const saved = JSON.parse((globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(parkingKey));
  if (validParkedShuttle(saved)) parkedShuttle = saved;
} catch {}
let yaw = run.route.startYaw ?? 0;
let pitch = 0, dragging = null, dragX = 0, dragY = 0, sprint = false, previousTime;
let lastTrafficDraw = 0;
let frameRequest;
let scene;
let navigation;
let ride;
let rideDestination;
let arrivalPause = 0;
let boardingView;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let savedRoam;
let nextSave = 0;
function restoreView(checkpoint) {
  yaw = checkpoint.yaw % (Math.PI * 2);
  pitch = Number.isFinite(checkpoint.pitch) ? clampPitch(checkpoint.pitch) : 0;
}

try {
  savedRoam = (globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(roamKey);
  const checkpoint = JSON.parse(savedRoam);
  if (restoreDistrictRoam(run, checkpoint)) {
    restoreView(checkpoint);
    if (checkpoint.waypoint === parkedWaypointName) run.waypoint = { ...parkedShuttle, name: parkedWaypointName };
    if (checkpoint.waypoint === WORKSHOP_SERVICE_POINT.name) run.waypoint = WORKSHOP_SERVICE_POINT;
    restoreAutomaticRide(checkpoint);
  }
} catch {}
if (run.mission === 'roam') run.parkedShuttle = parkedShuttle;
if (run.mission !== 'roam') {
  try {
    const checkpoint = JSON.parse((globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(runKey));
    if (Number.isInteger(checkpoint?.contract) && checkpoint.contract >= 0 && checkpoint.contract <= unlocked) {
      const candidate = createDistrictRun(checkpoint.contract);
      if (restoreDistrictContract(candidate, checkpoint)) {
        run = candidate;
        contract = checkpoint.contract;
        restoreView(checkpoint);
        restoreAutomaticRide(checkpoint);
      }
    }
  } catch {}
}
try { run.thirdPerson = (globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(walkingCameraKey) === 'third-person'; } catch {}
const modalOpen = () => graphicsRecovery.open || help.open || result.open || map.open || offer.open || driveResult.open || workshopPanel.open || ridePause.open;

function saveProgress() {
  if (run.mission === 'roam') {
    saveRoam();
    return;
  }
  try {
    if (run.mission === 'collect' || run.mission === 'deliver') {
      const view = { x: run.x, z: run.z, yaw, pitch };
      persistCityRecovery((globalThis.GamesBankPrivateStore||globalThis.localStorage), runKey, cityContractCheckpoint({run,contract,yaw,pitch,boardingView,transit:automaticRideCheckpoint(view)}));
    } else (globalThis.GamesBankPrivateStore||globalThis.localStorage).removeItem(runKey);
  } catch {}
}

function recordLandmark() {
  const landmark = districtLandmarkAt(run);
  if (!landmark || discoveries.has(landmark.name)) return;
  discoveries.add(landmark.name);
  try { (globalThis.GamesBankPrivateStore||globalThis.localStorage).setItem(discoveriesKey, JSON.stringify([...discoveries])); } catch {}
}

function saveRoam() {
  if (run.mission !== 'roam') return;
  if (run.driving) {
    const trial = run.drivingTrial;
    try {
      if (!trial || trial.result) (globalThis.GamesBankPrivateStore||globalThis.localStorage).removeItem(drivingTrialKey);
      else persistCityRecovery((globalThis.GamesBankPrivateStore||globalThis.localStorage), drivingTrialKey, cityTrialCheckpoint({run,yaw}));
    } catch {}
    return;
  }
  if (run.riding && !ride) return;
  const view = { x: run.x, z: run.z, yaw: yaw % (Math.PI * 2), pitch };
  const data = cityRoamCheckpoint({run,yaw,pitch,boardingView,transit:automaticRideCheckpoint(view)});
  if (data === savedRoam) return;
  try {
    if (persistCityRecovery((globalThis.GamesBankPrivateStore||globalThis.localStorage), roamKey, data)) savedRoam = data;
  } catch {}
}

function distanceBetween(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

function walkingLength(route) {
  return route.slice(1).reduce((total, point, index) => total + distanceBetween(point, route[index]), 0);
}

function distanceFromSegment(point, from, to) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const lengthSquared = dx * dx + dz * dz;
  if (!lengthSquared) return distanceBetween(point, from);
  const fraction = Math.max(0, Math.min(1, ((point.x - from.x) * dx + (point.z - from.z) * dz) / lengthSquared));
  return Math.hypot(point.x - from.x - fraction * dx, point.z - from.z - fraction * dz);
}

function streetCue(target) {
  if (navigation?.run !== run || navigation.target !== target ||
      distanceFromSegment(run, navigation.from, navigation.to) > 1.25) {
    const origin = { x: run.x, z: run.z };
    const path = districtWalkingRoute(origin, target);
    const points = path.slice(1).filter((point, index) => {
      const previous = path[index], next = path[index + 2];
      return !next || distanceFromSegment(point, previous, next) > .0001;
    });
    const remaining = walkingLength(points);
    navigation = { run, target, from: origin, to: points.shift() ?? target, points, remaining };
  }
  while (navigation.points.length) {
    const { from, to } = navigation;
    if (!canAdvanceDistrictWalkingCue(run, from, to, navigation.points[0])) break;
    navigation.from = navigation.to;
    navigation.to = navigation.points.shift();
    navigation.remaining = Math.max(0, navigation.remaining - distanceBetween(navigation.from, navigation.to));
  }
  return navigation;
}

function packingWarning() {
  return run.mission === 'deliver' && run.cargoStress >= run.route.cargoSprintLimit * .75;
}

function renderHud() {
  const walkView = byId('walk-view');
  setHudHidden(walkView, !scene || Boolean(run.riding));
  setHudAttribute(walkView, 'aria-pressed', String(Boolean(run.thirdPerson)));
  const delivering = run.mission === 'deliver';
  const delivery = districtTarget(run);
  const target = delivery ?? run.waypoint;
  const bearingNode = byId('bearing');
  const distance = byId('distance');
  if (!run.inspection && distance.hasAttribute('role')) {
    distance.removeAttribute('role');
    distance.removeAttribute('aria-label');
    distance.style.removeProperty('--inspection-progress');
  }
  setHudHidden(byId('clock'), !delivering);
  const packingLow = packingWarning();
  const stamina = byId('stamina');
  stamina.classList.toggle('packing-low', packingLow);
  setHudHidden(stamina, !delivering || !(run.route.endurance || run.route.cargoSprintLimit));
  if (delivering && run.route.endurance) {
    const percent = Math.round(run.stamina / SPRINT_RESERVE * 100);
    showText('stamina', `⚡ ${percent}%`);
    setHudAttribute(stamina, 'aria-label', `Stamina ${percent}%`);
  } else if (delivering && run.route.cargoSprintLimit) {
    const percent = Math.ceil(100 * (1 - run.cargoStress / run.route.cargoSprintLimit));
    showText('stamina', `${packingLow ? '⚠' : '◈'} ${percent}%`);
    setHudAttribute(stamina, 'aria-label', `Packing integrity ${percent}%`);
  }
  const walkingOnly = !districtCanSprint(run);
  if (sprintButton.disabled !== walkingOnly) {
    sprintButton.disabled = walkingOnly;
    sprintButton.setAttribute('aria-label', walkingOnly ? 'Sprint unavailable while carrying fragile cargo' : 'Sprint');
    sprintButton.setAttribute('aria-pressed', String(sprint && !walkingOnly));
  }
  const localOffer = nearbyContracts(run, unlocked).length > 0;
  const localRide = districtShuttleRoutes(run).length > 0;
  const canDrive = nearParkedShuttle();
  const canService = inWorkshopBay(run);
  const deliveryAction = districtDeliveryAction(run);
  const arrived = Boolean(deliveryAction || run.inspection);
  const hideBearing = !target || arrived;
  const hideDistance = !target || (arrived && !run.inspection);
  setHudHidden(bearingNode, hideBearing);
  setHudHidden(distance, hideDistance);
  const deliveryLabel = deliveryAction === 'Deliver' && run.route.inspections[run.stop]
    ? 'Inspect & deliver' : deliveryAction;
  setHudHidden(byId('interact'), !deliveryAction && !localOffer && !localRide && !canDrive && !canService);
  showText('interact', localRide ? 'Shuttle' : localOffer ? 'Contract' : canDrive ? 'Drive' : canService ? 'Service panel' : deliveryLabel || 'Interact');
  if (!target) {
    navigation = undefined;
    scene?.setWalkingCue(undefined);
    showText('objective', 'Free roam');
    return;
  }
  if (arrived) navigation = undefined;
  const { to: cue, remaining } = arrived ? { to: target, remaining: 0 } : streetCue(target);
  scene?.setWalkingCue(!run.riding && cue !== target ? cue : undefined);
  const bearing = yaw - Math.atan2(cue.x - run.x, cue.z - run.z);
  if (!hideBearing) bearingNode.style.transform = `rotate(${bearing}rad)`;
  showText('objective', target.name);
  if (run.inspection) {
    const seconds = (Math.ceil(run.inspection * 10) / 10).toFixed(1);
    const progress = Math.round(100 * (1 - run.inspection / run.route.inspections[run.stop]));
    distance.style.setProperty('--inspection-progress', `${progress}%`);
    showText('distance', `◈ ${seconds} s`);
    if (distance.getAttribute('role') !== 'timer') {
      distance.setAttribute('role', 'timer');
      distance.setAttribute('aria-label', 'Inspection remaining');
    }
  } else if (!arrived) {
    showText('distance', `${Math.ceil(distanceBetween(run, cue) + remaining)} m`);
  }
  showClock(run.route.time - run.seconds);
}

function setHudAttribute(element, attribute, value) {
  if (element.getAttribute(attribute) !== value) element.setAttribute(attribute, value);
}

function setHudHidden(element, hidden) {
  if (element.hidden !== hidden) element.hidden = hidden;
}

function resetSprint() {
  sprint = false;
  setHudAttribute(sprintButton, 'aria-pressed', 'false');
}

function showClock(remaining) {
  const seconds = Math.max(0, Math.ceil(remaining));
  byId('clock').classList.toggle('clock-low', seconds <= 10);
  showText('clock', `${seconds} s`);
}

function showText(id, value) {
  const node = byId(id);
  if (node.textContent !== value) node.textContent = value;
}

let deliveryAudio;
let shuttleAudio;
let shuttleRoadBuffer;
let fountainAudio, fountainBuffer;
const trafficAudio = new Map();
let roadNoiseBuffer;
let nextStreetAudio = 0;
let streetListener;
let footstepBuffer;
let strideTravel = 0;

function enableStreetAudio() {
  if (!deliverySound || !globalThis.AudioContext) return;
  try {
    deliveryAudio ??= new AudioContext();
    if (deliveryAudio.state !== 'running') deliveryAudio.resume().catch(() => {});
  } catch {}
}

function updateFootsteps(travel, seconds) {
  if (!deliverySound || deliveryAudio?.state !== 'running') {
    strideTravel = 0;
    return;
  }
  const stride = travel > Math.min(seconds, .25) * 4.5 ? 1.55 : 1.25;
  strideTravel += travel;
  if (!travel || strideTravel < stride) return;
  strideTravel %= stride;
  playFootstep(run.x, run.z);
}

function playFootstep(x, z, volume = 1, pan = 0) {
  const context = deliveryAudio;
  if (!footstepBuffer) {
    footstepBuffer = context.createBuffer(1, Math.round(context.sampleRate * .13), context.sampleRate);
    const samples = footstepBuffer.getChannelData(0);
    let noise = 0, seed = 3197;
    for (let index = 0; index < samples.length; index++) {
      const t = index / context.sampleRate;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      noise += ((seed / 2147483648 - 1) - noise) * .24;
      samples[index] = (noise * .65 + Math.sin(t * 2 * Math.PI * 88) * Math.exp(-t * 34) * .35)
        * Math.min(1, t * 220) * Math.exp(-t * 25);
    }
  }
  const surface = districtSurface(x, z);
  const footstep = context.createBufferSource();
  footstep.buffer = footstepBuffer;
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = { grass: 620, street: 1450, paving: 1850 }[surface];
  const gain = context.createGain();
  gain.gain.value = volume * (surface === 'grass' ? .085 : .12);
  const panner = context.createStereoPanner();
  panner.pan.value = pan;
  footstep.connect(filter).connect(gain).connect(panner).connect(context.destination);
  footstep.onended = () => { footstep.disconnect(); filter.disconnect(); gain.disconnect(); panner.disconnect(); };
  footstep.start();
}

function syncShuttleSound() {
  if (!run.riding || !deliverySound || document.hidden || modalOpen() || !scene || reducedMotion.matches) {
    if (shuttleAudio) {
      shuttleAudio.motor.stop();
      shuttleAudio.road.stop();
      shuttleAudio = undefined;
    }
    return;
  }
  if (!globalThis.AudioContext) return;
  try {
    deliveryAudio ??= new AudioContext();
    const context = deliveryAudio;
    if (!shuttleAudio) {
      const motor = context.createOscillator();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      motor.type = 'triangle';
      filter.type = 'lowpass';
      filter.frequency.value = 190;
      gain.gain.value = .001;
      motor.connect(filter).connect(gain).connect(context.destination);
      motor.onended = () => { motor.disconnect(); filter.disconnect(); gain.disconnect(); };
      motor.start();
      if (!shuttleRoadBuffer) {
        shuttleRoadBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
        const samples = shuttleRoadBuffer.getChannelData(0);
        let seed = 7213;
        for (let index = 0; index < samples.length; index++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          samples[index] = seed / 2147483648 - 1;
        }
      }
      const road = context.createBufferSource();
      const roadFilter = context.createBiquadFilter();
      const roadGain = context.createGain();
      road.buffer = shuttleRoadBuffer;
      road.loop = true;
      roadFilter.type = 'lowpass';
      roadGain.gain.value = 0;
      road.connect(roadFilter).connect(roadGain).connect(context.destination);
      road.onended = () => { road.disconnect(); roadFilter.disconnect(); roadGain.disconnect(); };
      road.start();
      shuttleAudio = { motor, gain, road, roadFilter, roadGain };
      if (context.state !== 'running') context.resume().catch(() => {});
    }
    const speed = Math.abs(run.shuttleSpeed);
    shuttleAudio.motor.frequency.setTargetAtTime(34 + speed * 4.6, context.currentTime, .12);
    shuttleAudio.gain.gain.setTargetAtTime(.014 + speed * .002, context.currentTime, .12);
    const surface = districtSurface(run.x, run.z);
    const roughGround = surface === 'grass';
    shuttleAudio.roadFilter.frequency.setTargetAtTime(roughGround ? 420 : surface === 'paving' ? 1050 : 780,
      context.currentTime, .12);
    shuttleAudio.roadGain.gain.setTargetAtTime(Math.min(1, speed / 10) * (roughGround ? .085 : .043),
      context.currentTime, .12);
  } catch {}
}

function syncFountainSound(context, audible) {
  const dx = PLAZA_FOUNTAIN.x - run.x, dz = PLAZA_FOUNTAIN.z - run.z;
  const distance = Math.hypot(dx, dz);
  if (!audible || distance >= 19) {
    if (fountainAudio) {
      fountainAudio.gain.gain.setTargetAtTime(0, context.currentTime, .04);
      fountainAudio.source.stop(context.currentTime + .2);
      fountainAudio = undefined;
    }
    return;
  }
  if (!fountainAudio) {
    if (!fountainBuffer) {
      fountainBuffer = context.createBuffer(1, context.sampleRate * 3, context.sampleRate);
      const samples = fountainBuffer.getChannelData(0);
      let seed = 83791;
      for (let index = 0; index < samples.length; index++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const modulation = .72 + .16 * Math.sin(2 * Math.PI * 7 * index / samples.length);
        samples[index] = (seed / 2147483648 - 1) * modulation;
      }
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const pan = context.createStereoPanner();
    source.buffer = fountainBuffer;
    source.loop = true;
    filter.type = 'bandpass';
    filter.frequency.value = 1120;
    filter.Q.value = .48;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(pan).connect(context.destination);
    source.onended = () => { source.disconnect(); filter.disconnect(); gain.disconnect(); pan.disconnect(); };
    source.start();
    fountainAudio = { source, gain, pan };
  }
  const side = (-dx * Math.cos(yaw) + dz * Math.sin(yaw)) / Math.max(3, distance);
  fountainAudio.pan.pan.setTargetAtTime(side * .75, context.currentTime, .1);
  fountainAudio.gain.gain.setTargetAtTime(.17 * (1 - distance / 19) ** 2, context.currentTime, .1);
}

let pedestrianSteps;
function syncStreetSound(time = performance.now()) {
  const context = deliveryAudio;
  const audible = deliverySound && context?.state === 'running' && scene && !document.hidden && !modalOpen();
  if (!audible) {
    streetListener = undefined;
    pedestrianSteps = undefined;
  }
  if (!audible && !trafficAudio.size && !fountainAudio) return;
  if (audible && time < nextStreetAudio) return;
  nextStreetAudio = time + 65;
  let velocityX = 0, velocityZ = 0;
  if (audible) {
    pedestrianSteps ??= new WeakMap();
    for (const person of run.pedestrians) {
      // Two steps per visual walk cycle.
      const step = Math.floor(person.distance * 5.4 / Math.PI);
      const previous = pedestrianSteps.get(person);
      pedestrianSteps.set(person, step);
      if (run.riding || !person.walking || previous === undefined || step === previous) continue;
      const dx = person.x - run.x, dz = person.z - run.z;
      const distance = Math.hypot(dx, dz);
      if (distance >= 6) continue;
      const pan = (-dx * Math.cos(yaw) + dz * Math.sin(yaw)) / Math.max(1, distance);
      playFootstep(person.x, person.z, .55 * (1 - distance / 6), pan * .8);
    }
    const elapsed = (time - streetListener?.time) / 1000;
    if (streetListener?.run === run && elapsed > 0 && elapsed <= .25) {
      const dx = run.x - streetListener.x, dz = run.z - streetListener.z;
      // Ignore respawns and other discontinuities when estimating speed.
      if (dx * dx + dz * dz <= (25 * elapsed) ** 2) {
        velocityX = dx / elapsed;
        velocityZ = dz / elapsed;
      }
    }
    streetListener = { run, x: run.x, z: run.z, time };
  }
  syncFountainSound(context, audible);
  for (const [index, car] of run.traffic.entries()) {
    const dx = car.x - run.x, dz = car.z - run.z;
    const distance = Math.hypot(dx, dz);
    let voice = trafficAudio.get(index);
    if (!audible || distance >= 27) {
      if (voice) {
        voice.gain.gain.setTargetAtTime(0, context.currentTime, .04);
        voice.motor.stop(context.currentTime + .2);
        voice.road.stop(context.currentTime + .2);
        trafficAudio.delete(index);
      }
      continue;
    }
    if (!voice) {
      if (!roadNoiseBuffer) {
        roadNoiseBuffer = context.createBuffer(1, Math.round(context.sampleRate * .8), context.sampleRate);
        const samples = roadNoiseBuffer.getChannelData(0);
        let seed = 28411;
        for (let sample = 0; sample < samples.length; sample++) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          samples[sample] = seed / 2147483648 - 1;
        }
      }
      const motor = context.createOscillator();
      const filter = context.createBiquadFilter();
      const gain = context.createGain();
      const pan = context.createStereoPanner();
      const road = context.createBufferSource();
      const roadFilter = context.createBiquadFilter();
      const roadGain = context.createGain();
      motor.type = 'sawtooth';
      filter.type = 'lowpass';
      gain.gain.value = 0;
      road.buffer = roadNoiseBuffer;
      road.loop = true;
      roadFilter.type = 'bandpass';
      roadFilter.Q.value = .6;
      roadGain.gain.value = 0;
      road.connect(roadFilter).connect(roadGain).connect(gain);
      motor.connect(filter).connect(gain).connect(pan).connect(context.destination);
      motor.onended = () => {
        motor.disconnect(); filter.disconnect(); gain.disconnect(); pan.disconnect();
        road.disconnect(); roadFilter.disconnect(); roadGain.disconnect();
      };
      motor.start();
      road.start(0, index * .13);
      voice = { motor, filter, gain, pan, road, roadFilter, roadGain };
      trafficAudio.set(index, voice);
    }
    const radialDistance = Math.max(1, distance);
    const sourceSpeed = dx * car.direction * car.speed / radialDistance;
    const listenerSpeed = (dx * velocityX + dz * velocityZ) / radialDistance;
    const pitchShift = (343 + listenerSpeed) / (343 + sourceSpeed);
    const falloff = (1 - distance / 27) ** 2;
    const side = (-dx * Math.cos(yaw) + dz * Math.sin(yaw)) / Math.max(3, distance);
    const now = context.currentTime;
    voice.motor.frequency.setTargetAtTime((38 + car.speed * 4 + index * 2) * pitchShift, now, .08);
    voice.filter.frequency.setTargetAtTime(115 + car.speed * 17, now, .08);
    voice.roadFilter.frequency.setTargetAtTime(430 + car.speed * 38, now, .12);
    voice.roadGain.gain.setTargetAtTime(.38 * Math.min(1, car.speed / 8) ** 2, now, .12);
    voice.pan.pan.setTargetAtTime(side * .78, now, .08);
    voice.gain.gain.setTargetAtTime(.043 * falloff * (ride ? .45 : 1), now, .08);
  }
}

function playDeliveryCue(action) {
  if (!deliverySound || !globalThis.AudioContext) return;
  try {
    deliveryAudio ??= new AudioContext();
    const context = deliveryAudio;
    const cues = {
      'Pick up': [330], 'Check in': [330, 440], Deliver: [440, 554, 659],
      'Packing low': [311, 208], Arrival: [523, 392]
    };
    const play = () => {
      if (!deliverySound) return;
      for (const [index, frequency] of cues[action].entries()) {
        const start = context.currentTime + index * .07;
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(.001, start);
        gain.gain.exponentialRampToValueAtTime(.065, start + .012);
        gain.gain.exponentialRampToValueAtTime(.001, start + .12);
        oscillator.connect(gain).connect(context.destination);
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
        oscillator.start(start);
        oscillator.stop(start + .13);
      }
    };
    if (context.state === 'running') play();
    else context.resume().then(play).catch(() => {});
  } catch {}
}

function nearParkedShuttle() {
  return run.mission === 'roam' && !run.riding && distanceBetween(run, parkedShuttle) <= 3.5;
}

function startManualShuttle(trialRoute) {
  releaseMouse();
  saveRoam();
  Object.assign(run, { x: parkedShuttle.x, z: parkedShuttle.z, parkedShuttle: undefined, riding: true, driving: true, shuttleSpeed: 0, shuttleSteering: 0 });
  run.drivingTrial = trialRoute ? { route: trialRoute, seconds: 0, stop: 0, start: parkedShuttle } : undefined;
  if (run.waypoint?.name === parkedWaypointName) run.waypoint = undefined;
  yaw = parkedShuttle.yaw;
  pitch = 0;
  pressed.clear();
  sprint = false;
  sprintButton.setAttribute('aria-pressed', 'false');
  renderManualShuttle();
  saveRoam();
  if (trialRoute) showText('delivery-announcement', `${trialRoute.title} started. Next checkpoint: ${districtDrivingTarget(run).name}.`);
  syncShuttleSound();
  canvas.focus();
}

function renderManualShuttle() {
  const trial = run.drivingTrial;
  byId('clock').hidden = !trial;
  if (trial) showClock(trial.route.time - trial.seconds);
  labelDrivingControls(true);
  byId('help-open').disabled = true;
  byId('shuttle-view').hidden = false;
  updateShuttleCameraButton();
  byId('walk-view').hidden = true;
  byId('interact').hidden = byId('interact').disabled = false;
  showText('interact', 'Exit');
  showVehicleSpeed();
  showDrivingWaypoint();
}

function restoreDrivingTrial() {
  if (run.mission !== 'roam' || run.riding) return;
  try {
    const saved = JSON.parse((globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(drivingTrialKey));
    if (!saved) return;
    const route = [CLINIC_DRIVE, DEPOT_DRIVE].find(candidate => candidate.key === saved.route);
    if (!route || !validDrivingPose(saved) || !validDrivingPose(saved.start) ||
        !Number.isInteger(saved.stop) || saved.stop < 0 || saved.stop >= route.stops.length ||
        !Number.isFinite(saved.seconds) || saved.seconds < 0 || saved.seconds >= route.time) return;
    Object.assign(run, { x: saved.x, z: saved.z, parkedShuttle: undefined, riding: true, driving: true,
      overhead: saved.overhead === true, chase: saved.overhead !== true && saved.chase === true,
      shuttleSpeed: 0, shuttleSteering: 0,
      drivingTrial: { route, start: saved.start, stop: saved.stop, seconds: saved.seconds } });
    yaw = saved.yaw;
    pitch = 0;
    padNeedsNeutral = true;
  } catch {}
}

function interact() {
  if (!scene || modalOpen() || ride) return;
  if (run.driving) {
    const exit = Math.abs(run.shuttleSpeed) < .3 && districtShuttleExit(run, yaw);
    if (exit) {
      parkedShuttle = { x: run.x, z: run.z, yaw };
      try { (globalThis.GamesBankPrivateStore||globalThis.localStorage).setItem(parkingKey, JSON.stringify(parkedShuttle)); } catch {}
      Object.assign(run, exit, { parkedShuttle });
      finishShuttle();
    }
    return;
  }
  const local = nearbyContracts(run, unlocked);
  const routes = districtShuttleRoutes(run);
  if (local.length || routes.length) {
    pressed.clear();
    releaseMouse();
    const localContract = CONTRACTS[local.at(-1)];
    const boardingStop = nearbyLandmark(run) ?? run.route.stops[run.stop - 1] ??
      (routes[0]?.[0] === DEPOT ? DEPOT : undefined);
    showText('offer-title', routes.length ? boardingStop?.name ?? 'Shuttle stop' : localContract.title);
    showText('offer-brief', localContract ? contractBrief(localContract) : 'Choose a shuttle destination.');
    offerContract.replaceChildren(...local.map(index => new Option(CONTRACTS[index].title, index)));
    offerContract.value = String(local.at(-1) ?? '');
    byId('offer-contract-choice').hidden = local.length < 2;
    byId('offer-accept').hidden = !local.length;
    byId('offer-drive').hidden = !nearParkedShuttle();
    const trialsAvailable = nearParkedShuttle() && nearbyLandmark(run) === SOUTH_PLAZA;
    byId('offer-drive-trial').hidden = byId('offer-depot-trial').hidden = !trialsAvailable;
    byId('offer-workshop').hidden = nearbyLandmark(run) !== WORKSHOP;
    byId('offer-rides').replaceChildren(...routes.map(route => {
      const button = document.createElement('button');
      const destination = route.at(-1).name;
      button.value = `ride:${destination}`;
      button.textContent = `Ride to ${destination}`;
      return button;
    }));
    offer.returnValue = '';
    offer.showModal();
    byId('offer-title').focus();
    return;
  }
  if (nearParkedShuttle()) {
    startManualShuttle();
    return;
  }
  if (inWorkshopBay(run)) {
    openFreeWorkshopPanel();
    return;
  }
  const action = districtDeliveryAction(run);
  if (action === 'Service panel') {
    run.servicePanel ??= restoreWorkshopPanel();
    openWorkshopPanel(run.servicePanel);
    return;
  }
  if (!action || !interactInDistrict(run)) return;
  if (!run.inspection) playDeliveryCue(action);
  if (run.inspection) showText('delivery-announcement', `${districtTarget(run).name} inspection started. Stay near the checkpoint.`);
  else if (run.mission === 'deliver') {
    showText('delivery-announcement', `${action === 'Pick up' ? 'Cargo collected.' : 'Check-in complete.'} Next stop: ${districtTarget(run).name}.`);
  }
  renderHud();
  const rendered = scene.draw(run, yaw, pitch);
  if (run.mission === 'delivered') {
    resultViewDirty = !rendered;
    conclude('Delivery complete');
  } else saveProgress();
}

function remainingShuttleMetres() {
  return ride?.length ? Math.ceil(distanceBetween(run, ride[0]) + walkingLength(ride)) : 0;
}

function automaticRideCheckpoint(view) {
  if (!ride || !boardingView) return undefined;
  return {
    ...view, seconds: run.seconds, remaining: ride.length, speed: run.shuttleSpeed,
    arrivalPause, overhead: Boolean(run.overhead), destination: rideDestination.name
  };
}

function restoreAutomaticRide(checkpoint) {
  const state = checkpoint.transit;
  const timed = run.mission === 'deliver';
  if (!state || (!timed && run.mission !== 'roam') ||
      ![state.x, state.z, state.yaw, state.speed, state.arrivalPause].every(Number.isFinite) ||
      !Number.isInteger(state.remaining) || state.remaining < 0 ||
      (timed && (!Number.isFinite(state.seconds) || state.seconds < run.seconds || state.seconds >= run.route.time)) ||
      state.speed < 0 || state.speed > 10 || state.arrivalPause < 0 || state.arrivalPause > .35) return;
  const routes = districtShuttleRoutes(run);
  const route = timed && state.destination === undefined ? routes[0]
    : routes.find(path => path.at(-1).name === state.destination);
  if (!route || state.remaining > route.length) return;
  const index = route.length - state.remaining;
  const from = route[index - 1] ?? run;
  const to = route[index] ?? route.at(-1);
  if (distanceFromSegment(state, from, to) > .12) return;
  boardingView = { x: run.x, z: run.z, yaw, pitch, seconds: run.seconds };
  ride = route.slice(index);
  rideDestination = route.at(-1);
  arrivalPause = state.arrivalPause;
  Object.assign(run, { x: state.x, z: state.z, seconds: timed ? state.seconds : run.seconds, riding: true,
    shuttleSpeed: state.speed, shuttleSteering: 0, overhead: state.overhead === true });
  restoreView(state);
}

function renderAutomaticRide() {
  pauseRide.setAttribute('aria-label', 'Pause shuttle');
  byId('shuttle-view').hidden = false;
  updateShuttleCameraButton();
  byId('walk-view').hidden = true;
  byId('help-open').disabled = true;
  document.querySelector('.controls').hidden = true;
  byId('bearing').hidden = true;
  byId('distance').hidden = false;
  byId('clock').hidden = run.mission !== 'deliver';
  showClock(run.route.time - run.seconds);
  showText('distance', `↦ ${remainingShuttleMetres()} m`);
  showText('objective', `Shuttle to ${rideDestination.name}`);
}

function stepShuttle(seconds) {
  const instant = reducedMotion.matches;
  const elapsed = Math.min(seconds, .25);
  let distance = Infinity;
  const wasMoving = ride.length > 0;
  run.shuttleTurn = 0;
  run.shuttleBraking = false;
  if (!instant && wasMoving) {
    const next = ride[0];
    const following = ride[1];
    const segmentLength = distanceBetween(run, next);
    const straight = following && Math.abs((next.x - run.x) * (following.z - next.z)
      - (next.z - run.z) * (following.x - next.x)) < .01;
    if (following && !straight && segmentLength < 16) {
      const aheadX = next.x - run.x, aheadZ = next.z - run.z;
      run.shuttleTurn = Math.sign(aheadZ * (following.x - next.x) - aheadX * (following.z - next.z));
    }
    const exitSpeed = following ? (straight ? 10 : 4) : 0;
    const desiredSpeed = Math.min(10, Math.sqrt(exitSpeed ** 2 + 9 * segmentLength));
    const speed = run.shuttleSpeed;
    const newSpeed = Math.min(speed + 3.2 * elapsed, Math.max(speed - 4.5 * elapsed, desiredSpeed));
    run.shuttleBraking = newSpeed < speed - .01;
    distance = (speed + newSpeed) * .5 * elapsed;
    run.shuttleSpeed = newSpeed;
  }
  let heading = yaw;
  while (ride.length) {
    const next = ride[0], length = distanceBetween(run, next);
    if (length > 0) heading = Math.atan2(next.x - run.x, next.z - run.z);
    if (!instant) {
      const clear = districtShuttleClearance(run, next, distance);
      if (clear < distance) {
        distance = clear;
        run.shuttleSpeed = 0;
        run.shuttleBraking = true;
      }
    }
    if (length > distance) {
      run.x += (next.x - run.x) * distance / length;
      run.z += (next.z - run.z) * distance / length;
      const difference = heading - yaw;
      const turn = Math.atan2(Math.sin(difference), Math.cos(difference));
      if (!run.shuttleTurn && Math.abs(turn) > .27) run.shuttleTurn = Math.sign(turn);
      run.shuttleSteering = Math.max(-1, Math.min(1, turn * 1.2));
      yaw += turn * (1 - Math.exp(-8 * seconds));
      return;
    }
    distance -= length;
    run.x = next.x;
    run.z = next.z;
    ride.shift();
  }
  if (instant) yaw = heading;
  run.shuttleSpeed = 0;
  run.shuttleSteering = 0;
  run.shuttleBraking = !instant;
  if (!instant) {
    if (!wasMoving) arrivalPause -= elapsed;
    if (arrivalPause > 0) return;
  }
  finishShuttle(rideDestination);
}

function finishShuttle(arrival) {
  if (run.driving) {
    try { (globalThis.GamesBankPrivateStore||globalThis.localStorage).removeItem(drivingTrialKey); } catch {}
    pressed.clear();
    sprint = false;
    sprintButton.setAttribute('aria-pressed', 'false');
  }
  ride = undefined;
  rideDestination = undefined;
  run.riding = run.driving = false;
  run.drivingTrial = undefined;
  run.shuttleBraking = false;
  run.shuttleObstruction = undefined;
  run.shuttleTurn = 0;
  byId('vehicle-speed').hidden = true;
  syncShuttleSound();
  boardingView = undefined;
  run.overhead = false;
  run.chase = false;
  const shuttleView = byId('shuttle-view');
  if (document.activeElement === shuttleView) canvas.focus();
  shuttleView.hidden = true;
  pauseRide.setAttribute('aria-label', 'Pause district');
  updateShuttleCameraButton();
  byId('map-open').disabled = byId('help-open').disabled = false;
  document.querySelector('.controls').hidden = false;
  labelDrivingControls(false);
  navigation = undefined;
  if (run.mission !== 'expired') recordLandmark();
  saveProgress();
  renderHud();
  if (arrival) {
    showText('delivery-announcement', `Arrived at ${arrival.name}.`);
    playDeliveryCue('Arrival');
  }
}

function labelDrivingControls(driving) {
  sprintButton.setAttribute('aria-label', driving ? 'Brake' : 'Sprint');
  sprintButton.textContent = driving ? '■' : '⇧';
  for (const [key, drivingLabel, walkingLabel] of [
    ['w', 'Accelerate', 'Forward'], ['s', 'Reverse', 'Backward'],
    ['a', 'Steer left', 'Strafe left'], ['d', 'Steer right', 'Strafe right']
  ]) document.querySelector(`[data-move="${key}"]`).setAttribute('aria-label', driving ? drivingLabel : walkingLabel);
}

function updateShuttleCameraButton() {
  const button = byId('shuttle-view');
  button.setAttribute('aria-pressed', String(Boolean(run.overhead || run.chase)));
  button.setAttribute('aria-label', run.chase ? 'Chase shuttle view' : 'Overhead shuttle view');
  button.textContent = run.chase ? '◩' : '◫';
}

function toggleCameraView() {
  if (!scene || modalOpen()) return;
  if (run.riding) {
    const wasOverhead = run.overhead;
    run.overhead = !run.overhead && !run.chase;
    run.chase = Boolean(run.driving && wasOverhead);
    updateShuttleCameraButton();
  } else {
    run.thirdPerson = !run.thirdPerson;
    byId('walk-view').setAttribute('aria-pressed', String(run.thirdPerson));
    try { (globalThis.GamesBankPrivateStore||globalThis.localStorage).setItem(walkingCameraKey, run.thirdPerson ? 'third-person' : 'first-person'); } catch {}
  }
  scene.draw(run, yaw, pitch);
}
byId('shuttle-view').addEventListener('click', toggleCameraView);
byId('walk-view').addEventListener('click', toggleCameraView);

function showVehicleSpeed() {
  const speed = Math.round(Math.abs(run.shuttleSpeed) * 3.6);
  const reading = `${run.shuttleSpeed < -.3 ? 'R ' : ''}${speed} km/h`;
  const obstruction = run.shuttleObstruction;
  showText('vehicle-speed', obstruction ? `${reading} · ${obstruction}` : reading);
  const speedNode = byId('vehicle-speed');
  speedNode.classList.toggle('vehicle-blocked', Boolean(obstruction));
  if (speedNode.hidden === run.riding) speedNode.hidden = !run.riding;
}

function showDrivingWaypoint() {
  const target = districtDrivingTarget(run);
  const trial = run.drivingTrial;
  const distance = target ? distanceBetween(run, target) : Infinity;
  const brakingZone = Boolean(target && trial && !trial.result && trial.stop === trial.route.stops.length - 1 && distance <= target.radius);
  const bearingNode = byId('bearing');
  const distanceNode = byId('distance');
  const hideWaypoint = !target || brakingZone;
  if (bearingNode.hidden !== hideWaypoint) bearingNode.hidden = hideWaypoint;
  if (distanceNode.hidden !== hideWaypoint) distanceNode.hidden = hideWaypoint;
  const label = trial?.result === 'complete' ? 'Trial complete' : 'Driving shuttle';
  showText('objective', brakingZone ? 'Brake to stop' : target?.name ?? label);
  if (!target || brakingZone) return;
  const bearing = yaw - Math.atan2(target.x - run.x, target.z - run.z);
  bearingNode.style.transform = `rotate(${bearing}rad)`;
  showText('distance', `${Math.ceil(distance)} m`);
}

function updateDrivingTrial(elapsed) {
  const trial = run.drivingTrial;
  if (!trial || trial.result) return;
  const previousStop = trial.stop;
  advanceDistrictDrive(trial, run, elapsed);
  if (!trial.result) {
    if (trial.stop !== previousStop) {
      saveRoam();
      const next = districtDrivingTarget(run).name;
      const final = trial.stop === trial.route.stops.length - 1;
      showText('delivery-announcement', final
        ? `Final checkpoint: ${next}. Stop inside the ring.`
        : `Checkpoint cleared. Next checkpoint: ${next}.`);
    }
    showClock(trial.route.time - trial.seconds);
    return;
  }
  const complete = trial.result === 'complete';
  saveRoam();
  let best;
  try {
    const saved = Number((globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(trial.route.key));
    if (saved > 0 && Number.isFinite(saved)) best = saved;
    if (complete) {
      best = Math.min(best ?? Infinity, trial.seconds);
      (globalThis.GamesBankPrivateStore||globalThis.localStorage).setItem(trial.route.key, String(best));
    }
  } catch {}
  const title = `${trial.route.title} ${complete ? 'complete' : 'expired'}`;
  const time = complete ? `${trial.seconds.toFixed(1)} s` : '';
  byId('clock').classList.remove('clock-low');
  showText('clock', time || 'Expired');
  showText('delivery-announcement', `${title}.`);
  showText('drive-result-title', title);
  showText('drive-result-time', [time, best ? `Best ${best.toFixed(1)} s` : ''].filter(Boolean).join(' · '));
  byId('drive-result-time').hidden = !time && !best;
  pressed.clear();
  sprint = false;
  sprintButton.setAttribute('aria-pressed', 'false');
  driveResult.returnValue = '';
  driveResult.showModal();
  byId('drive-result-title').focus();
  syncShuttleSound();
}

function restartDrivingTrial() {
  const trial = run.drivingTrial;
  if (!trial || !run.driving) return;
  Object.assign(run, { x: trial.start.x, z: trial.start.z, shuttleSpeed: 0, shuttleSteering: 0, shuttleBraking: false });
  yaw = trial.start.yaw;
  run.drivingTrial = { route: trial.route, start: trial.start, seconds: 0, stop: 0 };
  run.shuttleObstruction = undefined;
  previousTime = undefined;
  padNeedsNeutral = true;
  pressed.clear();
  sprint = false;
  sprintButton.setAttribute('aria-pressed', 'false');
  showClock(trial.route.time);
  showVehicleSpeed();
  showDrivingWaypoint();
  showText('delivery-announcement', `${trial.route.title} restarted. Next checkpoint: ${districtDrivingTarget(run).name}.`);
  saveRoam();
  scene?.draw(run, yaw, pitch);
}

driveResult.addEventListener('close', () => {
  resultViewDirty = false;
  if (driveResult.returnValue === 'retry') restartDrivingTrial();
  canvas.focus();
});

function openMap() {
  if (!scene || modalOpen()) return;
  pressed.clear();
  releaseMouse();
  const view = byId('map-canvas');
  const ctx = view.getContext('2d');
  const margin = 14;
  const scale = Math.min((view.width - 2 * margin) / (2 * DISTRICT.halfWidth),
    (view.height - 2 * margin) / (2 * DISTRICT.halfLength));
  const x = value => view.width / 2 + value * scale;
  const y = value => view.height / 2 + value * scale;
  const waypoint = run.waypoint;
  const trial = run.drivingTrial;
  const trialStops = trial && !trial.result ? trial.route.stops.slice(trial.stop) : [];
  const destination = ride ? ride.at(-1) : districtTarget(run) ?? (run.driving ? districtDrivingTarget(run) : waypoint);
  const route = destination && !run.riding ? districtWalkingRoute(run, destination) : [];
  const shuttleLeg = ride ?? (run.mission === 'deliver' ? districtShuttleRoutes(run)[0] : undefined);
  const heading = headings[((Math.round(yaw / (Math.PI / 4)) % headings.length) + headings.length) % headings.length];
  const positionSummary = `The cyan arrow marks your position and faces ${heading}.`;
  byId('waypoint-controls').hidden = Boolean(ride) || run.mission !== 'roam' || Boolean(run.drivingTrial && !run.drivingTrial.result);
  parkedWaypointOption.hidden = !run.parkedShuttle;
  waypointSelect.value = waypoint?.name === parkedWaypointName ? parkedWaypointOption.value
    : waypoint === WORKSHOP_SERVICE_POINT ? serviceBayOption.value
    : waypoint ? String(LANDMARKS.indexOf(waypoint)) : '';
  const routeLength = walkingLength(route);
  const directDistance = destination ? distanceBetween(run, destination) : 0;
  const mapSummary = ride
    ? destination
      ? `Shuttle to ${destination.name} · ${remainingShuttleMetres()} m remaining. ${positionSummary}`
      : `Shuttle is arriving. ${positionSummary}`
    : trialStops.length
    ? `Next checkpoint: ${trialStops[0].name}. ${positionSummary} Remaining: ${trialStops.map(stop => stop.name).join(' → ')}. Stop inside the final ring.`
    : destination
    ? `${destination.name} is ${Math.ceil(route.length ? routeLength : directDistance)} m ${route.length ? 'on foot' : 'away'}. ${positionSummary}${route.length ? ' Follow the dashed route to the gold ring.' : ''}`
    : `${positionSummary} There is no active delivery.`;
  const visited = LANDMARKS.filter(({ name }) => discoveries.has(name)).map(({ name }) => name);
  const exploration = run.mission === 'roam'
    ? ` Shuttle stops: ${SHUTTLE_STOPS.map(stop => stop.name).join(', ')}. Discovered ${visited.length}/${LANDMARKS.length}${visited.length ? ` (${visited.join(', ')})` : ''}.`
    : '';
  const itinerary = districtTarget(run) && ['collect', 'deliver'].includes(run.mission)
    ? run.route.stops
    : [];
  const schedule = itinerary.map(({ name }, index) => {
    const state = index < run.stop ? 'done' : index === run.stop ? 'current' : 'upcoming';
    return `${name} (${state})`;
  }).join(' → ');
  const transitSummary = ride ? ' Purple marks the remaining shuttle route. The ride pauses while the map is open.'
    : shuttleLeg ? ' Purple marks the shuttle option. The delivery timer continues during the ride.' : '';
  const vehicleSummary = run.parkedShuttle ? ' The purple vehicle marker shows your parked shuttle.' : '';
  const serviceSummary = run.mission === 'roam' ? ` Workshop service bay ${workshopPowered ? 'powered' : 'awaits repair'}.` : '';
  showText('map-summary', mapSummary + exploration + transitSummary + vehicleSummary + serviceSummary + (schedule ? ` Stops: ${schedule}.` : ''));
  if (ctx) {
    ctx.fillStyle = '#17242e';
    ctx.fillRect(0, 0, view.width, view.height);
    for (const block of DISTRICT.blocks) {
      ctx.fillStyle = block.park ? '#45664c' : '#829597';
      ctx.fillRect(x(block.x0), y(block.z0), (block.x1 - block.x0) * scale, (block.z1 - block.z0) * scale);
    }
    ctx.fillStyle = '#696355';
    for (const area of [PLAZA_PAVING, PLAZA_PASSAGE, OVERLOOK_PAVING, WEST_CORRIDOR_WALK]) {
      ctx.fillRect(x(area.x0), y(area.z0), (area.x1 - area.x0) * scale, (area.z1 - area.z0) * scale);
    }
    const shelter = WEST_DEPOT_SHELTER.roof;
    ctx.fillStyle = '#ab9fc0';
    ctx.fillRect(x(shelter.x0), y(shelter.z0), (shelter.x1 - shelter.x0) * scale, (shelter.z1 - shelter.z0) * scale);
    const bay = WORKSHOP_BAY;
    ctx.fillStyle = workshopPowered ? '#8fddb0' : '#e0a779';
    ctx.fillRect(x(bay.x0), y(bay.z0), (bay.x1 - bay.x0) * scale, (bay.z1 - bay.z0) * scale);
    ctx.fillStyle = '#83ac78';
    for (const bed of [...PLAZA_PLANTERS, ...PLAZA_BORDER_BEDS]) {
      ctx.fillRect(x(bed.x0), y(bed.z0), (bed.x1 - bed.x0) * scale, (bed.z1 - bed.z0) * scale);
    }
    ctx.fillStyle = '#8fc5cf';
    ctx.beginPath();
    ctx.arc(x(PLAZA_FOUNTAIN.x), y(PLAZA_FOUNTAIN.z), PLAZA_FOUNTAIN.radius * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#83ac78';
    for (const bed of PARK_BEDS) {
      ctx.beginPath();
      ctx.arc(x(bed.x), y(bed.z), bed.radius * scale, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#ddc8a8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (const crossing of CROSSINGS) {
      ctx.moveTo(x(crossing), y(-8));
      ctx.lineTo(x(crossing), y(8));
    }
    ctx.moveTo(x(NORTH_CROSSING.x), y(NORTH_CROSSING.z0));
    ctx.lineTo(x(NORTH_CROSSING.x), y(NORTH_CROSSING.z1));
    ctx.stroke();
    if (run.mission === 'roam') {
      ctx.strokeStyle = '#c7a8f6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const path of SHUTTLE_ROUTES) {
        ctx.moveTo(x(path[0].x), y(path[0].z));
        for (const stop of path.slice(1)) ctx.lineTo(x(stop.x), y(stop.z));
      }
      ctx.stroke();
      ctx.fillStyle = ctx.strokeStyle;
      for (const stop of SHUTTLE_STOPS) {
        ctx.beginPath();
        ctx.arc(x(stop.x), y(stop.z), 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (run.parkedShuttle) {
      const { x: parkedX, z: parkedZ, yaw: parkedYaw } = run.parkedShuttle;
      ctx.save();
      ctx.translate(x(parkedX), y(parkedZ));
      ctx.rotate(-parkedYaw);
      ctx.fillStyle = '#ba97f2';
      ctx.strokeStyle = '#322650';
      ctx.lineWidth = 1.5;
      ctx.fillRect(-3.5, -5.5, 7, 11);
      ctx.strokeRect(-3.5, -5.5, 7, 11);
      ctx.restore();
    }
    if (shuttleLeg) {
      ctx.strokeStyle = '#c7a8f6';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x(run.x), y(run.z));
      for (const stop of shuttleLeg) ctx.lineTo(x(stop.x), y(stop.z));
      ctx.stroke();
    }
    if (route.length) {
      ctx.save();
      ctx.strokeStyle = '#ffe7a0';
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x(route[0].x), y(route[0].z));
      for (const point of route.slice(1)) ctx.lineTo(x(point.x), y(point.z));
      ctx.stroke();
      ctx.restore();
    }
    ctx.font = '600 16px system-ui';
    ctx.textAlign = 'center';
    for (const landmark of LANDMARKS) {
      ctx.fillStyle = discoveries.has(landmark.name) ? '#a7e9ad' : '#eef4e8';
      const label = ctx.measureText(landmark.name);
      const halfLabel = label.width / 2;
      const labelX = Math.max(halfLabel + 8, Math.min(view.width - halfLabel - 8, x(landmark.x)));
      const baseline = y(landmark.z) + (landmark.z < 0 ? -12 : 24);
      const labelY = Math.max(label.actualBoundingBoxAscent + 4, Math.min(view.height - label.actualBoundingBoxDescent - 4, baseline));
      ctx.fillText(landmark.name, labelX, labelY);
    }
    for (const [index, stop] of itinerary.entries()) {
      if (index === run.stop) continue;
      ctx.fillStyle = index < run.stop ? '#a7e9ad' : '#eef4e8';
      ctx.beginPath();
      ctx.arc(x(stop.x), y(stop.z), 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const [index, stop] of trialStops.entries()) {
      ctx.strokeStyle = ctx.fillStyle = index === trialStops.length - 1 ? '#ffd086' : '#99e8ed';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x(stop.x), y(stop.z), stop.radius * scale, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillText(String(trial.stop + index + 1), x(stop.x), y(stop.z) + 5);
    }
    if (destination && !trialStops.length) {
      ctx.strokeStyle = '#ffe7a0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x(destination.x), y(destination.z), 6.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#92f3f0';
    ctx.save();
    ctx.translate(x(run.x), y(run.z));
    ctx.rotate(-yaw);
    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.lineTo(-5, -5);
    ctx.lineTo(0, -3);
    ctx.lineTo(5, -5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  map.returnValue = '';
  map.showModal();
  syncShuttleSound();
}

map.addEventListener('close', () => {
  if (ride || (run.driving && map.returnValue !== 'waypoint')) {
    previousTime = undefined;
    canvas.focus();
    return;
  }
  if (map.returnValue !== 'waypoint' || run.mission !== 'roam') return;
  run.waypoint = waypointSelect.value === parkedWaypointOption.value && run.parkedShuttle
    ? { ...run.parkedShuttle, name: parkedWaypointName }
    : waypointSelect.value === serviceBayOption.value ? WORKSHOP_SERVICE_POINT
    : waypointSelect.value === '' ? undefined : LANDMARKS[Number(waypointSelect.value)];
  saveRoam();
  if (run.driving) showDrivingWaypoint();
  else renderHud();
  scene?.draw(run, yaw, pitch);
});

function conclude(title) {
  pressed.clear();
  releaseMouse();
  saveProgress();
  byId('result-title').textContent = title;
  const delivered = run.mission === 'delivered';
  byId('result-time').hidden = !delivered;
  if (delivered) {
    const elapsed = run.seconds;
    if (bestTimes[contract] === null || elapsed < bestTimes[contract]) {
      bestTimes[contract] = elapsed;
      try { persistCityRecovery((globalThis.GamesBankPrivateStore||globalThis.localStorage), bestTimesKey, cityRecordsCheckpoint(bestTimes)); } catch {}
    }
    showText('result-time', `Time ${elapsed.toFixed(1)} s · Best ${bestTimes[contract].toFixed(1)} s`);
    const medals = run.route.medalTimes;
    if (medals) {
      const medal = time => time <= medals.gold ? 'Gold' : time <= medals.silver ? 'Silver' : 'Bronze';
      showText('result-medal', `${medal(elapsed)} · Best ${medal(bestTimes[contract])}`);
    }
  }
  byId('result-medal').hidden = !delivered || !run.route.medalTimes;
  const next = delivered && contract + 1 < CONTRACTS.length;
  if (next && unlocked < contract + 1) {
    unlocked = contract + 1;
    try { (globalThis.GamesBankPrivateStore||globalThis.localStorage).setItem(contractKey, String(unlocked)); } catch {}
  }
  byId('next-contract').hidden = !next;
  if (next) showText('next-contract', `Start ${CONTRACTS[contract + 1].title.toLowerCase()}`);
  result.returnValue = '';
  resultActionPending = true;
  result.showModal();
}

let previousPadButtons = [];
let padNeedsNeutral = false;
let padHadFocus = true;
function readGamepad(focused) {
  let pad;
  try { pad = Array.from(navigator.getGamepads?.() ?? []).find(device => device?.mapping === 'standard'); } catch {}
  const buttons = pad?.buttons.map(button => button.pressed) ?? [];
  const tapped = index => buttons[index] && !previousPadButtons[index];
  if (focused && padHadFocus && !document.hidden && pad) {
    const dialog = [help, result, map, offer, driveResult, workshopPanel, ridePause].find(panel => panel.open);
    if (dialog) {
      if (tapped(1)) (dialog.querySelector('button[value="close"]') ?? dialog.querySelector('button[value="explore"]'))?.click();
      else if (tapped(0) && dialog.contains(document.activeElement) && document.activeElement.matches('button, summary')) {
        document.activeElement.click();
      } else if (tapped(12) || tapped(13)) {
        const items = [...dialog.querySelectorAll('button:not([disabled]), select:not([disabled]), summary')]
          .filter(item => item.getClientRects().length);
        const current = items.indexOf(document.activeElement);
        items[current < 0 ? 0 : (current + (tapped(12) ? -1 : 1) + items.length) % items.length]?.focus();
      } else if ((tapped(14) || tapped(15)) && dialog.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') {
        const select = document.activeElement;
        const step = tapped(14) ? -1 : 1;
        let next = select.selectedIndex + step;
        while (select.options[next]?.disabled) next += step;
        if (select.options[next]) {
          select.selectedIndex = next;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    } else if (ride) {
      if (tapped(3)) toggleCameraView();
      if (tapped(8)) openMap();
      if (tapped(9)) pauseRide.click();
    } else {
      if (tapped(0)) interact();
      if (run.driving) {
        if (tapped(3)) toggleCameraView();
        if (tapped(8)) openMap();
        if (tapped(9)) openPause();
      } else {
        if (tapped(3)) toggleCameraView();
        if (tapped(8)) openMap();
        if (tapped(9)) byId('help-open').click();
      }
    }
  }
  previousPadButtons = buttons;
  padHadFocus = focused;
  return pad;
}

function stick(value = 0) {
  const magnitude = Math.abs(value);
  return magnitude > .18 ? Math.sign(value) * (magnitude - .18) / .82 : 0;
}

function renderWorkshopPanel(feedback = '') {
  scene?.setWorkshopCircuits(panel.mask);
  workshopViewDirty = true;
  const done = panel.step === 2;
  const calibratingCase = run.workshopServicing && run.route.cargo === 'instrument-case';
  showText('workshop-stage', [
    'Energize the exit lights and extractor to purge the test bay. Supply limit is 7 units.',
    'Keep the exit lights on. Shed the extractor and energize the test bench.',
    calibratingCase ? 'Instruments calibrated. Check in at the workshop entrance for the clinic shuttle.'
      : 'Workshop power restored.'
  ][panel.step]);
  showText('workshop-load', panel.tripped ? 'Overload. Reset the supply before continuing.'
    : feedback || `Load ${workshopLoad(panel)} / ${WORKSHOP_LIMIT}`);
  for (const [index, button] of [...byId('workshop-circuits').children].entries()) {
    button.setAttribute('aria-pressed', String(Boolean(panel.mask & (1 << index))));
    button.disabled = panel.tripped || done;
  }
  byId('workshop-confirm').disabled = panel.tripped || done;
  byId('workshop-confirm').hidden = panel.tripped || done;
  byId('workshop-reset').hidden = !panel.tripped;
}

function openWorkshopPanel(activePanel) {
  pressed.clear();
  releaseMouse();
  panel = activePanel;
  run.workshopServicing = activePanel !== freeWorkshopPanel;
  renderWorkshopPanel();
  workshopPanel.returnValue = '';
  workshopPanel.showModal();
  byId('workshop-panel-title').focus();
}

function openFreeWorkshopPanel() {
  if (freeWorkshopPanel.step === 2) {
    Object.assign(freeWorkshopPanel, restoreWorkshopPanel());
    saveWorkshop();
  }
  openWorkshopPanel(freeWorkshopPanel);
}

workshopPanel.addEventListener('close', () => {
  panel = freeWorkshopPanel;
  run.workshopServicing = false;
  workshopViewDirty = false;
  previousTime = undefined;
  canvas.focus();
});

for (const [index, circuit] of WORKSHOP_CIRCUITS.entries()) {
  const button = document.createElement('button');
  button.textContent = `${circuit.name} · ${circuit.load}`;
  button.addEventListener('click', () => {
    toggleWorkshopCircuit(panel, index);
    saveWorkshop();
    renderWorkshopPanel();
    if (panel.tripped) byId('workshop-reset').focus();
  });
  byId('workshop-circuits').append(button);
}
byId('workshop-reset').addEventListener('click', () => {
  panel.tripped = false;
  saveWorkshop();
  renderWorkshopPanel();
  byId('workshop-circuits').querySelector('button').focus();
});
byId('workshop-confirm').addEventListener('click', () => {
  if (!confirmWorkshopStage(panel)) return renderWorkshopPanel('Check the circuit combination for this stage.');
  if (panel.step === 2) {
    workshopPowered = true;
    scene?.setWorkshopPower(true);
  }
  saveWorkshop();
  renderWorkshopPanel();
  byId(panel.step === 2 ? 'workshop-return' : 'workshop-stage').focus();
});

function frame(time) {
  if (!scene) return;
  if (workshopViewDirty && workshopPanel.open) workshopViewDirty = !scene.draw(run, yaw, pitch);
  if (resultViewDirty && (result.open || driveResult.open)) resultViewDirty = !scene.draw(run, yaw, pitch);
  syncStreetSound(time);
  if (scene.preparingLighting) previousTime = undefined;
  const frameGap = previousTime === undefined ? 0 : (time - previousTime) / 1000;
  previousTime = time;
  const interrupted = frameGap >= 1;
  // A suspended frame gives the player no opportunity to steer or react.
  const elapsed = interrupted ? 0 : frameGap;
  if (interrupted) {
    const staleBefore = time - 250;
    for (const [key, pressedAt] of pressed) {
      if (pressedAt < staleBefore) pressed.delete(key);
    }
    resetSprint();
    padNeedsNeutral = true;
  }
  const focused = document.hasFocus();
  const inputPaused = !focused || document.hidden || modalOpen() || scene.preparingLighting;
  let pad = readGamepad(focused);
  if (inputPaused || interrupted) padNeedsNeutral = true;
  else if (padNeedsNeutral && !pad?.axes.slice(0, 4).some(axis => stick(axis)) && !pad?.buttons[10]?.pressed) padNeedsNeutral = false;
  if (padNeedsNeutral) pad = undefined;
  if (!document.hidden && !modalOpen() && !scene.preparingLighting) {
    if (ride) {
      // Keep automatic travel and crossing traffic in sync through long frames.
      const idle = { x: 0, z: 0 };
      const steps = Math.max(1, Math.ceil(elapsed / .05));
      const step = elapsed / steps;
      let completedSteps = 0;
      for (; completedSteps < steps && ride && run.mission !== 'expired'; completedSteps++) {
        moveInDistrict(run, idle, step, yaw);
        if (run.mission !== 'expired') stepShuttle(step);
      }
      moveInDistrict(run, idle, (steps - completedSteps) * step);
      if (run.mission === 'expired') {
        if (ride) finishShuttle();
        conclude('Delivery time expired');
      } else {
        if (ride) showText('distance', `↦ ${remainingShuttleMetres()} m`);
        if (run.mission === 'deliver') showClock(run.route.time - run.seconds);
        if (ride && boardingView && time >= nextSave) {
          saveProgress();
          nextSave = time + 2000;
        }
      }
      scene.draw(run, yaw, pitch);
      if (run.riding) showVehicleSpeed();
      syncShuttleSound();
      frameRequest = requestAnimationFrame(frame);
      return;
    }
    const forward = Number(pressed.has('w')) - Number(pressed.has('s')) || -stick(pad?.axes[1]);
    const right = Number(pressed.has('d')) - Number(pressed.has('a')) || stick(pad?.axes[0]);
    if (run.driving) {
      const brake = sprint || pressed.has('shift') || pressed.has('touch-brake') || pad?.buttons[10]?.pressed;
      const previousObstruction = run.shuttleObstruction;
      yaw = driveDistrictVehicle(run, yaw, forward, right, brake, elapsed);
      if (run.shuttleObstruction && run.shuttleObstruction !== previousObstruction) {
        showText('delivery-announcement', `Shuttle stopped. ${run.shuttleObstruction} in the way.`);
      }
      updateDrivingTrial(elapsed);
      showVehicleSpeed();
      showDrivingWaypoint();
      const interact = byId('interact');
      const exitBlocked = Math.abs(run.shuttleSpeed) >= .3 || !districtShuttleExit(run, yaw);
      if (interact.disabled !== exitBlocked) interact.disabled = exitBlocked;
      const rendered = scene.draw(run, yaw, pitch);
      if (driveResult.open) resultViewDirty = !rendered;
      if (time >= nextSave) {
        saveRoam();
        nextSave = time + 2000;
      }
      syncShuttleSound();
      frameRequest = requestAnimationFrame(frame);
      return;
    }
    const turn = Number(pressed.has('e')) - Number(pressed.has('q')) || stick(pad?.axes[2]);
    const tilt = Number(pressed.has('arrowup')) - Number(pressed.has('arrowdown')) || -stick(pad?.axes[3]);
    yaw -= turn * Math.min(elapsed, .25) * 1.6;
    pitch = clampPitch(pitch + tilt * Math.min(elapsed, .25) * 1.4);
    const previousStop = run.stop;
    const packingWasLow = packingWarning();
    const wasInspecting = Boolean(run.inspection);
    const previousX = run.x, previousZ = run.z;
    moveInDistrict(run, {
      x: forward * Math.sin(yaw) - right * Math.cos(yaw),
      z: forward * Math.cos(yaw) + right * Math.sin(yaw),
      sprint: sprint || pressed.has('shift') || pad?.buttons[10]?.pressed
    }, elapsed);
    const travel = Math.hypot(run.x - previousX, run.z - previousZ);
    updateFootsteps(travel, elapsed);
    if (!packingWasLow && packingWarning()) {
      showText('delivery-announcement', `Packing integrity is low. Walk to protect the ${run.route.packingCargo}.`);
      playDeliveryCue('Packing low');
      saveProgress();
    }
    if (run.stop > previousStop) {
      playDeliveryCue('Check in');
      showText('delivery-announcement', `Inspection complete. Next stop: ${districtTarget(run).name}.`);
      saveProgress();
    } else if (wasInspecting && !run.inspection && run.mission === 'deliver') {
      showText('delivery-announcement', 'Inspection canceled. Return to the checkpoint to try again.');
      saveProgress();
    }
    if (!run.riding) recordLandmark();
    renderHud();
    if (forward || right || turn || tilt || time - lastTrafficDraw >= 33) {
      const speed = elapsed > 0 ? travel / Math.min(elapsed, .25) : 0;
      if (scene.draw(run, yaw, pitch, speed)) lastTrafficDraw = time;
    }
    if (run.mission === 'delivered') {
      playDeliveryCue('Deliver');
      resultViewDirty = !scene.draw(run, yaw, pitch);
      conclude('Delivery complete');
    }
    if (run.mission === 'expired') conclude('Delivery time expired');
    if (run.mission === 'cargo-damaged') {
      const cargo = run.route.packingCargo;
      conclude(`${cargo[0].toUpperCase()}${cargo.slice(1)} damaged`);
    }
    if (time >= nextSave) {
      saveProgress();
      nextSave = time + 2000;
    }
  }
  frameRequest = requestAnimationFrame(frame);
}

function graphicsUnavailable(contextLost = false) {
  cancelAnimationFrame(frameRequest);
  pressed.clear();
  sprint = false;
  sprintButton.setAttribute('aria-pressed', 'false');
  padNeedsNeutral = true;
  padHadFocus = false;
  releaseMouse();
  previousTime = undefined;
  saveProgress();
  scene?.dispose();
  scene = null;
  byId('shuttle-view').hidden = true;
  pauseRide.hidden = true;
  byId('walk-view').hidden = true;
  syncShuttleSound();
  syncStreetSound();
  document.querySelector('.controls').hidden = true;
  if (contextLost) {
    showText('graphics-message', 'Graphics connection lost. Progress is saved. The game will resume when graphics recover.');
  } else if (native16KRequested) {
    showText('graphics-message', 'The native 16K graphics session could not run on this device.');
  } else {
    showText('graphics-message', 'This build needs WebGL 2 to render the district.');
  }
  graphicsExitNative.hidden = !native16KRequested;
  if (!graphicsRecovery.open) graphicsRecovery.showModal();
}

canvas.addEventListener('stage-lost', () => graphicsUnavailable(true));
let graphics;
try { graphics = JSON.parse((globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(graphicsKey)); } catch {}
try { deliverySound = (globalThis.GamesBankPrivateStore||globalThis.localStorage).getItem(audioKey) !== 'off'; } catch {}
function renderAudioButton() {
  audioButton.setAttribute('aria-pressed', String(deliverySound));
  audioButton.textContent = deliverySound ? '🔊' : '🔇';
}
renderAudioButton();
audioButton.addEventListener('click', () => {
  deliverySound = !deliverySound;
  renderAudioButton();
  if (deliverySound) enableStreetAudio();
  syncShuttleSound();
  syncStreetSound();
  try { (globalThis.GamesBankPrivateStore||globalThis.localStorage).setItem(audioKey, deliverySound ? 'on' : 'off'); } catch {}
});
lighting.value = graphics?.lighting === 'dusk' ? 'dusk' : 'day';
function initializeScene() {
  if (scene) return;
  try {
    scene = createDistrictScene(canvas, {
      workshopPowered,
      start16K: native16KRequested,
      qualitySelect: quality,
      status: byId('render-status')
    });
    scene.setLighting(lighting.value);
    syncWorkshopCircuits();
    if (!quality.disabled && ['1080', '4k'].includes(graphics?.quality)) {
      quality.value = graphics.quality;
      quality.dispatchEvent(new Event('change'));
    }
    document.querySelector('.controls').hidden = Boolean(ride);
    byId('shuttle-view').hidden = !run.riding;
    pauseRide.hidden = false;
    const focusWasInRecovery = graphicsRecovery.contains(document.activeElement);
    graphicsRecovery.close();
    if (ride) renderAutomaticRide();
    else if (run.driving) renderManualShuttle();
    else if (!run.riding) renderHud();
    if (focusWasInRecovery && !modalOpen()) canvas.focus();
    scene.draw(run, yaw, pitch);
    frameRequest = requestAnimationFrame(frame);
  } catch {
    graphicsUnavailable();
  }
}
canvas.addEventListener('webglcontextrestored', initializeScene);

addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (key === 'p' && !modalOpen() && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) {
    event.preventDefault();
    openPause();
    return;
  }
  if (key === 'v' && !modalOpen() && !event.repeat && !event.ctrlKey && !event.altKey && !event.metaKey) {
    event.preventDefault();
    toggleCameraView();
    return;
  }
  if (!keys.has(key) || modalOpen() || (ride && key !== 'm') || event.ctrlKey || event.altKey || event.metaKey) return;
  if (!event.repeat && 'wasd'.includes(key)) enableStreetAudio();
  event.preventDefault();
  if (key === 'f') {
    if (!event.repeat) interact();
  } else if (key === 'm') {
    if (!event.repeat) openMap();
  } else if (key === 'home') {
    pitch = 0;
  } else if (!event.repeat) pressed.set(key, event.timeStamp);
});
addEventListener('keyup', event => pressed.delete(event.key.toLowerCase()));
addEventListener('blur', () => {
  pressed.clear();
  resetSprint();
  releaseMouse();
  padNeedsNeutral = true;
  padHadFocus = false;
});
addEventListener('pagehide', saveProgress);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    releaseMouse();
    saveProgress();
  }
  padNeedsNeutral = true;
  syncShuttleSound();
  syncStreetSound();
  previousTime = undefined;
  pressed.clear();
  resetSprint();
});
for (const button of document.querySelectorAll('[data-move]')) {
  const key = button.dataset.move;
  button.addEventListener('pointerdown', event => {
    enableStreetAudio();
    button.setPointerCapture(event.pointerId);
    pressed.set(key, event.timeStamp);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    button.addEventListener(type, () => pressed.delete(key));
  }
}
function releaseMouse() {
  const pointer = dragging;
  dragging = null;
  if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
  if (document.pointerLockElement === canvas) document.exitPointerLock();
}

let mousePointer = false;
canvas.addEventListener('pointerdown', event => {
  mousePointer = event.pointerType === 'mouse';
  if (event.button !== 0 || dragging !== null || run.riding || modalOpen() || document.pointerLockElement === canvas) return;
  dragging = event.pointerId;
  dragX = event.clientX;
  dragY = event.clientY;
  canvas.setPointerCapture(dragging);
});
canvas.addEventListener('pointermove', event => {
  if (event.pointerId !== dragging || !scene || run.riding || modalOpen()) return;
  yaw -= (event.clientX - dragX) * .008;
  pitch = clampPitch(pitch + (event.clientY - dragY) * .006);
  dragX = event.clientX;
  dragY = event.clientY;
  renderHud();
  scene.draw(run, yaw, pitch);
});
canvas.addEventListener('lostpointercapture', event => {
  if (event.pointerId === dragging) dragging = null;
});
canvas.addEventListener('dblclick', () => {
  if (!mousePointer || !scene || run.riding || modalOpen() || document.pointerLockElement) return;
  try { canvas.requestPointerLock?.()?.catch(() => {}); } catch {}
});
document.addEventListener('pointerlockchange', () => { dragging = null; });
document.addEventListener('mousemove', event => {
  if (document.pointerLockElement !== canvas || !scene || run.riding || modalOpen()) return;
  yaw -= event.movementX * .004;
  pitch = clampPitch(pitch - event.movementY * .004);
  renderHud();
  scene.draw(run, yaw, pitch);
});
byId('interact').addEventListener('click', interact);
byId('map-open').addEventListener('click', openMap);
function openPause() {
  if (!scene || modalOpen()) return;
  pressed.clear();
  releaseMouse();
  showText('ride-pause-title', ride ? 'Shuttle paused' : 'District paused');
  showText('resume-district', ride ? 'Resume ride' : 'Resume district');
  byId('restart-driving-trial').hidden = !run.drivingTrial || Boolean(run.drivingTrial.result);
  ridePause.returnValue = '';
  ridePause.showModal();
  syncShuttleSound();
}
pauseRide.addEventListener('click', openPause);
ridePause.addEventListener('close', () => {
  previousTime = undefined;
  if (ridePause.returnValue === 'restart') restartDrivingTrial();
  canvas.focus();
});
function saveGraphics() {
  const resolution = quality.disabled ? graphics?.quality ?? 'auto' : quality.value;
  graphics = { lighting: lighting.value, quality: resolution };
  try { (globalThis.GamesBankPrivateStore||globalThis.localStorage).setItem(graphicsKey, JSON.stringify(graphics)); } catch {}
}
lighting.addEventListener('change', () => {
  scene?.setLighting(lighting.value);
  saveGraphics();
});
quality.addEventListener('change', saveGraphics);
sprintButton.addEventListener('pointerdown', event => {
  if (!run.driving || event.button !== 0) return;
  sprintButton.setPointerCapture(event.pointerId);
  pressed.set('touch-brake', event.timeStamp);
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  sprintButton.addEventListener(type, () => pressed.delete('touch-brake'));
}
sprintButton.addEventListener('click', event => {
  if (run.driving && event.detail > 0) return;
  sprint = !sprint;
  sprintButton.setAttribute('aria-pressed', String(sprint));
});
function contractBrief(route) {
  const medals = route.medalTimes;
  const goals = medals ? ` Gold in ${medals.gold} seconds, Silver in ${medals.silver} seconds, or Bronze before the deadline.` : '';
  return route.instructions + goals;
}
function showContractBrief() {
  const selected = Number(routeSelect.value);
  showText('route-help', contractBrief(CONTRACTS[selected]));
  showText('contract-action', run.mission === 'roam' ? 'Accept selected contract'
    : selected === contract ? 'Restart selected contract' : 'Switch to selected contract');
}
routeSelect.addEventListener('change', showContractBrief);
byId('help-open').addEventListener('click', () => {
  pressed.clear();
  releaseMouse();
  routeSelect.replaceChildren(...CONTRACTS.map(({ title }, index) => {
    const best = bestTimes[index];
    const label = best === null ? title : `${title} · Best ${best.toFixed(1)} s`;
    const option = new Option(label, index, false, index === contract);
    option.disabled = index > unlocked;
    return option;
  }));
  showContractBrief();
  help.returnValue = '';
  help.showModal();
  byId('help-title').focus();
});
function restartContract(nextContract) {
  contract = nextContract;
  run = Object.assign(createDistrictRun(contract), { thirdPerson: run.thirdPerson });
  syncWorkshopCircuits();
  yaw = run.route.startYaw ?? 0;
  pitch = 0;
  sprint = false;
  sprintButton.setAttribute('aria-pressed', 'false');
  saveProgress();
  // Commit the new objective and guidance before a potentially slow GPU draw.
  renderHud();
  scene?.draw(run, yaw, pitch);
  canvas.focus();
}
function enterFreeRoam() {
  pressed.clear();
  try { (globalThis.GamesBankPrivateStore||globalThis.localStorage).removeItem(runKey); } catch {}
  exploreDistrict(run);
  syncWorkshopCircuits();
  run.parkedShuttle = parkedShuttle;
  saveRoam();
  renderHud();
  scene?.draw(run, yaw, pitch);
  canvas.focus();
}
function startContract(nextContract) {
  try { (globalThis.GamesBankPrivateStore||globalThis.localStorage).removeItem(roamKey); savedRoam = undefined; } catch {}
  if (!acceptDistrictContract(run, nextContract)) {
    restartContract(nextContract);
    return;
  }
  contract = nextContract;
  syncWorkshopCircuits();
  saveProgress();
  renderHud();
  scene?.draw(run, yaw, pitch);
  canvas.focus();
}
help.addEventListener('close', () => {
  if (help.returnValue === 'explore') {
    enterFreeRoam();
    return;
  }
  const selected = Number(routeSelect.value);
  if (help.returnValue === 'route' && Number.isInteger(selected) && selected >= 0 && selected <= unlocked) {
    startContract(selected);
  }
});
function completeResultAction() {
  if (result.open || !resultActionPending) return;
  resultActionPending = false;
  resultViewDirty = false;
  if (result.returnValue === 'explore') {
    enterFreeRoam();
    return;
  }
  if (result.returnValue === 'next') restartContract(contract + 1);
  else restartContract(contract);
}
result.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  // Native close events can wait behind rendering; apply the chosen action now.
  result.close(event.submitter?.value ?? '');
  completeResultAction();
});
result.addEventListener('close', completeResultAction);
offerContract.addEventListener('change', () => {
  const route = CONTRACTS[offerContract.value];
  if (!byId('offer-rides').childElementCount) showText('offer-title', route.title);
  showText('offer-brief', contractBrief(route));
});
offer.addEventListener('close', () => {
  const selected = Number(offerContract.value);
  if (offer.returnValue === 'accept' && nearbyContracts(run, unlocked).includes(selected)) startContract(selected);
  if (offer.returnValue === 'drive' && nearParkedShuttle()) startManualShuttle();
  const trialRoute = offer.returnValue === 'clinic-trial' ? CLINIC_DRIVE
    : offer.returnValue === 'depot-trial' ? DEPOT_DRIVE : undefined;
  if (trialRoute && nearParkedShuttle() && nearbyLandmark(run) === SOUTH_PLAZA) startManualShuttle(trialRoute);
  if (offer.returnValue === 'workshop' && nearbyLandmark(run) === WORKSHOP) openFreeWorkshopPanel();
  if (offer.returnValue.startsWith('ride:')) {
    const route = districtShuttleRoutes(run).find(path => path.at(-1).name === offer.returnValue.slice(5));
    if (!route) return;
    saveProgress();
    ride = route;
    rideDestination = route.at(-1);
    boardingView = { x: run.x, z: run.z, yaw, pitch, seconds: run.seconds };
    // Shelter boarding places the camera in the shuttle at the curb.
    if (route[0] === DEPOT) {
      run.x = DEPOT.x;
      run.z = DEPOT.z;
    }
    arrivalPause = .35;
    run.shuttleSpeed = 0;
    run.shuttleSteering = 0;
    run.riding = true;
    renderAutomaticRide();
    syncShuttleSound();
    pressed.clear();
    showText('delivery-announcement', `Boarded the shuttle to ${route.at(-1).name}.`);
    canvas.focus();
  }
});
restoreDrivingTrial();
initializeScene();
nativeRenderMode.textContent = native16KRequested ? 'Exit native 16K' : 'Try native 16K';
function switchNativeRenderMode() {
  saveProgress();
  const destination = new URL(location.href);
  if (native16KRequested) destination.searchParams.delete('render');
  else destination.searchParams.set('render', '16k');
  location.replace(destination);
}
nativeRenderMode.addEventListener('click', switchNativeRenderMode);
graphicsExitNative.addEventListener('click', switchNativeRenderMode);

// No production bridge is installed. A later reviewed private controller may
// register this adapter; controlled native tests install their own bridge.
if(globalThis.GamesBankPrivateProgressBridge?.register&&typeof globalThis.GamesBankPrivateStore?.isCurrent==='function') {
  if(globalThis.GamesBankPrivateProgressBridge.preparePaused===true)openPause();
  globalThis.GamesBankPrivateProgressBridge.register(Object.freeze({
    gameId:'game26',codecId:'adigun-city-native-v1',
    ready:()=>Boolean(scene&&!scene.preparingLighting&&!graphicsRecovery.open&&ridePause.open),
    capture(){
      if(!globalThis.GamesBankPrivateStore.isCurrent())throw Error('native-scope-unavailable');
      if(!scene||scene.preparingLighting||graphicsRecovery.open||!modalOpen())throw Error('native-pause-required');
      const view={x:run.x,z:run.z,yaw:run.mission==='roam'?yaw%(Math.PI*2):yaw,pitch};
      return captureCityCurrentModel({store:globalThis.GamesBankPrivateStore,run,contract,unlocked,yaw,pitch,boardingView,
        transit:automaticRideCheckpoint(view),parkedShuttle,workshopPowered,freeWorkshopPanel,legacyWorkshopPower,
        bestTimes,discoveries,roamRecovery:savedRoam});
    }
  }));
}

addEventListener('gamesbank:owner-ended',()=>{
  // Retired realms retain their fenced JS handles for safety, but no longer
  // need a WebGL scene or animation work. Transient suspension keeps the scene.
  cancelAnimationFrame(frameRequest);scene?.dispose();scene=null;
});
