# World Football player art

## Human head mesh

`player-head.json` is a development asset derived from the MakeHuman
community base mesh at revision `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`.
The [source OBJ](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj)
has SHA-256 `8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c`.
The [bundled-asset licensing section](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md#c-the-license-for-the-bundled-assets)
identifies the mesh as CC0 1.0 Universal.

The derivative includes only body polygons whose vertices are at or above
source Y 6.45. It excludes rig helpers, clothing helpers, textures and the
rest of the body. Faces are fan-triangulated and reindexed in first-use order.
Positions use scale 0.115, with the cutoff as the Y origin and the midpoint
of the extracted Z bounds as the Z origin. The resulting asset has 3,926
vertices and 7,748 triangles.

The mesh is a generic character base without a real player likeness.
The development renderer uses one shared geometry for the players,
including substitutes. Skin color varies through the existing materials.
A Windows Chrome smoke test booted the normal game, started a match, and
inspected a close frame from the same match scene. It confirmed that all
22 active players have the mesh and share one geometry with zero WebGL
errors. The eye positions are fitted from the upstream eye joint centers.
The eye geometry and colors are original. The short-hair layer reuses
the top surface of the head with a small normal offset. A separate
international-match close-up verified both additions with zero WebGL
errors. Full body modeling, animation quality and sustained hardware
performance remain open.

The original kit uses shared shaped geometry for shirts, sleeves, collars,
waists, cuffs and boots. An international sprint frame in Chrome confirmed
that all 22 players use the shared shirt geometry and rendered with zero
WebGL errors. The current rig still needs anatomical limb detail and
ground-contact refinement.

The limb update replaces straight cylinders with shared shaped geometry
for thighs, socks, upper arms and forearms. Each elbow has an independent
joint for standing, sprinting, throw-ins and goalkeeper reach poses.
The pose and rules suites passed 24 tests. A close WebGL frame of an
international sprint pose was inspected in Windows Chrome with no GL error.

## Native 16K render probe

On 2026-11-29, Windows Chrome 158.0.8127.37 on Intel Arc 140T
(device 0x00007D51, ANGLE Direct3D 11) rendered the actual international
match scene at revision `fe41b1b5c4330dbf0d4af5f25e5a142a9e43fce1`.
The test set the canvas attributes to 15,360 × 8,640 before creating
a single-sample WebGL 2 context, then attached the game renderer.
All 18 active match steps reported the exact drawing buffer, zero WebGL
errors and no context loss. A scaled frame capture was visually inspected.
The initial frame showed banding on the turf. A follow-up at the same
resolution replaced the overlapping shadow-casting strips with one
shadow-receiving mesh. The inspected frame showed smooth mowing stripes,
retained player shadows and zero GL errors. The sidelines, halfway line
and box markings now use 12 cm-wide world-space strips. A follow-up
16K capture confirmed clearer boundary and penalty-area markings, with
some distant line segments still subject to downsampling at preview size.

Each sample included the simulation step, scene update, render and
synchronous center-pixel readback. The first took 241.7 ms, the
second took 64.2 ms, and the remaining 16 took 46.4–52.4 ms.
These are diagnostic samples on one setup.

The development Graphics menu now offers **Try native 16K** between
matches. It reloads the current fixture and level, allocates the 16K
canvas before creating the context and labels 16K only when the exact
buffer is present. On the same Chrome and Intel Arc 140T setup, the normal
menu entered 15,360 × 8,640, preserved the international fixture and
retained the exact buffer after kickoff. Returning to standard rendering
allowed the 3,840 × 2,160 option again.

A follow-up sampled 20 seconds after kickoff per mode in fresh Chrome
pages, on the same Windows GPU and browser. The revision was
`0f541cd604a98224e85cb623d7169c1121899e1f`. The viewport was 960 × 600
and the fixture was international. The game clock advanced from 01:59
to 01:39 in both samples.

| Actual drawing buffer | Animation callbacks | Median interval | 95th percentile | Worst interval |
| --- | ---: | ---: | ---: | ---: |
| 3840 × 2160 | 1,767 | 10.0 ms | 20.0 ms | 488.0 ms |
| 15360 × 8640 | 287 | 50.6 ms | 198.7 ms | 297.1 ms |

Both retained their exact buffers with zero GL errors or context loss.
Callbacks measure browser frame pacing, with no synchronous pixel readback
in the measured loop. The 16K run is too uneven for production play on
this setup. Longer performance and visual qualification remain open.

A local 15-second comparison kept the 16K buffer and tried updating
shadows every 100 ms. Default shadows recorded 211 callbacks with a
59.1 ms median. The variant recorded 184 callbacks with a 59.7 ms median.
The variant was left out of the game.
