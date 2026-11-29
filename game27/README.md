# Samson: The Midnight Ascent

This Bible Chronicles development chapter adapts the gate-carrying episode
in [Judges 16:1–3, World English Bible Classic](https://ebible.org/eng-web/JDG16.htm).
The 92-metre course, fatigue, and balancing actions are original gameplay.
The chapter includes no Scripture quotations or invented character dialogue.

Serve the repository root and open `/game27/`. Select **Start ascent**,
then use **Pace** to advance and **Brace** to counter the gate’s lean.
The sliders support touch, pointer and keyboard input. Lower pace to
recover strength before the steep sections. Help and Pause stop the
simulation clock.

The original WebGL 2 gate, carrier and terrain respond to the simulation.
The carrier's head uses the repository's CC0 MakeHuman derivative from
revision `a8bc2d54ff0ac92e78ff71431b1023eda42bf482`. The clothing and
carrying pose were made for this chapter.
[Source and bundled asset terms](https://github.com/makehumancommunity/makehuman/blob/a8bc2d54ff0ac92e78ff71431b1023eda42bf482/LICENSE.md#c-the-license-for-the-bundled-assets).
Each of four trail sections changes grade and cross-slope. Faster movement adds
fatigue and increases the force pushing the gate off balance. A drop
ends the attempt and reaching the summit clears it. The HUD and controls
remain usable without the WebGL view.

Completing the first ascent unlocks **Crosswind Ascent** on the same
trail. The wind applies a changing balance demand as the route becomes
more exposed. The fourth HUD pill shows the direction and normalized
strength of the gust. Pace can be lowered to recover while Brace keeps
countering the wind. The unlocked ascent is saved on this device.

Run `node --test tests/samson-gate.test.js` for the full ascent and failure
checks. Local Windows Chrome checks at 320 × 568 covered viewport lock,
WebGL initialization, touch start and pause, keyboard pace, failure
and retry. At 800 × 600, an automated Chrome run adjusted the actual
Pace and Brace inputs from the visible lean and fatigue values. It reached
92/92 metres in 83.0 seconds with zero WebGL or page errors at development
revision `3a0cc433fbf6690fdca50af4e11a9eadc0785cbf`. Physical touch,
manual summit completion and assistive-technology play remain untested.

At `ae1c916`, a 640 × 400 Chrome run started from an unlocked fixture
and completed the Crosswind Ascent in 79 seconds using the Pace and Brace
sliders. The controller read only the visible lean, fatigue and wind
readouts. Both stage clears were still recorded after reload.

The chapter remains outside the public catalog while its environment,
character presentation and progression are in development.
