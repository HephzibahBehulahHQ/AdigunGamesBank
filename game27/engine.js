// Original gate-carrying mechanics inspired by Judges 16:1–3.
// Distances are in metres, angles in radians and fatigue is normalized.
export const TRAIL = Object.freeze([
  Object.freeze({ end: 24, grade: .08, camber: .2 }),
  Object.freeze({ end: 49, grade: .19, camber: -.46 }),
  Object.freeze({ end: 66, grade: .27, camber: .61 }),
  Object.freeze({ end: 92, grade: .15, camber: -.53 })
]);
const LENGTH = TRAIL.at(-1).end;
const MAX_LEAN = .58;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createCarry(crosswind = false) {
  return { distance: 0, lean: 0, angularSpeed: 0, fatigue: 0, elapsed: 0, crosswind, phase: 'carrying' };
}

export function restoreCarry(saved, crosswindUnlocked) {
  if (saved?.phase !== 'carrying' || typeof saved.crosswind !== 'boolean' ||
      (saved.crosswind && !crosswindUnlocked)) return null;
  const { distance, lean, angularSpeed, fatigue, elapsed, crosswind } = saved;
  if (![distance, lean, angularSpeed, fatigue, elapsed].every(Number.isFinite) ||
      distance < 0 || distance >= LENGTH || Math.abs(lean) > MAX_LEAN ||
      Math.abs(angularSpeed) > 4 || fatigue < 0 || fatigue > 1 || elapsed <= 0) return null;
  return { distance, lean, angularSpeed, fatigue, elapsed, crosswind, phase: 'carrying' };
}

export function windPressure(state) {
  if (!state.crosswind) return 0;
  const exposure = Math.min(1, Math.max(0, (state.distance - 9) / 17));
  return exposure * (.24 * Math.sin(state.elapsed * .62) + .13 * Math.sin(state.elapsed * 1.31 + .4));
}

export function trailSection(distance) {
  return TRAIL.find(section => distance < section.end) ?? TRAIL.at(-1);
}

export function stepCarry(state, { pace, brace }, seconds) {
  if (state.phase !== 'carrying' || ![pace, brace, seconds].every(Number.isFinite) || seconds <= 0) return;
  const time = Math.min(seconds, .25);
  const ticks = Math.ceil(time / .02);
  const dt = time / ticks;
  const drive = clamp(pace, 0, 1), counter = clamp(brace, -1, 1);
  for (let tick = 0; tick < ticks && state.phase === 'carrying'; tick++) {
    const terrain = trailSection(state.distance);
    const demand = terrain.camber * (.7 + drive * 1.1) + Math.sin(state.distance * 1.25) * drive * .23 + windPressure(state);
    const fatigue = state.fatigue;
    const correction = counter * (1.55 - fatigue * .77);
    state.angularSpeed += (demand + correction - 1.6 * state.angularSpeed) * dt;
    state.lean += state.angularSpeed * dt;
    state.fatigue = clamp(fatigue + (drive * (.017 + terrain.grade * .14) + Math.abs(counter) * .019 - (1 - drive) * .061) * dt, 0, 1);
    state.distance = Math.min(LENGTH, state.distance + drive * (2.8 - 2.3 * terrain.grade) * (1 - fatigue * .4) * dt);
    state.elapsed += dt;
    if (Math.abs(state.lean) > MAX_LEAN) state.phase = 'dropped';
    else if (state.distance >= LENGTH) state.phase = 'summit';
  }
}
