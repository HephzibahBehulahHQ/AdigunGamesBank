// District coordinates are metres. Navigation and future scene geometry share this layout.
export const DISTRICT = Object.freeze({
  halfWidth: 72,
  halfLength: 58,
  blocks: Object.freeze([
    { x0: -61, x1: -23, z0: -48, z1: -13 },
    { x0: -61, x1: -23, z0: 13, z1: 48 },
    { x0: -11, x1: 20, z0: -48, z1: -13 },
    { x0: -11, x1: 20, z0: 13, z1: 48 },
    { x0: 33, x1: 62, z0: -48, z1: -13 },
    { x0: 33, x1: 62, z0: 13, z1: 48 }
  ].map(Object.freeze))
});

export const DEPOT = Object.freeze({ x: -66, z: 31 });
export const WORKSHOP = Object.freeze({ x: 67, z: -32 });
const RADIUS = .4;
const INTERACTION_DISTANCE = 2;
export const DELIVERY_SECONDS = 42;
export const CAR = Object.freeze({ halfLength: 2.15, halfWidth: .92 });
const TRAFFIC_EDGE = 77;
const LOOKAHEAD = 7;

export function createDistrictRun() {
  return {
    x: -66, z: 20, seconds: 0, mission: 'collect',
    traffic: [
      { x: -58, z: -4.2, direction: 1, speed: 8 },
      { x: 13, z: -4.2, direction: 1, speed: 8 },
      { x: 57, z: 4.2, direction: -1, speed: 8 },
      { x: -13, z: 4.2, direction: -1, speed: 8 }
    ]
  };
}

function openAt(x, z, traffic) {
  if (Math.abs(x) > DISTRICT.halfWidth - RADIUS || Math.abs(z) > DISTRICT.halfLength - RADIUS) return false;
  if (traffic.some(car => Math.abs(car.x - x) < CAR.halfLength + RADIUS && Math.abs(car.z - z) < CAR.halfWidth + RADIUS)) return false;
  return !DISTRICT.blocks.some(block => {
    const dx = Math.max(block.x0 - x, x - block.x1, 0);
    const dz = Math.max(block.z0 - z, z - block.z1, 0);
    return Math.hypot(dx, dz) < RADIUS;
  });
}

function stepTraffic(run, seconds) {
  for (const car of run.traffic) {
    const crossing = Math.abs(car.z - run.z) < 2;
    const ahead = (run.x - car.x) * car.direction;
    const following = run.traffic.some(other => {
      if (other === car || other.z !== car.z) return false;
      const gap = ((other.x - car.x) * car.direction + 2 * TRAFFIC_EDGE) % (2 * TRAFFIC_EDGE);
      return gap >= 0 && gap < LOOKAHEAD;
    });
    const yielding = crossing && ahead > 0 && ahead < LOOKAHEAD;
    const acceleration = yielding || following ? -10 : 2.6;
    car.speed = Math.max(0, Math.min(8, car.speed + acceleration * seconds));
    car.x += car.speed * car.direction * seconds;
    if (Math.abs(car.x) > TRAFFIC_EDGE) car.x = -TRAFFIC_EDGE * car.direction;
  }
}

export function moveInDistrict(run, direction, seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  const { x, z, sprint } = direction;
  if (![x, z].every(Number.isFinite)) return;
  const length = Math.max(1, Math.hypot(x, z));
  const frameTime = Math.min(seconds, .25);
  const steps = Math.ceil(frameTime / .02);
  const distance = (sprint ? 6 : 3.5) * frameTime / steps;
  for (let step = 0; step < steps; step++) {
    const nextX = run.x + x / length * distance;
    const nextZ = run.z + z / length * distance;
    if (openAt(nextX, run.z, run.traffic)) run.x = nextX;
    if (openAt(run.x, nextZ, run.traffic)) run.z = nextZ;
    stepTraffic(run, frameTime / steps);
  }
  if (run.mission === 'deliver') {
    run.seconds = Math.min(DELIVERY_SECONDS, run.seconds + frameTime);
    if (run.seconds >= DELIVERY_SECONDS) run.mission = 'expired';
  }
}

export function interactInDistrict(run) {
  if (run.mission === 'collect' && Math.hypot(run.x - DEPOT.x, run.z - DEPOT.z) <= INTERACTION_DISTANCE) {
    run.mission = 'deliver';
    return true;
  }
  if (run.mission === 'deliver' && Math.hypot(run.x - WORKSHOP.x, run.z - WORKSHOP.z) <= INTERACTION_DISTANCE) {
    run.mission = 'delivered';
    return true;
  }
  return false;
}
