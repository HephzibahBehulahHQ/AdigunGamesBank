# GamesBank cinematic and native restart release proof

Production: https://adigungamesbank.hephzibahbehulah.com/

- Source fix: `689b4372da6b4bd7f878196fdc61722ea0069a5d` (PR82).
- Normal production merge: `ec15966e758d7dfef61cbffd083a81d471cc679c`.
- Main Verify games [50515179299](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/50515179299): core, both original49-case gameplay shards and aggregate succeeded.
- Main CodeQL [50515178770](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/50515178770): succeeded.
- Existing gated Cloudflare publisher [50516784139](https://github.com/HephzibahBehulahHQ/AdigunGamesBank/actions/runs/50516784139): succeeded.

The runtime fix applies result actions on native form submit, once per result, while preserving the native close fallback. Restart renders the reset HUD before drawing. The original source/unit/gameplay gates and graphics quality were not weakened. Earlier PR81 introduced the reviewed product-owned cinematic catalogue and static-only shadow batching; this receipt closes its main restart blocker.

## Independent public verification

`public-result.json` records normal-CA HTTPS responses from the actual canonical deployment:267/267 runtime hashes, reviewed City source,1920×1080 advancing film/pause, four languages,25-title search/empty/reset,1440×900/390×844/320×568/568×320 layouts, actual guest Worker entry, native15mA circuit commissioning, and real City WebGL2/map/pause/resume controls. Screenshots were inspected. Walking-map close returns focus to its launcher; Resume returns it to the canvas. No fake account, session, model, clock, TLS bypass or private-Site token was used. Service workers were blocked for this online browser audit.

Run from the repository root with its existing pinned dependencies and Chromium:

```sh
mkdir -p .work
node docs/release-proof/cinematic-20261219/verify-public.cjs ec15966e758d7dfef61cbffd083a81d471cc679c
```

The helper writes ignored `.work` results. It follows at most five same-origin GET/HEAD redirects, validates normal TLS through curl, and keeps cookie/header values in RAM/stdin rather than evidence. Its initial draft assumed direct200 index URLs and immediate renderer/focus availability, then incorrectly expected walking-map focus on the canvas. Those helper assumptions were corrected to the actual existing contracts before the final complete pass. Existing product tests were not changed.

## Limits and stop

This verifies this finite landing/restart milestone. It does not certify real-member OTP/cloud saves, cross-user privacy, offline operation, all future games/art or native16K/hardware performance. Actual public City drawing buffer was1440×802. Complete driving scenarios passed designated CI and were not repeated on this two-CPU software renderer. The audit branch is documentation only; production remains the verified merge above. No next milestone was started.
