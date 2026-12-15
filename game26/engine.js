// District coordinates are metres. Navigation and future scene geometry share this layout.
export const PLAZA_PASSAGE = Object.freeze({ x0: 2, x1: 8, z0: 30, z1: 52 });
export const DISTRICT = Object.freeze({
  halfWidth: 72,
  halfLength: 72,
  blocks: Object.freeze([
    { x0: -61, x1: -23, z0: -48, z1: -13 },
    { x0: -61, x1: -23, z0: 13, z1: 48 },
    { x0: -11, x1: 20, z0: -48, z1: -13 },
    { x0: -11, x1: 20, z0: 13, z1: 26.5 },
    { x0: 33, x1: 62, z0: -48, z1: -13 },
    { x0: 33, x1: 62, z0: 13, z1: 48, park: true },
    { x0: -11, x1: PLAZA_PASSAGE.x0, z0: 33.5, z1: 48 },
    { x0: PLAZA_PASSAGE.x1, x1: 20, z0: 33.5, z1: 48 },
    { x0: 20, x1: 33, z0: -68, z1: -63, station: true },
    { x0: -54, x1: -34, z0: -69, z1: -62, warehouse: true }
  ].map(Object.freeze))
});

export const PARK_BEDS = Object.freeze([
  Object.freeze({ x: 40, z: 29.5, radius: 4.1 }),
  Object.freeze({ x: 55, z: 31.5, radius: 4.2 })
]);
export const CROSSINGS = Object.freeze([-66, 26, 67]);
export const NORTH_CROSSING = Object.freeze({ x: 26, z0: -53.25, z1: -48.8, laneZ: -51.1 });
export const AVENUE_WALK = Object.freeze({ roadEdge: 8, outerEdge: 11.4, height: .10, rampStart: .006, rampHalfWidth: 1.45 });

export function avenueWalkingHeight(x, z) {
  const { roadEdge, outerEdge, height, rampStart, rampHalfWidth } = AVENUE_WALK;
  const distance = Math.abs(z);
  if (distance < roadEdge || distance > outerEdge) return 0;
  if (!CROSSINGS.some(crossing => Math.abs(crossing - x) <= rampHalfWidth)) return height;
  return rampStart + (height - rampStart) * (distance - roadEdge) / (outerEdge - roadEdge);
}

export const DEPOT = Object.freeze({ name: 'Depot', x: -66, z: 31 });
export const WORKSHOP = Object.freeze({ name: 'Workshop', x: 67, z: -32 });
export const WORKSHOP_BAY = Object.freeze({ x0: 62, x1: 65.6, z0: -39.8, z1: -35.7 });
export const WORKSHOP_SERVICE_POINT = Object.freeze({ name: 'Service bay', x: 64.35, z: -37.75 });
export const WORKSHOP_BAY_SOLIDS = Object.freeze([
  { x0: 62, x1: 65.6, z0: -39.8, z1: -39.64 },
  { x0: 62, x1: 65.6, z0: -35.86, z1: -35.7 },
  { x0: 62.1, x1: 63.05, z0: -39.25, z1: -36.25 }
].map(Object.freeze));

function insideWorkshopBay(run) {
  const { x0, x1, z0, z1 } = WORKSHOP_BAY;
  return run.x >= x0 && run.x <= x1 && run.z >= z0 && run.z <= z1;
}

export const inWorkshopBay = run => run.mission === 'roam' && insideWorkshopBay(run);
export const WORKSHOP_CIRCUITS = Object.freeze([
  { name: 'Exit lights', load: 2 }, { name: 'Extractor', load: 3 },
  { name: 'Test bench', load: 4 }, { name: 'Display', load: 2 }
].map(Object.freeze));
export const WORKSHOP_LIMIT = 7;

export function workshopLoad(panel) {
  return WORKSHOP_CIRCUITS.reduce((load, circuit, index) => load + (panel.mask & (1 << index) ? circuit.load : 0), 0);
}

export function toggleWorkshopCircuit(panel, index) {
  if (panel.tripped || panel.step >= 2 || !Number.isInteger(index) || !WORKSHOP_CIRCUITS[index]) return;
  panel.mask ^= 1 << index;
  if (workshopLoad(panel) > WORKSHOP_LIMIT) {
    panel.mask = 0;
    panel.tripped = true;
  }
}

export function confirmWorkshopStage(panel) {
  const required = [0b0011, 0b0101][panel.step];
  if (panel.tripped || panel.mask !== required) return false;
  panel.step++;
  return true;
}

export function restoreWorkshopPanel(saved) {
  if (!saved || !Number.isInteger(saved.mask) || saved.mask < 0 || saved.mask >= (1 << WORKSHOP_CIRCUITS.length) ||
      ![0, 1, 2].includes(saved.step) || typeof saved.tripped !== 'boolean' ||
      workshopLoad(saved) > WORKSHOP_LIMIT || (saved.tripped && saved.mask !== 0) ||
      (saved.step === 2 && (saved.tripped || saved.mask !== 0b0101))) return { mask: 0, step: 0, tripped: false };
  return { mask: saved.mask, step: saved.step, tripped: saved.tripped };
}
export const CLINIC = Object.freeze({ name: 'Clinic', x: 26, z: -29 });
export const CLINIC_INSPECTION_SHELF = Object.freeze({ x0: 20.14, x1: 20.82, z0: -27.55, z1: -26.45, y: 1.04 });
export const CLINIC_DRIVE = Object.freeze({ title: 'Clinic driving trial', key: 'adigun-city-clinic-driving-best', time: 45, stops: Object.freeze([
  Object.freeze({ name: 'South avenue', x: 26, z: 35, radius: 5 }),
  Object.freeze({ ...CLINIC, radius: 4 })
]) });
export const DEPOT_DRIVE = Object.freeze({ title: 'West Depot driving trial', key: 'adigun-city-depot-driving-best', time: 48, stops: Object.freeze([
  Object.freeze({ name: 'South freight road', x: -24, z: 58, radius: 5 }),
  Object.freeze({ name: 'West corridor turn', x: -66, z: 58, radius: 5 }),
  Object.freeze({ ...DEPOT, radius: 4 })
]) });
export const PARK = Object.freeze({ name: 'Park', x: 47.5, z: 30.5 });
const parkBlock = DISTRICT.blocks.find(block => block.park);
export const PARK_ACCESS = Object.freeze({
  x0: PARK.x - 2.35, x1: PARK.x + 2.35,
  z0: AVENUE_WALK.outerEdge, z1: parkBlock.z0, height: .137,
  crossZ: PARK.z - 10, crossHalfWidth: 1.8
});
export const ARCADE = Object.freeze({ name: 'Arcade', x: 4.5, z: 30 });
export const ARCADE_PAVING = Object.freeze({
  x0: ARCADE.x - 15.7, x1: ARCADE.x + 15.7, z0: ARCADE.z - 3.5, z1: ARCADE.z + 3.5
});
export const ARCADE_POSTS = Object.freeze([-1, 1].flatMap(side =>
  [-10.8, -.5, 9.5, 19.8].map(x => {
    const z = ARCADE.z + side * 3.42;
    return Object.freeze({ x0: x - .095, x1: x + .095, z0: z - .11, z1: z + .11 });
  })));
