# Private profile and native save slots — review proposal

Status: proposed, not installed, not enabled, not deployed. This document grants no release or provisioning approval. The existing account migrations must not be replayed. The account/session/native-browser-progress increment is separately reviewed at ee4524a26afd4e0a059a772b42a4e884bbd48992 in PR83.

## Bounded first implementation

Keep Adigun City (game26), the selected native game, as the first manual cloud save-slot integration. Add a private profile containing a display name and the server-observed product email, and a private list of explicitly named City save slots. A later increment can add other existing native codecs after their individual round trips pass. Do not present every game as a generic project editor or invent an interchangeable JSON project format.

Existing campaign clicks, landmark discoveries and native browser recovery keep their existing automatic progress behavior; they do not open a naming dialog or implicitly upload. Manual Save asks for a meaningful Unicode slot name and an explicit destination. Only a selected cloud destination writes cloud data. Rename changes the same slot and increments its revision; Save as a separate copy explicitly creates a new UUID. Successful cloud acknowledgement does not claim that a device file was written.

## Actual native codec boundary

City currently owns these native string keys in game26/app.js:

| State | Native key and existing validation |
| --- | --- |
| Contract unlock and authored records | adigun-city-contract; adigun-city-best-times. Bound by CONTRACTS and each route's recordVersion/time. |
| Landmarks | adigun-city-discoveries. Only LANDMARKS names are accepted. |
| Active delivery | adigun-city-active-run. createDistrictRun plus restoreDistrictContract; contract must already be unlocked. Preserve view, stop, seconds, stamina, inspection, cargoStress, servicePanel, boarding view and transit. |
| Free exploration/automatic transit | adigun-city-roam. restoreDistrictRoam, restored view and existing automatic-ride checkpoint. |
| Shuttle parking/trial | adigun-city-parked-shuttle; adigun-city-active-driving-trial; route-specific trial record keys. Use validParkedShuttle/validDrivingPose and actual CLINIC_DRIVE/DEPOT_DRIVE trial definitions. Automatic transit separately uses SHUTTLE_ROUTES and its existing checkpoint reader. |
| Workshop | adigun-city-workshop-restored; adigun-city-workshop-service. Preserve powered/panel and use restoreWorkshopPanel. |
| Optional native preferences | adigun-city-walking-camera, adigun-city-graphics, adigun-city-delivery-audio. Keep browser-local by default; cloud slot must state whether an explicit preference copy is supported. Never silently change rendering on reopen. |

Before implementation, extract a shared City codec from the existing native readers/writers without changing their behavior. The codec must preserve the exact original native string values and validate the complete snapshot atomically. Keep a codec identifier/version in storage metadata; do not rewrite the native values into a replacement project format. Missing keys mean missing native state; invalid/unknown/oversized keys must produce a visible validation error, never silent truncation or partial import. Do not cloud-copy another title's state, catalog/theme/language settings, account selectors/cookies, unknown legacy bytes, gateway credentials or volatile session stores.

Tactics and the other shared campaigns already use adigun.campaign.v1.<game-id> with native {version:1, completed, unlocked} validated by shared/progression.js (and game15/save.js). Preserve those formats in a later separately tested codec; they do not represent an active mission checkpoint. The first UI must list only actually supported native save slots.

## Proposed product-owned database

Add tables only in adigungamesbank_private, with RLS enabled and all direct table privileges revoked from public/anon/authenticated. Do not alter existing account/session/proof tables or install broad service-role browser access.

- profiles: user_id UUID primary key referencing product_accounts(user_id); display_name text, revision bigint, created_at and updated_at. No browser-supplied owner or email. The verified product email is read from existing server membership; display-name changes never change login identity.
- native_save_slots: id UUID primary key; user_id UUID referencing product_accounts; game_id restricted initially to game26; codec_id restricted to the reviewed City version; name text; exact native state JSONB mapping the reviewed keys to their original string values; revision bigint; created_at and updated_at. Server enforces UTF-8 bytes and key/value limits after the codec inventory is measured. Proposed initial slot payload cap is 256 KiB and name cap is 120 Unicode characters, with explicit rejection rather than truncation. These are proposed limits, not claims about existing file support.
- Index (user_id, updated_at DESC, id) for owner-scoped keyset list queries; foreign-key indexes and fixed limits for every list operation. Names need not be unique, so Rename does not overwrite another slot. Update/delete require exact id + authenticated owner + expected revision.

