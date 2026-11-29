# Rephidim at Sunset

This Bible Chronicles development chapter adapts [Exodus 17:8–13](https://ebible.org/eng-web/EXO17.htm)
from the World English Bible Classic. The episode depicts Aaron and Hur
helping Moses keep his arms raised until sunset. The four stages, watch
schedule and strength values are original gameplay. The game quotes no
Scripture and includes no invented character dialogue.

Select Aaron, Hur or both before advancing each watch. Every helper can
brace at an energy cost or rest and recover. Two lapses end an attempt
in the first three stages. Unbroken support requires every watch to hold.
Clearing a stage unlocks the next, and Help lets players replay an unlocked
stage. Progress is stored locally on the device.

The WebGL 2 overlook shows Moses, Aaron and Hur, with a visible brace
pose on each selected side. Their heads use the repository's CC0
MakeHuman derivative from revision `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`.
[Bundled asset terms](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md#c-the-license-for-the-bundled-assets).

The full-viewport browser studio uses a WebGL 2 valley with original generated
scene art as a 2D fallback. The built-in image generator was prompted for a photoreal
historical scene of an elderly Levantine man and two adult companions on
a sandstone overlook at sunset, with the companions supporting his arms.
The scene is an artistic interpretation of verse 12. Its JPEG is
`rephidim.jpg`.

Run `node --test tests/rephidim.test.js` to check all four authored
schedules for distinct demands and a flawless legal solution, plus loss
and insufficient-energy handling. Local Windows Chrome testing completed
the campaign at 320 × 568 with touch emulation and verified reload, stage
gating and progress preservation after a loss for the original three stages.
A later 320 × 568 WebGL 2 test seeded stage four access, failed on the
first lapse, then retried and saved a flawless twelve-watch result.

Status is **in development**. The title is absent from the public catalog.
Production scene presentation, expanded progression, physical touch and
screen-reader testing remain open.