export const STATION = Object.freeze({ name: 'North Station', x: 26, z: -60 });
export const STATION_PLATFORM = Object.freeze({ x0: 20, x1: 33, z0: -63, z1: -59.6, height: .117 });
export const STATION_RAMP = Object.freeze({ x0: STATION.x - 1.35, x1: STATION.x + 1.35, endZ: -58.2 });
export const WAREHOUSE = Object.freeze({ name: 'West Warehouse', x: -44, z: -58 });
export const SOUTH_PLAZA = Object.freeze({ name: 'South Plaza', x: 5, z: 58 });
export const SOUTH_OVERLOOK = Object.freeze({ name: 'South Overlook', x: 5, z: 69 });
export const OVERLOOK_PAVING = Object.freeze({ x0: -6, x1: 16, z0: 66.3, z1: 71.4 });
export const WEST_CORRIDOR_WALK = Object.freeze({ x0: -70.7, x1: -68.3, z0: AVENUE_WALK.outerEdge, z1: 55.6, height: .1 });
export const WEST_CORRIDOR_VERGE = Object.freeze({ x0: -112, x1: WEST_CORRIDOR_WALK.x0, z0: WEST_CORRIDOR_WALK.z0, z1: 67 });
export const WEST_DEPOT_SHELTER = Object.freeze({
  wall: Object.freeze({ x0: -70.55, x1: -70.37, z0: 29, z1: 32.8 }),
  bench: Object.freeze({ x0: -70.37, x1: -69.8, z0: 29.58, z1: 32.22 }),
  roof: Object.freeze({ x0: -70.55, x1: -68.83, z0: 28.88, z1: 32.92 })
});
export const OVERLOOK_SURVEY_BENCH = Object.freeze({ x0: 6.1, x1: 8.05, z0: 69.9, z1: 70.65 });
export const PLAZA_PAVING = Object.freeze({ x0: -6, x1: 16, z0: 52, z1: 65 });
export const PLAZA_FOUNTAIN = Object.freeze({ x: 5, z: 62.2, radius: 2.05 });
export const PLAZA_PLANTERS = Object.freeze([
  { x0: -4.5, x1: -1.5, z0: 59, z1: 62 },
  { x0: 11.5, x1: 14.5, z0: 59, z1: 62 }
].map(Object.freeze));
export const PLAZA_BORDER_BEDS = Object.freeze([
  { x0: -5.5, x1: 2.4, z0: 64.7, z1: 66.3 },
  { x0: 7.6, x1: 15.5, z0: 64.7, z1: 66.3 }
].map(Object.freeze));
export const WAREHOUSE_PALLETS = Object.freeze([
  { x0: -52, x1: -49.5, z0: -60.5, z1: -58.7 },
  { x0: -38.7, x1: -36, z0: -60.2, z1: -58.35 }
].map(Object.freeze));
const districtSolids = [...DISTRICT.blocks.filter(block => !block.park), ...WAREHOUSE_PALLETS, ...ARCADE_POSTS,
  ...PLAZA_PLANTERS, ...PLAZA_BORDER_BEDS, ...WORKSHOP_BAY_SOLIDS, OVERLOOK_SURVEY_BENCH,
  WEST_DEPOT_SHELTER.wall, WEST_DEPOT_SHELTER.bench, CLINIC_INSPECTION_SHELF,
  { x0: OVERLOOK_PAVING.x0, x1: OVERLOOK_PAVING.x1, z0: OVERLOOK_PAVING.z1 - .065, z1: OVERLOOK_PAVING.z1 + .065 }];
export const LANDMARKS = Object.freeze([DEPOT, CLINIC, WORKSHOP, PARK, ARCADE, STATION, WAREHOUSE, SOUTH_PLAZA, SOUTH_OVERLOOK]);

export function districtSurface(x, z) {
  if ([ARCADE_PAVING, PLAZA_PAVING, PLAZA_PASSAGE, OVERLOOK_PAVING, WEST_CORRIDOR_WALK, STATION_PLATFORM].some(area =>
    x >= area.x0 && x <= area.x1 && z >= area.z0 && z <= area.z1)) return 'paving';
  if (x >= STATION_RAMP.x0 && x <= STATION_RAMP.x1 && z >= STATION_PLATFORM.z1 && z <= STATION_RAMP.endZ) return 'paving';
  const verge = WEST_CORRIDOR_VERGE;
  if (x >= verge.x0 && x <= verge.x1 && z >= verge.z0 && z <= verge.z1) return 'grass';
  const mainPath = x >= PARK_ACCESS.x0 && x <= PARK_ACCESS.x1;
  if (mainPath && z >= PARK_ACCESS.z0 && z <= PARK_ACCESS.z1) return 'paving';
  if (x < parkBlock.x0 || x > parkBlock.x1 || z < parkBlock.z0 || z > parkBlock.z1) return 'street';
  return mainPath || Math.abs(z - PARK_ACCESS.crossZ) <= PARK_ACCESS.crossHalfWidth ? 'paving' : 'grass';
}

export function districtWalkingHeight(x, z) {
  const westWalk = WEST_CORRIDOR_WALK;
  if (x >= westWalk.x0 && x <= westWalk.x1 && z >= westWalk.z0 && z <= westWalk.z1) return westWalk.height;
  if (x >= PARK_ACCESS.x0 && x <= PARK_ACCESS.x1 && z >= PARK_ACCESS.z0 && z <= PARK_ACCESS.z1) {
    const progress = (z - PARK_ACCESS.z0) / (PARK_ACCESS.z1 - PARK_ACCESS.z0);
    return AVENUE_WALK.height + progress * (PARK_ACCESS.height - AVENUE_WALK.height);
  }
  if (x >= parkBlock.x0 && x <= parkBlock.x1 && z >= parkBlock.z0 && z <= parkBlock.z1) {
    if (Math.abs(z - PARK_ACCESS.crossZ) <= PARK_ACCESS.crossHalfWidth) return .142;
    return x >= PARK_ACCESS.x0 && x <= PARK_ACCESS.x1 ? PARK_ACCESS.height : .11;
  }
  const platform = STATION_PLATFORM;
  if (x >= platform.x0 && x <= platform.x1 && z >= platform.z0 && z <= platform.z1) return platform.height;
  const ramp = STATION_RAMP;
  if (x >= ramp.x0 && x <= ramp.x1 && z > platform.z1 && z <= ramp.endZ) {
    return platform.height * (ramp.endZ - z) / (ramp.endZ - platform.z1);
  }
  return avenueWalkingHeight(x, z);
}
const RADIUS = .4;
const WALKER_RADIUS = .3;
const INTERACTION_DISTANCE = 2;
export const DELIVERY_SECONDS = 42;
export const SPRINT_RESERVE = 6;
export const CAR = Object.freeze({ halfLength: 2.15, halfWidth: .92, wheelRadius: .31 });
const shuttleAxleOffset = CAR.halfLength - CAR.halfWidth;
const shuttleBodyOffsets = [-shuttleAxleOffset, 0, shuttleAxleOffset];
const TRAFFIC_EDGE = 77;
const LOOKAHEAD = 7;
const QUEUE_SPACING = 2 * CAR.halfLength + .55;

