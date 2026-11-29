# APEX STRATEGY

A ten-lap race-engineering strategy game. Manage three HB Racing drivers against three fictional rival drivers. Before each lap choose a tyre compound, fuel target, and aggression level for each teammate. The simulation accounts for driver skill/consistency, tyre grip and wear, fuel mass/consumption, pit-lane time, weather, safety cars, incidents, and repair stops. Lap times and the classification are calculated from the race state; there are no fixed winners.

## Run

Open `index.html` in a modern browser, or serve the repository root with `python -m http.server 8000` and open `/game16/`.

## Controls and objective

Set all three team strategies, then select Start Race / Run Lap. A tyre change or adding fuel after lap one costs 18 seconds. Higher aggression improves pace but raises the risk of incidents. Complete ten laps. HB Racing wins if one of its drivers is first; otherwise the leading fictional rival wins. Choose New Race to begin another seeded race.

The 3D circuit shows a classification snapshot after each lap. Help offers
the timing chart, an optional reconstruction from recorded lap times, and an
actual render-size readout. The chart remains playable when WebGL 2 is
unavailable or the graphics context is lost.

## Test

Run `node --test test.js` in this folder. Tests cover setup effects, pit costs, deterministic weather/events, score ordering, and the complete ten-lap finish.

Windows Chrome browser checks verified an actual 390 × 844 portrait drawing
buffer and 3840 × 2160 in 4K mode, each with zero WebGL errors. The tests also
completed ten laps, switched the chart, replayed a lap and verified the no-WebGL
fallback.

On 2026-11-29, a headless Chrome 158.0.8127.37 run on Windows used ANGLE
Direct3D 11 with the Intel Arc 140T (device 0x00007D51). At a 1440 × 900
viewport, the 2.8-second lap-one replay recorded these animation callbacks:

| Drawing buffer | Callbacks | Median interval | 95th percentile | WebGL error |
| --- | ---: | ---: | ---: | ---: |
| 1440 × 900 | 331 | 8.30 ms | 8.50 ms | 0 |
| 3840 × 2160 | 298 | 8.30 ms | 16.70 ms | 0 |

The intervals describe browser scheduling during one short replay at each
size. Sustained rendering performance and visual production acceptance
remain open.

## Content and scope

Teams, drivers, circuit and race outcomes are fictional. This is a strategy simulation, not real-world motorsport data or a licensed racing title. No external art or data is used.
