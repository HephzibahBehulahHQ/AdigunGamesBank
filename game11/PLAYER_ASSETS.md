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