export const CONTRACTS = Object.freeze([
  { title: 'Workshop delivery', start: { x: -66, z: 20 }, stops: [DEPOT, WORKSHOP], time: DELIVERY_SECONDS,
    instructions: 'Pick up at West Depot and deliver to East Workshop before time runs out.' },
  { title: 'Clinic relay', start: { x: 67, z: -43 }, stops: [WORKSHOP, CLINIC, DEPOT], time: 58,
    instructions: 'Pick up at East Workshop, stop at the District Clinic, then deliver to West Depot under one deadline.' },
  { title: 'Park service', start: { x: 26, z: -40 }, stops: [CLINIC, PARK, WORKSHOP], time: 33,
    instructions: 'Collect supplies at the clinic, stop between the park planters, then return the empty container to the workshop. Use the crossing on the way out.' },
  { title: 'Arcade dispatch', start: { x: -15, z: 30 }, startYaw: Math.PI / 2, stops: [ARCADE, PARK, DEPOT], time: 42,
    instructions: 'Collect the dispatch under the arcade, stop at the park, then take the covered passage back to West Depot.' },
  { title: 'Clinic glassware', start: { x: 47.5, z: 39 }, stops: [PARK, CLINIC], time: 29, fragile: true,
    instructions: 'Pick up the donated glassware at the park and deliver it to the clinic. Carry it at walking pace and use the central crossing.' },
  { title: 'Station dispatch', start: { x: 26, z: -53 }, stops: [STATION, CLINIC, PARK], time: 25,
    instructions: 'Collect the dispatch at North Station, check in at the clinic, then take the central crossing to the park before the deadline.' },
  { title: 'Northbound glassware', start: { x: 67, z: -39 }, stops: [WORKSHOP, STATION, CLINIC], time: 33, fragile: true, inspectionSeconds: 2,
    instructions: 'Collect the replacement glass at East Workshop. Stay at the North Station register until the glass passes inspection, then carry it to the clinic. Walk while carrying the glass.' },
  { title: 'Warehouse inventory', start: { x: -44, z: -53 }, stops: [WAREHOUSE, STATION, WORKSHOP], time: 32, shuttleLegs: Object.freeze([1]), inspectionSeconds: 1.25,
    instructions: 'Pick up at West Warehouse. Use Shuttle at the warehouse stop and choose Ride to North Station, or follow the walking route on the map. At the station, select Check in and stay by the register until inspection clears. Follow the Workshop marker along the northern street, then select Deliver at the Workshop entrance. The delivery limit is 32 seconds.' },
  { title: 'Cross-district supplies', start: { x: -66, z: 24 }, stops: [DEPOT, ARCADE, WAREHOUSE], time: 66, endurance: true,
    medalTimes: Object.freeze({ gold: 54, silver: 60 }),
    instructions: 'Collect supplies at West Depot, check in at the arcade and deliver to West Warehouse. Save some sprint stamina for the northern streets. Release sprint to recover while walking or standing.' },
  { title: 'Maintenance relay', start: { x: 26, z: -55 }, stops: [STATION, CLINIC, WORKSHOP], time: 26,
    shuttleLegs: Object.freeze([1, 2]),
    instructions: 'Collect the maintenance kit at North Station and have it signed at the clinic before taking it to East Workshop. Board the shuttle at either handoff or take the street on foot. The clock runs throughout the ride.' },
  { title: 'Community supply transfer', start: { x: 5, z: 54 }, stops: [SOUTH_PLAZA, PARK, CLINIC, STATION], time: 43,
    shuttleLegs: Object.freeze([3]), medalTimes: Object.freeze({ gold: 34, silver: 39 }),
    instructions: 'Collect the sealed supply kit at South Plaza. Approach the park from the south, check in at the park and clinic, then deliver to North Station. The clinic shuttle can carry your kit on the last leg.' },
  { title: 'Porcelain courier', start: { x: 5, z: 54 }, stops: [SOUTH_PLAZA, ARCADE, DEPOT], time: 44, cargoSprintLimit: 6, packingCargo: 'porcelain',
    medalTimes: Object.freeze({ gold: 37, silver: 40 }),
    instructions: 'Collect the porcelain at South Plaza. Take the passage to the arcade, then go around the depot block to deliver. Sprinting permanently wears the packing. Walk to preserve it and finish before the timer runs out.' },
  { title: 'Workshop service dispatch', start: { x: -44, z: -53 }, stops: [WAREHOUSE, WORKSHOP], time: 38,
    shuttleLegs: Object.freeze([1]), workshopService: true,
    instructions: 'Collect the service kit at West Warehouse. Walk or take the shuttle to East Workshop. Complete both panel checks in the covered service bay, then return to the entrance to hand over the kit. The timer pauses while the panel is open.' },
  { title: 'Overlook survey equipment', start: { x: 4.5, z: 30 }, stops: [ARCADE, SOUTH_PLAZA, SOUTH_OVERLOOK], time: 20,
    inspectionSeconds: 1.5, medalTimes: Object.freeze({ gold: 13, silver: 17 }),
    instructions: 'Pick up the survey kit at the arcade. Take the central passage to South Plaza and stay at the checkpoint while the kit is inspected. Go around the fountain, then through the opening between the planted beds to deliver at South Overlook.' },
  { title: 'Clinic instrument transfer', start: { x: DEPOT.x, z: DEPOT.z }, stops: [DEPOT, SOUTH_PLAZA, CLINIC], time: 42,
    fragile: true, cargo: 'instrument-case', inspectionSeconds: 1.5, shuttleLegs: Object.freeze([1, 2]),
    medalTimes: Object.freeze({ gold: 34, silver: 38 }),
    instructions: 'Collect the fragile instrument case at West Depot. Take the western shuttle to South Plaza and stay at the checkpoint for the case inspection. Transfer to the clinic shuttle and hand over the instruments. The delivery clock runs during both rides and the inspection.' },
  { title: 'Clinic calibration relay', start: { x: STATION.x, z: STATION.z }, stops: [STATION, WORKSHOP, CLINIC], time: 46,
    fragile: true, cargo: 'instrument-case', workshopService: true, shuttleLegs: Object.freeze([1, 2]),
    medalTimes: Object.freeze({ gold: 34, silver: 40 }),
    instructions: 'Collect the instrument case at North Station and ride to East Workshop. Complete both service checks in the covered bay, then check in at the workshop entrance to board the clinic shuttle. Hand over the calibrated instruments at the clinic.' },
  { title: 'District spares transfer', start: { x: WAREHOUSE.x, z: WAREHOUSE.z }, startYaw: Math.PI,
    stops: [WAREHOUSE, CLINIC, SOUTH_PLAZA, DEPOT], time: 62,
    cargoSprintLimit: 4, packingCargo: 'spares', inspectionSeconds: 2, shuttleLegs: Object.freeze([1, 2, 3]),
    medalTimes: Object.freeze({ gold: 50, silver: 56 }),
    instructions: 'Collect the packing-sensitive spares at West Warehouse. Ride to the clinic and stay with the crate while it is inspected. Transfer at South Plaza and take the west shuttle to the depot. Sprinting wears the packing, and the clock runs throughout the transfer.' },
  { title: 'Park sensor survey', start: { x: WAREHOUSE.x, z: WAREHOUSE.z }, startYaw: Math.PI,
    stops: [WAREHOUSE, STATION, CLINIC, PARK], time: 55, cargo: 'survey-case', shuttleLegs: Object.freeze([1, 2]),
    inspections: [0, 1.5, 2.5, 3], recordVersion: 2, medalTimes: Object.freeze({ gold: 46, silver: 51 }),
    instructions: 'Collect the survey sensors at West Warehouse. Register them at North Station and calibrate them at the clinic. Take the central crossing on foot, then stay at the park checkpoint until the outdoor sensor test finishes.' },
  { title: 'Park instrument recovery', start: { x: PARK.x, z: PARK.z }, startYaw: Math.PI,
    stops: [PARK, CLINIC, WORKSHOP, WAREHOUSE], time: 90, cargo: 'instrument-case', fragile: true,
    inspections: [0, 2], workshopService: true, shuttleLegs: Object.freeze([2, 3]),
    medalTimes: Object.freeze({ gold: 65, silver: 78 }),
    instructions: 'Collect the instruments at the park. Wait for traffic to yield at the central crossing, then walk to the clinic for inspection. Take the shuttle to East Workshop and service the instruments in the covered bay. Return to the workshop entrance for the West Warehouse shuttle and deliver the case.' },
  { title: 'Cold-chain audit', start: { x: CLINIC.x, z: CLINIC.z }, startYaw: Math.PI,
    stops: [CLINIC, STATION, WAREHOUSE], time: 52, fragile: true, cargo: 'instrument-case',
    inspections: [0, 3, 5], shuttleLegs: Object.freeze([1, 2]),
    instructions: 'Collect the sealed monitoring case at the clinic. Ride or walk to North Station and stay at the register for the three-second seal check. Transfer to West Warehouse and stay at the receiving checkpoint until the five-second temperature audit finishes. The case must travel at walking pace off the shuttle.' }
].map(({ inspectionSeconds, inspections = inspectionSeconds ? [0, inspectionSeconds] : [], ...route }) =>
  Object.freeze({ ...route, inspections: Object.freeze(inspections), start: Object.freeze(route.start), stops: Object.freeze(route.stops) })));

