# The Samaritan Road

## Identity and scope

Game30 is an unpublished Bible Chronicles chapter for the Evangelism
division. The browser game begins at the roadside after the incident.
Assist the traveler, choose a route the mount can manage, and pay the
innkeeper to complete the handoff before nightfall. Players can retry
after nightfall and unlock the next journey on success.

In After the Rain, the ford opens too late for the inn handoff, so the
player rests the mount in the shade before taking the ridge. In The
Long Descent, the ridge is closed and the player waits for the ford.
Between Floods adds a closing time. Both ford legs must fit in the
open window. Roadside Care uses the first-aid sequence in Luke 10:34
and spends one daylight turn binding wounds before the traveler can
mount. The shaded route leaves time for a rest and both ford legs.
Overnight at the Inn follows the order of Luke 10:34–35. Reach shelter
before sunset, stay with the traveler, and pay the innkeeper the next
morning.
Daylight, stamina, route geometry and closures are
original game mechanics. The adapted episode
is [Luke 10:25–37, World English Bible Classic](https://ebible.org/eng-web/LUK10.htm).
The game includes no quoted Scripture or invented character dialogue.

## Rendering and verification

The WebGL 2 route scene uses original procedural environment geometry.
The mount is an original model of a donkey. The choice of animal is an
artistic interpretation of the unnamed animal in the parable.
Both human characters use the same CC0 head derivative as Ruth at the
Harvest. It extracts 3,926 vertices from the MakeHuman community base
mesh at revision `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`, excluding
the upstream rig, clothing and textures. Costume and pose geometry are
original to this chapter.
[Source mesh](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj)
[Bundled asset license](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md#c-the-license-for-the-bundled-assets)
Desktop Windows Chrome with touch emulation at 320 × 568 completed all
four journeys, verified reload progression, and reported no page errors
or page scrolling. The drawing buffer was not measured for a 4K claim.
`node --test tests/samaritan-road.test.js` verifies solvability,
nightfall, route closures, rest and the explicit inn handoff.

Production-quality character assets and animation, environmental
detail, broader authored progression, hardware testing and publication
remain in development.
