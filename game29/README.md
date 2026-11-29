# Ruth at the Harvest

## Identity and scope

Development chapter for the Bible Chronicles campaign, game29, under
Evangelism. The planned platform is the browser. Ruth gathers grain
behind the reapers and returns the harvest to Naomi. The rules distinguish
between grain in the basket and grain unloaded at home. Walking and
gleaning require energy, water restores it, and each action costs daylight.

## Rendering and levels

The engine contains four authored harvest schedules. Tests verify that all
can be completed, that uncleared rows cannot be gleaned, and that sunset
ends an unfinished attempt. Windows Chrome at 320 × 568 completed both
harvests through emulated touch with no page scroll and verified both
completions after reload. At `645059d`, the same browser completed both
harvests on the 320 × 568 WebGL 2 field with zero page or WebGL errors.
Deliberate context loss also preserved a basket and allowed delivery
through the map. Midday queue introduces a five-turn wait at the well.
Chrome touch verified the countdown and disabled Drink, then delivered
seven measures in 19 turns and persisted the third completion. The
browser test seeded only the first two completed harvests.
The fourth schedule adapts Ruth 2:15–16. Reapers leave additional grain
at the ridge after the row clears. The player must time the ridge visit
and bring eight measures home before sunset.
Physical touch, production character art, render quality,
and publication remain pending.

## Scripture and asset rights

The source is [Ruth 2:2–9, 15–18, World English Bible Classic](https://ebible.org/eng-web/RUT02.htm),
a public-domain translation. The plot layout, energy, turns, numeric yield
and basket limits are original game mechanics. The chapter uses no
Scripture quotations or invented dialogue at this checkpoint.

Ruth's head uses the same CC0 derivative of the MakeHuman community
base mesh as the World Football draft. The upstream asset is pinned
to revision `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`. The derivative
includes 3,926 extracted head vertices with no upstream textures,
clothing or rig. The costume, basket and cloth geometry are original
for this chapter.
[Source mesh](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/makehuman/data/3dobjs/base.obj)
[Bundled asset license](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md#c-the-license-for-the-bundled-assets)