export function createDistrictRun(contract = 0) {
  const route = CONTRACTS[contract] ?? CONTRACTS[0];
  return {
    ...route.start, route, stop: 0, seconds: 0, mission: 'collect', stamina: SPRINT_RESERVE, cargoStress: 0,
    pedestrians: [
      { x: -8.4, z: 28.35, direction: 1, distance: 0, pace: 1.32, axis: 'x', min: -10, max: 19 },
      { x: 15.6, z: 31.75, direction: -1, distance: 0, pace: 1.53, axis: 'x', min: -10, max: 19 },
      { x: 27.05, z: -12.8, direction: 1, distance: 0, pace: 1.41, axis: 'z', min: -12.8, max: 12.8 },
      { x: 22, z: -61.5, direction: 1, distance: 0, pace: .94, axis: 'x', min: 20.9, max: 23.8 },
      { x: 63.8, z: -38.83, yaw: .95, direction: 1, distance: 0, pace: 0, axis: 'x', min: 63.8, max: 63.8, lookTowardPlayer: true },
      { x: 27.05, z: -57.3, direction: 1, distance: 0, pace: 1.26, axis: 'z', min: -57.3, max: -45.5 },
      { x: PARK.x + 1.5, z: 24, direction: 1, distance: 0, pace: 1.14, axis: 'z', min: 22, max: 38 },
      { x: (WEST_CORRIDOR_WALK.x0 + WEST_CORRIDOR_WALK.x1) / 2, z: 47, direction: -1, distance: 0, pace: 1.38, axis: 'z', min: 40, max: 51 }
    ],
    traffic: [
      { x: -58, z: -4.2, direction: 1, speed: 8 },
      { x: 13, z: -4.2, direction: 1, speed: 8 },
      { x: 57, z: 4.2, direction: -1, speed: 8 },
      { x: -13, z: 4.2, direction: -1, speed: 8 },
      { x: -29, z: NORTH_CROSSING.laneZ, direction: 1, speed: 8 }
    ].map(car => ({ ...car, braking: false, wheelAngle: 0 }))
  };
}

export function districtTarget(run) {
  if (run.mission === 'roam') return undefined;
  const stop = run.route.stops[run.stop];
  if (run.mission === 'deliver' && stop === WORKSHOP && run.route.workshopService && run.servicePanel?.step !== 2) return WORKSHOP_SERVICE_POINT;
  return stop;
}

export function exploreDistrict(run) {
  run.mission = 'roam';
  run.inspection = 0;
}

export function nearbyLandmark(run) {
  return run.mission === 'roam' ? districtLandmarkAt(run) : undefined;
}

export function districtLandmarkAt(position) {
  return LANDMARKS.find(({ x, z }) => Math.hypot(position.x - x, position.z - z) <= INTERACTION_DISTANCE);
}

const northJunction = { x: 26, z: -54 };
const eastJunction = { x: 67, z: -54 };
const westJunction = { x: -44, z: -54 };
const southJunction = { x: 26, z: SOUTH_PLAZA.z };
const depotJunction = { x: DEPOT.x, z: SOUTH_PLAZA.z };
export const SHUTTLE_ROUTES = Object.freeze([
  [STATION, northJunction, eastJunction, WORKSHOP],
  [STATION, northJunction, CLINIC],
  [WORKSHOP, eastJunction, northJunction, CLINIC],
  [WAREHOUSE, westJunction, northJunction, STATION],
  [WAREHOUSE, westJunction, northJunction, CLINIC],
  [WAREHOUSE, westJunction, northJunction, eastJunction, WORKSHOP],
  [CLINIC, southJunction, SOUTH_PLAZA],
  [DEPOT, depotJunction, SOUTH_PLAZA]
].map(Object.freeze));
export const SHUTTLE_STOPS = Object.freeze([...new Set(SHUTTLE_ROUTES.flatMap(route => [route[0], route.at(-1)]))]);