Every callable RPC must first validate the existing worker proof and the existing confirmed-user/product-session/provider-session/deadline conditions used by adigungamesbank_worker_session_owner. Shared authorization logic must use actual existing schema and preserve its expiry/revocation rules. Only the trusted Worker obtains owner_id/provider_session_id from the selected, sealed, non-denied session generation. Never accept them from request JSON. RPC authority is rechecked in the same transaction that reads or changes data, including after any row lock; a separate earlier resolver success alone is insufficient. RPCs have fixed search_path, explicit grants, and return no other owner's row/count/title on denial. Direct anon/authenticated calls without valid Worker proof must fail.

Proposed RPCs: profile_read/profile_update and native_slot_list/read/create/update/rename/delete. No object/avatar/upload bucket is proposed in this first increment. Each mutation takes a client operation UUID bound to owner and payload for idempotent retry; use a narrowly scoped operation receipt table or an equivalent reviewed constraint so a timeout/retry cannot create an unintended second slot. Revision conflicts return conflict with the current same-owner revision and no overwrite. Distinguish not found/denied without exposing another owner's existence.

## Worker/API boundary, kept off

Add a product-owned private API only behind GAMESBANK_PRIVATE_PROGRESS_ENABLED === 'true'; absence, false or missing reviewed backend returns unavailable and never creates a browser fallback pretending to be cloud. Do not add the flag to production configuration in the proposal increment. The UI remains absent until actual backend provisioning and acceptance.

Proposed POST operations under /api/native-progress: profile-read/update; slot-list/read/create/update/rename/delete. Require same origin, JSON, bounded request body, an explicitly selected account generation and server resolver authority. Include CSRF/origin enforcement, the established account generation denial, no-store responses, restrictive methods and separate explicitly reviewed read/write abuse budgets. Do not weaken existing credential/OTP limits or borrow another product's exception. Keep selected generation/owner/authority epoch captured through all reads, decodes, saves and acknowledgements; late A→B→A work cannot render, import, overwrite or announce success.

A successful slot read validates its codec before offering Reopen. Reopen is an explicit user choice, never automatic after login. Native engine import must be atomic, preserve same-owner unsaved recovery, pause/stop old writers and leave the workspace unchanged on cancellation/failure. Before logout/expiry/account change, advance authority, conceal native/profile/list surfaces, stop/fence operations and clear temporary decoded state. Preserve each owner's browser recovery within that scope.

## Required review and acceptance

1. Root reviews exact additive schema/RPC source, grants, operation idempotency, measured native limits and provisioning/rollback plan before any installation. Existing migrations are not replayed.
2. Exercise an isolated actual PostgreSQL fixture with roles for owner A/B, absent/bad proof, unconfirmed/anonymous users, expired/revoked provider/product sessions, direct table/RPC denial, owner-scoped read/list/create/update/rename/delete, idempotent retry and revision conflicts.
3. Native City export/reopen must preserve delivery, roam, automatic transit, workshop, parking/trial and authored record values using the real engine restore functions. Test unknown/corrupt/oversized inputs and atomic cancellation without weakening original City tests.
4. Exercise actual UI with controlled transport for name/destination/rename/copy/reopen, offline/quota/failure, delayed A→B→A writes/reads and cross-tab/BFCache concealment. Fixture outcomes remain fixtures.
5. Root provisions the reviewed backend exactly once. Use two controlled real accounts for actual hosted list/direct-ID/read/update/delete denial, native content/revision/title round trips, registration/fresh-code sign-in/recovery and logout/expiry. No synthetic fixture certifies this step.
6. Pass every original exact-source release check and the new required private-native checks. Keep the production flag absent until root's exact-source and real-service acceptance. Then use only the existing serial publisher and verify the actual served revision and native behavior.

Open review decisions: measured City codec bounds/forward compatibility, idempotency receipt lifetime, profile display-name policy, per-owner slot quota and cleanup, read/write abuse budgets, and controlled real provider accounts. No spending, new external storage, audience changes or provider changes are authorized by this proposal.

## Provisioning and rollback boundaries

