# City native current-model capture and staged reopen

This follow-up stays within game26. It installs no production private controller,
UI, API route, Supabase schema or feature flag. The existing native UI, game
model, automatic recovery keys, graphics and account publisher remain intact.

The original contract, roam, driving-trial, workshop and record writers now share
City-owned serializers in game26/native-progress.js. The dormant capture adapter
uses those same serializers with the paused current model. It does not flush a
recovery write to create a cloud snapshot. It requires the captured account
store to remain current before and after the operation and validates the actual
City native codec. Active uncheckpointed free driving requires parking before a
manual snapshot; existing automatic driving/recovery behavior is unchanged.

The actual codec moves to shared/city-native-codec.js, with the reviewed proposal
path retained as a compatibility re-export. Stored native key/string values stay
opaque across the existing private API. Reopen separately checks that the actual
native loader consumed every requested progress record. Valid but competing
historical checkpoints must fail before replacing the old game. Native view
comparison uses the original restoreView yaw normalization.

The dormant game26/native-reopen.js controller prepares a separate real City
iframe with the entire validated map in fenced session memory. The original
native realm remains paused and owned until the candidate reports its actual
native entry, WebGL2 renderer, paused adapter and matching restored progress.
The host checks the same verified UID, selected session generation and authority
epoch immediately before the swap; the candidate rebinds to the new epoch in the
same JavaScript turn. Previous handles are retired. Cancellation, corrupt or
unconsumed data and an account change during preparation remove the candidate
without adopting it. A retired City scene releases WebGL/animation resources;
transient account suspension preserves its scene and explicit Resume behavior.

Reopen returns destination=session and durable=false. It does not acknowledge a
browser or cloud save. Native automatic progress in this imported realm stays
in its session store, while device graphics/audio/camera preferences remain in
the existing owned browser preference store. A later manual cloud Save must use
the existing durable RPC acknowledgement/revision contract. The future UI must
label this distinction, preserve unsaved progress and handle reload/conflicts.

Production does not install GamesBankPrivateProgressHost or the capture bridge.
The controlled browser test initializer installs the dormant seam; it cannot be
counted as deployed routing, real provider ownership or hosted cloud acceptance.
The existing public account form, four locales/themes and navigation are not
redesigned. Accessible product-owned profile/My projects UI, provisioning,
quotas/retention and real hosted two-account acceptance remain pending.

Focused evidence on fece99c: full unit suite399tests/398pass/one existing local
email test unconfigured; actual City current-model browser22.6s and staged
reopen/rollback32.0s; original account-outage City pause regression passed. The
build was unmodified,277files, fingerprintbfc5345990bbf2671463a58f18432fb85bdce8ec2f253013bc00741f5857ac3a.
The later yaw-normalization correction is covered by nine focused model/codec
unit tests on0432161. Final-head hosted CI and integration-owner review are still
required; no private activation follows from these local fixtures.

The laterfbb303a checkpoint also preserves the existing render/language query and fullscreen permission during candidate construction; ten focused units passed. This checks native option parity, not native16K rendering or performance. Verified main696 is included through a normal merge; conflict resolution explicitly checked that main content remained intact and the codec relocation lost no validator code.

Initial native CI on1dc7538 failed the new periodic-recovery assertion after the earlier original account/lifecycle/City pause cases passed. The finite driver now latches the last observed actual native RAF rather than an earlier controller RAF; its30-frame recovery bound,14-frame interval and80ms steps remain intact. Eleven focused units verify the original byte forms and a string-only recovery write boundary that preserves old data for unsupported null checkpoints. All three actual native browser cases passed79.8s on3b62723. This is focused fix evidence, not a final hosted-CI pass or hosted private-data acceptance. See ../evidence/2026-12-21-accounts/native-fix-3b62723.json.