export function districtShuttleRoutes(run) {
  const carrying = run.mission === 'deliver' && run.route.shuttleLegs?.includes(run.stop);
  const origin = carrying ? run.route.stops[run.stop - 1] : undefined;
  const { wall, bench } = WEST_DEPOT_SHELTER;
  const atDepotShelter = run.mission === 'roam' &&
    run.x >= bench.x1 + RADIUS && run.x <= WEST_CORRIDOR_WALK.x1 &&
    run.z >= wall.z0 && run.z <= wall.z1;
  const stop = atDepotShelter ? DEPOT
    : origin && Math.hypot(run.x - origin.x, run.z - origin.z) <= INTERACTION_DISTANCE ? origin : nearbyLandmark(run);
  if (!stop) return [];
  const destination = carrying ? run.route.stops[run.stop] : undefined;
  const rides = [];
  for (const route of SHUTTLE_ROUTES) {
    const first = route[0], last = route.at(-1);
    if (first === stop && (!carrying || last === destination)) {
      rides.push(route.slice(atDepotShelter ? 0 : 1));
    } else if (last === stop && (!carrying || first === destination)) {
      rides.push(route.slice(0, atDepotShelter ? route.length : -1).reverse());
    }
  }
  return rides;
}

export function districtShuttleClearance(run, next, distance) {
  const length = Math.hypot(next.x - run.x, next.z - run.z);
  if (!length) return distance;
  const passengerClearance = 1.05;
  const directionX = (next.x - run.x) / length;
  const directionZ = (next.z - run.z) / length;
  let clear = distance;
  function checkEnvelope(x, z, forecastX, forecastZ, envelopeX, envelopeZ) {
    const bounds = [
      [run.x, directionX, Math.min(x, forecastX) - envelopeX, Math.max(x, forecastX) + envelopeX],
      [run.z, directionZ, Math.min(z, forecastZ) - envelopeZ, Math.max(z, forecastZ) + envelopeZ]
    ];
    let entry = -Infinity, exit = Infinity;
    for (const [origin, direction, min, max] of bounds) {
      if (!direction) {
        if (origin < min || origin > max) exit = -Infinity;
        continue;
      }
      const first = (min - origin) / direction, second = (max - origin) / direction;
      entry = Math.max(entry, Math.min(first, second));
      exit = Math.min(exit, Math.max(first, second));
    }
    if (exit >= Math.max(0, entry) && entry < length) clear = Math.min(clear, Math.max(0, entry - .03));
  }
  for (const car of run.traffic) {
    checkEnvelope(car.x, car.z, car.x + car.direction * car.speed * .3, car.z,
      CAR.halfLength + passengerClearance, CAR.halfWidth + passengerClearance);
  }
  for (const person of run.pedestrians) {
    const advance = person.direction * person.pace * .3;
    // The shuttle needs more room in front than beside its narrow body.
    checkEnvelope(person.x, person.z, person.x + (person.axis === 'x' ? advance : 0),
      person.z + (person.axis === 'z' ? advance : 0),
      WALKER_RADIUS + .7 + .55 * Math.abs(directionX),
      WALKER_RADIUS + .7 + .55 * Math.abs(directionZ));
  }
  return clear;
}

export function nearbyContracts(run, unlocked) {
  const landmark = nearbyLandmark(run);
  return landmark ? CONTRACTS.flatMap((route, index) =>
    index <= unlocked && route.stops[0] === landmark ? [index] : []) : [];
}

export function acceptDistrictContract(run, contract) {
  const route = CONTRACTS[contract];
  if (!['roam', 'delivered'].includes(run.mission) || !Number.isInteger(contract) || !route) return false;
  Object.assign(run, { route, stop: 0, seconds: 0, mission: 'collect', waypoint: undefined, stamina: SPRINT_RESERVE, cargoStress: 0, servicePanel: undefined });
  return true;
}

function walkable(x, z, radius = RADIUS) {
  if (Math.abs(x) > DISTRICT.halfWidth - radius || Math.abs(z) > DISTRICT.halfLength - radius) return false;
  for (const bed of PARK_BEDS) {
    if ((x - bed.x) ** 2 + (z - bed.z) ** 2 < (bed.radius + radius) ** 2) return false;
  }
  if ((x - PLAZA_FOUNTAIN.x) ** 2 + (z - PLAZA_FOUNTAIN.z) ** 2 < (PLAZA_FOUNTAIN.radius + radius) ** 2) return false;
  const radiusSquared = radius * radius;
  for (const block of districtSolids) {
    const dx = Math.max(block.x0 - x, x - block.x1, 0);
    const dz = Math.max(block.z0 - z, z - block.z1, 0);
    if (dx * dx + dz * dz < radiusSquared) return false;
  }
  return true;
}

export function districtShuttleExit(run, yaw) {
  for (const offset of [Math.PI / 2, -Math.PI / 2, 0, Math.PI]) {
    const distance = Math.abs(Math.sin(offset)) > .5 ? 1.6 : 2.75;
    const x = run.x + Math.sin(yaw + offset) * distance;
    const z = run.z + Math.cos(yaw + offset) * distance;
    if (openAt(x, z, run)) return { x, z };
  }
}

export function validParkedShuttle(parked) {
  return parked && [parked.x, parked.z, parked.yaw].every(Number.isFinite) && walkable(parked.x, parked.z);
}

export function validDrivingPose(pose) {
  if (!validParkedShuttle(pose)) return false;
  const alongX = Math.sin(pose.yaw), alongZ = Math.cos(pose.yaw);
  return shuttleBodyOffsets.every(offset =>
    walkable(pose.x + alongX * offset, pose.z + alongZ * offset, CAR.halfWidth));
}

export function districtFollowDistance(x, z, yaw, limit = 3.2) {
  const behindX = -Math.sin(yaw), behindZ = -Math.cos(yaw);
  for (let distance = .3; distance < limit; distance += .15) {
    if (!walkable(x + behindX * distance, z + behindZ * distance, .2)) return Math.max(0, distance - .15);
  }
  return limit;
}