The next source proposal must carry additive SQL outside the automatic migration path until root review. Root binds provisioning to its exact reviewed source hash and observed existing schema; install it once with a distinct migration identifier. Test the explicit grants and real roles after installation before any flag change. Do not copy or rerun another product's approval, baseline migration or already installed owner RPC.

Rollback first disables the new capability and conceals its UI through the existing publisher. Revoke only the new private-progress RPC grants if backend containment is needed; preserve profile/save-slot/operation receipt bytes for owner-controlled recovery. Do not drop tables, erase owner saves, rewrite native browser data or invalidate unrelated account sessions as a rollback shortcut. A later source/codec upgrade needs its own reviewed compatibility behavior; unsupported newer payloads remain preserved and visibly unavailable to an older client.

Concrete table/shape proposal: [private-native-progress.sql](private-native-progress.sql), deliberately outside the installed migration path. This adds no callable Worker RPC or public grants. Its SQL constraints are an additional storage shape/size boundary; the original City engine validators and atomic native reopen remain mandatory before any data is accepted as a playable save. The isolated PostgreSQL table and RPC fixtures passed160 checks across both namespaces; the DDL and fixtures do not establish hosted ownership acceptance.

## Observed existing Supabase namespaces

Read-only catalog inspection of the root-identified existing HQ Supabase project confirmed both adigungamesbank_private and adigungamesbank_preview_private. Each contains account_worker_key, product_accounts and verified_sessions with RLS enabled. No account rows, proof bytes or credentials were read. The production worker_session_owner RPC exists; the preview counterpart does not. Preview private work must remain unavailable until root reviews/provisions its additive owner gateway; do not assume production proof or membership authorizes preview data.

The concrete preview table proposal is [private-native-progress-preview.sql](private-native-progress-preview.sql), scoped only to the existing preview schema. It adds no RPC/API grants. Production and preview must each use their own existing proof/membership/session tables, explicit namespace and owner validation; no automatic fallback between them. The isolated fixture script supports GAMESBANK_PROPOSAL_PREVIEW=true to execute the actual preview proposal separately. Both production and preview table proposals independently passed35actual PostgreSQL assertions each. Neither result certifies a callable ownership RPC or hosted privacy.

OFF-only native codec source: city-native-codec.mjs imports the actual existing City engine validators and preserves the exact native key/string values, including their whitespace. It validates authored records, unlocked delivery state, landmarks, workshop, parking/trials and the original automatic-transit geometry; rejects unknown/corrupt/oversized payloads without partial conversion; and refuses an unfenced/raw legacy Storage handle. Eighteen focused Node assertions passed using the actual engine functions, including native string equality, transit/trial records and scope loss. Only the unwired private handler imports this codec; the current public router and native game do not. It is excluded from the published browser payload. It is not a native browser export/reopen or cloud acceptance claim.

Before manual cloud Save can be enabled, extract the actual current-model serializer shared with the existing native writers. Do not silently flush to an unselected manual browser destination merely to create a cloud snapshot. Keep legitimate automatic browser recovery separately labelled. Actual native pause/capture/atomic reopen, current model versus periodic recovery freshness, conflict/race behavior and real hosted two-account ownership remain mandatory and not yet established by this prototype.

Disposable integration lab: private-progress-lab.yml provisions only a fresh local gamesbank-private-lab project on loopback ports55421/55422/55424, installs the existing baseline once in that disposable database, then applies these exact proposed schemas/RPCs. It uses actual Auth, PostgreSQL, PostgREST and Mailpit with in-process Worker requests and controlled limiter bindings. Its planned assertions cover separate registration/sign-in codes, two real provider users per namespace, profile/slot ownership, direct grants, revision/idempotency and revoked-session denial. It refuses to reuse an existing project and uploads only a sanitized receipt. The lab passed195 actual checks on4255e273519ae9923e553ca2f00e76f39fb0fbfc (run50697497417, PR merge checkoutbaf9356617137ee51689d23212347ee9303ffe59). All11 original/additional checks passed on that head, including full gameplay and the separate mail workflow. The sanitized job PASS log is recorded in ../evidence/2026-12-21-accounts/private-lab-4255e27.json; the uploaded artifact could not be downloaded and is not claimed as inspected. No production schema/email changes, routing, flags or UI activation are included. Current-model native capture and atomic browser reopen remain separate unfinished work.