export function driveDistrictVehicle(run, heading, throttle, steering, brake, seconds) {
  // Held input cannot steer the shuttle through an entire browser stall.
  const elapsed = Math.min(.25, Math.max(0, seconds));
  if (!elapsed) return heading;
  const steps = Math.ceil(elapsed / .025);
  const step = elapsed / steps;
  const radius = CAR.halfWidth;
  const radiusSquared = radius ** 2;
  const pedestrianClearanceSquared = (radius + WALKER_RADIUS) ** 2;
  run.shuttleBraking = Boolean(brake);
  for (let index = 0; index < steps; index++) {
    moveInDistrict(run, { x: 0, z: 0 }, step, heading);
    const grass = districtSurface(run.x, run.z) === 'grass';
    const grip = grass ? .65 : 1;
    const braking = brake || throttle * run.shuttleSpeed < 0;
    run.shuttleBraking ||= braking;
    const targetSpeed = braking ? 0 : throttle * (throttle < 0 ? 3 : grass ? 5 : 10);
    const acceleration = (braking ? 8 : throttle ? 3.4 : 2.2) * grip;
    run.shuttleSpeed += Math.max(-acceleration * step, Math.min(acceleration * step, targetSpeed - run.shuttleSpeed));
    const distance = run.shuttleSpeed * step;
    const nextHeading = heading - steering * Math.max(-1, Math.min(1, run.shuttleSpeed / 3)) * 1.45 * grip * step;
    const alongX = Math.sin(nextHeading), alongZ = Math.cos(nextHeading);
    const x = run.x + alongX * distance, z = run.z + alongZ * distance;
    // Overlapping front, centre and rear circles follow the visible body.
    let obstruction;
    for (const offset of shuttleBodyOffsets) {
      const bodyX = x + alongX * offset, bodyZ = z + alongZ * offset;
      if (!walkable(bodyX, bodyZ, radius)) obstruction = 'Obstacle';
      else if (run.pedestrians.some(person => (person.x - bodyX) ** 2 + (person.z - bodyZ) ** 2 < pedestrianClearanceSquared)) {
        obstruction = 'Pedestrian';
      } else if (run.traffic.some(car => overlapsVehicle(car.x - bodyX, car.z - bodyZ, radiusSquared))) {
        obstruction = 'Traffic';
      }
      if (obstruction) break;
    }
    run.shuttleObstruction = distance ? obstruction : undefined;
    if (obstruction) {
      run.shuttleBraking = true;
      run.shuttleSpeed = 0;
    }
    else {
      Object.assign(run, { x, z });
      heading = nextHeading;
    }
  }
  run.shuttleSteering = steering;
  return heading;
}

export function advanceDistrictDrive(trial, run, elapsed) {
  if (trial.result) return;
  const route = trial.route ?? CLINIC_DRIVE;
  trial.seconds += elapsed;
  if (trial.seconds >= route.time) {
    trial.result = 'expired';
    return;
  }
  const stop = route.stops[trial.stop];
  if (Math.hypot(run.x - stop.x, run.z - stop.z) > stop.radius) return;
  if (trial.stop < route.stops.length - 1) trial.stop++;
  else if (Math.abs(run.shuttleSpeed) < .3) trial.result = 'complete';
}

export function districtDrivingTarget(run) {
  const trial = run.drivingTrial;
  return trial && !trial.result ? (trial.route ?? CLINIC_DRIVE).stops[trial.stop] : run.waypoint;
}

export function restoreDistrictRoam(run, checkpoint) {
  if (!checkpoint || ![checkpoint.x, checkpoint.z, checkpoint.yaw].every(Number.isFinite) ||
      !walkable(checkpoint.x, checkpoint.z)) return false;
  run.x = checkpoint.x;
  run.z = checkpoint.z;
  run.waypoint = LANDMARKS.find(marker => marker.name === checkpoint.waypoint);
  exploreDistrict(run);
  return true;
}

export function restoreDistrictContract(run, checkpoint) {
  if (!checkpoint || ![checkpoint.x, checkpoint.z, checkpoint.yaw, checkpoint.seconds].every(Number.isFinite) ||
      !walkable(checkpoint.x, checkpoint.z) || !Number.isInteger(checkpoint.stop) ||
      checkpoint.stop < 0 || checkpoint.stop >= run.route.stops.length ||
      checkpoint.seconds < 0 || checkpoint.seconds >= run.route.time ||
      (checkpoint.stop === 0 && checkpoint.seconds !== 0)) return false;
  const inspectionStop = run.route.stops[checkpoint.stop];
  const inspectionSeconds = run.route.inspections[checkpoint.stop];
  const serviceStop = run.route.workshopService ? run.route.stops.indexOf(WORKSHOP) : -1;
  const servicePanel = serviceStop >= 0 && checkpoint.stop >= serviceStop
    ? restoreWorkshopPanel(checkpoint.servicePanel) : undefined;
  if (servicePanel && checkpoint.stop > serviceStop && servicePanel.step !== 2) return false;
  const inspection = inspectionSeconds &&
    Number.isFinite(checkpoint.inspection) && checkpoint.inspection > 0 &&
    checkpoint.inspection <= inspectionSeconds &&
    Math.hypot(checkpoint.x - inspectionStop.x, checkpoint.z - inspectionStop.z) <= INTERACTION_DISTANCE
    ? checkpoint.inspection : 0;
  Object.assign(run, {
    x: checkpoint.x, z: checkpoint.z, stop: checkpoint.stop, seconds: checkpoint.seconds,
    mission: checkpoint.stop === 0 ? 'collect' : 'deliver',
    inspection,
    servicePanel,
    cargoStress: Number.isFinite(checkpoint.cargoStress) && checkpoint.cargoStress >= 0 &&
      checkpoint.cargoStress < run.route.cargoSprintLimit ? checkpoint.cargoStress : 0,
    stamina: Number.isFinite(checkpoint.stamina) ? Math.max(0, Math.min(SPRINT_RESERVE, checkpoint.stamina)) : SPRINT_RESERVE
  });
  return true;
}

function overlapsVehicle(along, across, radiusSquared) {
  const dx = Math.max(0, Math.abs(along) - CAR.halfLength);
  const dz = Math.max(0, Math.abs(across) - CAR.halfWidth);
  return dx * dx + dz * dz < radiusSquared;
}

function parkedShuttleOccupies(parkedShuttle, x, z, radius) {
  if (!parkedShuttle) return false;
  const dx = x - parkedShuttle.x, dz = z - parkedShuttle.z;
  const axisX = Math.sin(parkedShuttle.yaw), axisZ = Math.cos(parkedShuttle.yaw);
  return overlapsVehicle(dx * axisX + dz * axisZ, dx * axisZ - dz * axisX, radius ** 2);
}

function openAt(x, z, { traffic, pedestrians, parkedShuttle }) {
  return walkable(x, z)
    && !parkedShuttleOccupies(parkedShuttle, x, z, RADIUS)
    && !traffic.some(car => overlapsVehicle(car.x - x, car.z - z, RADIUS ** 2))
    && !pedestrians.some(person => Math.hypot(person.x - x, person.z - z) < RADIUS + WALKER_RADIUS);
}

// Walking routes sample fixed obstacles on integer and half-metre points.
// Keep dynamic traffic checks in movement, where the positions are current.
const routeGridWidth = DISTRICT.halfWidth * 4 + 1;
const routeGrid = new Uint8Array(routeGridWidth * (DISTRICT.halfLength * 4 + 1));

function routeGridIndex(x, z) {
  return (z + DISTRICT.halfLength) * 2 * routeGridWidth + (x + DISTRICT.halfWidth) * 2;
}

function routeGridWalkable(x, z) {
  const index = routeGridIndex(x, z);
  if (!routeGrid[index]) routeGrid[index] = walkable(x, z) ? 1 : 2;
  return routeGrid[index] === 1;
}

export function districtWalkSegmentClear(start, destination) {
  const dx = destination.x - start.x, dz = destination.z - start.z;
  const samples = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .15));
  for (let index = 1; index <= samples; index++) {
    if (!walkable(start.x + dx * index / samples, start.z + dz * index / samples)) return false;
  }
  return true;
}

export function canAdvanceDistrictWalkingCue(position, from, cue, next) {
  const dx = position.x - cue.x, dz = position.z - cue.z;
  const passed = dx * (cue.x - from.x) + dz * (cue.z - from.z) > 0;
  return (passed || dx * dx + dz * dz <= .25) && districtWalkSegmentClear(position, next);
}

export function districtWalkingRoute(start, destination) {
  const lowZ = Math.min(start.z, destination.z), highZ = Math.max(start.z, destination.z);
  const avoidsAvenue = lowZ >= AVENUE_WALK.roadEdge || highZ <= -AVENUE_WALK.roadEdge;
  const avoidsNorthLane = highZ < NORTH_CROSSING.z0 || lowZ > NORTH_CROSSING.z1;
  if ((avoidsAvenue && avoidsNorthLane || Math.hypot(destination.x - start.x, destination.z - start.z) <= 2) &&
      districtWalkSegmentClear(start, destination)) return [start, destination];
  // The offset between the fountain and the planted border needs a
  // finer grid to represent the walkable turn into the terrace.
  const terraceRoute = [start, destination].some(({ x, z }) =>
    x >= OVERLOOK_PAVING.x0 && x <= OVERLOOK_PAVING.x1 &&
    z >= OVERLOOK_PAVING.z0 && z <= OVERLOOK_PAVING.z1);
  const step = terraceRoute ? 1 : 2;
  const gridPoint = ({ x, z }) => {
    const baseX = Math.round(x / step) * step, baseZ = Math.round(z / step) * step;
    const candidates = [];
    for (const dx of [-step, 0, step]) for (const dz of [-step, 0, step]) {
      const point = { x: baseX + dx, z: baseZ + dz };
      if ([.25, .5, .75, 1].every(t => walkable(x + (point.x - x) * t, z + (point.z - z) * t))) candidates.push(point);
    }
    return candidates.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  };
  const origin = gridPoint(start), goal = gridPoint(destination);
  if (!origin || !goal) return [];
  const estimate = (x, z) => Math.abs(goal.x - x) + Math.abs(goal.z - z);
  const frontier = [];
  const originScore = estimate(origin.x, origin.z);
  frontier[originScore] = [{ ...origin, cost: 0 }];
  const costs = new Map([[routeGridIndex(origin.x, origin.z), 0]]);
  const visited = new Set();
  const goalKey = routeGridIndex(goal.x, goal.z);
  // Grid costs are integers and the consistent heuristic never decreases
  // along an edge, so each score bucket can be processed in order.
  for (let score = originScore; score < frontier.length; score += step) {
    const bucket = frontier[score];
    if (!bucket) continue;
    for (const current of bucket) {
      const selected = routeGridIndex(current.x, current.z);
      if (visited.has(selected) || costs.get(selected) !== current.cost) continue;
      if (selected === goalKey) {
        const route = [destination];
        for (let node = current; node; node = node.previous) route.push({ x: node.x, z: node.z });
        return [...route, start].reverse();
      }
      visited.add(selected);
      for (const [dx, dz] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
        const x = current.x + dx, z = current.z + dz, id = routeGridIndex(x, z);
        if (visited.has(id) || !routeGridWalkable(x, z) || !routeGridWalkable(x - dx / 2, z - dz / 2)) continue;
        const outsideAvenueCrossing = Math.abs(z) < AVENUE_WALK.roadEdge &&
          CROSSINGS.every(crossing => Math.abs(crossing - x) > AVENUE_WALK.rampHalfWidth);
        const crossesNorthLane = Math.min(current.z, z) <= NORTH_CROSSING.laneZ &&
          Math.max(current.z, z) >= NORTH_CROSSING.laneZ;
        const outsideNorthCrossing = crossesNorthLane &&
          Math.abs(NORTH_CROSSING.x - x) > AVENUE_WALK.rampHalfWidth;
        const cost = current.cost + (outsideAvenueCrossing || outsideNorthCrossing ? step * 4 : step);
        if (cost >= (costs.get(id) ?? Infinity)) continue;
        costs.set(id, cost);
        const nextScore = cost + estimate(x, z);
        (frontier[nextScore] ??= []).push({ x, z, cost, previous: current });
      }
    }
    frontier[score] = undefined;
  }
  return [];
}

function stepPedestrians(run, seconds, shuttleHeading) {
  const inShuttle = run.riding && Number.isFinite(shuttleHeading);
  const alongX = inShuttle ? Math.sin(shuttleHeading) : 0;
  const alongZ = inShuttle ? Math.cos(shuttleHeading) : 0;
  for (const person of run.pedestrians) {
    const { axis } = person;
    const next = person[axis] + person.direction * person.pace * seconds;
    const x = axis === 'x' ? next : person.x, z = axis === 'z' ? next : person.z;
    const vehicleInPath = axis === 'z' && run.traffic.some(car =>
      overlapsVehicle(car.x - x, car.z - z, WALKER_RADIUS ** 2));
    const playerInPath = inShuttle ? shuttleBodyOffsets.some(offset =>
      Math.hypot(x - run.x - alongX * offset, z - run.z - alongZ * offset) < CAR.halfWidth + WALKER_RADIUS)
      : Math.hypot(x - run.x, z - run.z) < RADIUS + WALKER_RADIUS;
    person.walking = !vehicleInPath && !parkedShuttleOccupies(run.parkedShuttle, x, z, WALKER_RADIUS) &&
      !playerInPath;
    if (!person.walking) continue;
    const position = Math.max(person.min, Math.min(person.max, next));
    person.distance += Math.abs(position - person[axis]);
    person[axis] = position;
    if (position !== next) person.direction *= -1;
  }
}

export function activeCrossing(run) {
  return Math.abs(run.z) <= 10.5
    ? CROSSINGS.find(x => Math.abs(x - run.x) <= AVENUE_WALK.rampHalfWidth)
    : undefined;
}

function stepTraffic(run, seconds, shuttleHeading) {
  const people = run.riding ? run.pedestrians : [run, ...run.pedestrians];
  const priorityCrossings = people.map(activeCrossing).filter(x => x !== undefined);
  const north = NORTH_CROSSING;
  const northWaiting = people.some(person =>
    Math.abs(person.x - north.x) <= AVENUE_WALK.rampHalfWidth &&
    person.z >= north.z0 - .6 && person.z <= north.z1 + .6);
  const shuttle = run.driving ? run : run.parkedShuttle;
  const heading = run.driving ? shuttleHeading : shuttle?.yaw;
  const shuttleHalfAcross = Number.isFinite(heading)
    ? CAR.halfWidth + shuttleAxleOffset * Math.abs(Math.cos(heading)) : CAR.halfLength;
  const trafficTargets = run.traffic.map(car => {
    const laneCrossings = car.z === north.laneZ ? (northWaiting ? [north.x] : []) : priorityCrossings;
    let nearest = Infinity;
    let leaderSpeed = 8;
    for (const other of run.traffic) {
      if (other === car || other.z !== car.z) continue;
      const gap = ((other.x - car.x) * car.direction + 2 * TRAFFIC_EDGE) % (2 * TRAFFIC_EDGE);
      if (gap < nearest) {
        nearest = gap;
        leaderSpeed = other.speed;
      }
    }
    if (shuttle && Math.abs(car.z - shuttle.z) < shuttleHalfAcross + CAR.halfWidth) {
      const shuttleGap = (shuttle.x - car.x) * car.direction;
      if (shuttleGap >= 0 && shuttleGap < nearest) {
        nearest = shuttleGap;
        leaderSpeed = 0;
      }
    }
    const yielding = people.some(person => {
      const ahead = (person.x - car.x) * car.direction;
      const radius = person === run ? RADIUS : WALKER_RADIUS;
      return Math.abs(car.z - person.z) < CAR.halfWidth + radius && ahead > 0 && ahead < LOOKAHEAD;
    }) || laneCrossings.some(x => {
      const ahead = (x - car.x) * car.direction;
      return ahead > CAR.halfLength + AVENUE_WALK.rampHalfWidth && ahead < 10;
    });
    const clearance = Math.max(0, nearest - QUEUE_SPACING);
    const speed = yielding ? 0 : nearest < LOOKAHEAD
      ? leaderSpeed * clearance / (LOOKAHEAD - QUEUE_SPACING) : 8;
    car.braking = yielding || speed < car.speed || (speed === 0 && nearest < LOOKAHEAD);
    return { speed, clearance };
  });
  for (const [index, car] of run.traffic.entries()) {
    const { speed, clearance } = trafficTargets[index];
    car.speed += Math.max(-10 * seconds, Math.min(2.6 * seconds, speed - car.speed));
    const travel = Math.min(car.speed * seconds, clearance);
    car.speed = travel / seconds;
    car.x += travel * car.direction;
    car.wheelAngle = (car.wheelAngle - travel / CAR.wheelRadius) % (2 * Math.PI);
    if (Math.abs(car.x) > TRAFFIC_EDGE) car.x -= 2 * TRAFFIC_EDGE * car.direction;
  }
}

export function districtCanSprint(run) {
  return run.mission !== 'deliver' || !run.route.fragile;
}

export function moveInDistrict(run, direction, seconds, shuttleHeading) {
  if (!Number.isFinite(seconds) || seconds <= 0) return;
  const { x, z, sprint } = direction;
  if (![x, z].every(Number.isFinite)) return;
  const length = Math.max(1, Math.hypot(x, z));
  const frameTime = Math.min(seconds, .25);
  const steps = Math.ceil(frameTime / .02);
  let sprintTime = sprint && districtCanSprint(run) ? frameTime : 0;
  const endurance = run.mission === 'deliver' && run.route.endurance;
  if (endurance) {
    if (sprintTime && (x || z)) {
      sprintTime = Math.min(sprintTime, run.stamina);
    } else if (!sprint) {
      run.stamina = Math.min(SPRINT_RESERVE, run.stamina + frameTime * .7);
    }
  }
  const distance = (3.5 * frameTime + 2.5 * sprintTime) / steps;
  const trackPacking = run.mission === 'deliver' && run.route.cargoSprintLimit && sprintTime;
  const trackStamina = endurance && sprintTime && (x || z);
  let sprintDistance = 0;
  for (let step = 0; step < steps; step++) {
    if (!run.riding) {
      const previousX = run.x, previousZ = run.z;
      const nextX = previousX + x / length * distance;
      const nextZ = previousZ + z / length * distance;
      if (openAt(nextX, run.z, run)) run.x = nextX;
      if (openAt(run.x, nextZ, run)) run.z = nextZ;
      if (trackPacking || trackStamina) sprintDistance += Math.hypot(run.x - previousX, run.z - previousZ);
    }
    stepTraffic(run, frameTime / steps, shuttleHeading);
    stepPedestrians(run, frameTime / steps, shuttleHeading);
  }
  if (trackStamina) {
    const intendedDistance = distance * steps * Math.hypot(x, z) / length;
    const used = sprintTime * Math.min(1, sprintDistance / intendedDistance);
    run.stamina = Math.max(0, run.stamina - used);
  }
  if (run.mission === 'deliver') {
    const timeLeft = run.route.time - run.seconds;
    const finalInspection = run.stop === run.route.stops.length - 1 && run.inspection > 0;
    const inspectionFinishes = finalInspection && run.inspection <= seconds && run.inspection < timeLeft &&
      Math.hypot(run.x - districtTarget(run).x, run.z - districtTarget(run).z) <= INTERACTION_DISTANCE;
    const elapsed = inspectionFinishes ? run.inspection : seconds;
    run.seconds = Math.min(run.route.time, run.seconds + elapsed);
    if (trackPacking && sprintDistance) {
      run.cargoStress += sprintTime * Math.min(1, sprintDistance / (distance * steps));
      if (run.cargoStress + 1e-8 >= run.route.cargoSprintLimit) {
        run.mission = 'cargo-damaged';
        return;
      }
    }
    if (run.seconds >= run.route.time) {
      run.mission = 'expired';
      run.inspection = 0;
    } else if (run.inspection) {
      const target = districtTarget(run);
      if (Math.hypot(run.x - target.x, run.z - target.z) > INTERACTION_DISTANCE) run.inspection = 0;
      else {
        run.inspection = Math.max(0, run.inspection - seconds);
        if (!run.inspection) {
          if (run.stop === run.route.stops.length - 1) run.mission = 'delivered';
          else run.stop++;
        }
      }
    }
  }
}

export function districtDeliveryAction(run) {
  if (run.inspection) return false;
  if (run.mission !== 'collect' && run.mission !== 'deliver') return false;
  const target = districtTarget(run);
  if (Math.hypot(run.x - target.x, run.z - target.z) > INTERACTION_DISTANCE) return false;
  if (run.mission === 'collect') return 'Pick up';
  if (target === WORKSHOP_SERVICE_POINT) return insideWorkshopBay(run) && 'Service panel';
  return run.stop === run.route.stops.length - 1 ? 'Deliver' : 'Check in';
}

export function interactInDistrict(run) {
  const action = districtDeliveryAction(run);
  if (!action || action === 'Service panel') return false;
  const inspectionSeconds = run.route.inspections[run.stop];
  if ((action === 'Check in' || action === 'Deliver') && inspectionSeconds) {
    run.inspection = inspectionSeconds;
    return true;
  }
  if (action === 'Deliver') run.mission = 'delivered';
  else {
    run.stop++;
    run.mission = 'deliver';
  }
  return true;
}
