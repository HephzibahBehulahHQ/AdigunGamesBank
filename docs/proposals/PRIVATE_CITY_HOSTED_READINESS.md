# City private saving: provisioning and hosted acceptance packet

Status: review proposal, NOT permission to provision or activate. The published account/native foundation is e43e9142af74f2c668480cbe9126687760fd1242. Private API, profile installer, cloud schema and private flags remain absent from production. Source-only review must name a new exact SHA; PR89's approval does not cover this follow-up. Installed account migrations, provider users, proof material and data must not be replayed, reset or copied between products/environments.

## Observed hosted state

Read-only catalog queries against the owner's existing HQ Supabase project `fqcbfnktdvqojyezxeis` found the following on 2026-12-21. These queries inspected names, RLS/grants and extension presence, not user rows, credentials or proof bytes. They do not prove hosted two-user privacy.

| Namespace | Existing account objects | Missing native objects |
| --- | --- | --- |
| adigungamesbank_private | account_worker_key, product_accounts, verified_sessions; all RLS enabled; worker_is_authorized | profiles, native_save_slots, native_mutation_receipts, native_saving_policy, native authority/RPC functions |
| adigungamesbank_preview_private | same three account tables and helper; all RLS enabled | same native objects; additionally public adigungamesbank_preview_worker_session_owner |

Production public `adigungamesbank_worker_session_owner` exists, security definer, execute granted to postgres/service_role/anon. Both existing private proof helpers are invoker functions with postgres execute only. Do not replace the production owner gateway or reapply its installed migration. `pg_cron` and `pg_net` were absent; retention maintenance therefore has no approved installed scheduler.

The repository declares default preview Worker `adigungamesbank-account-preview` (workers_dev enabled, prefix adigungamesbank_preview), and production Worker `adigungamesbank-product` (workers_dev disabled, canonical host route, prefix adigungamesbank). The actual deployed preview URL/revision and secret bindings remain to be inventoried without printing values. Existing limiter namespaces1/3 are preview credential10/minute and BOT12/minute;2/4 are production equivalents. There are no private read/write bindings or activation flags.

## Additive SQL order for separate root review/apply

Review exact file hashes with the source SHA. Before any application, recheck these names/definitions/grants against the current catalog and verify the intended project/namespace. Unexpected or partial native objects mean STOP and reconcile; never overwrite/replay by assumption. Keep Worker flag/router/installer OFF throughout provisioning. Apply one namespace at a time, preview first, in explicit reviewed transactions:

1. Preview ONLY: `private-native-preview-owner-gateway.sql`. This adds the missing public gateway using the existing preview proof helper and account/provider session rows. It locks real session rows, checks confirmed stable UID/provider SID and checks deadlines after locks. It does not seed/change a proof or touch the installed production gateway.
2. Own namespace `private-native-progress[-preview].sql`: native table/shape proposal and restrictive RLS/grants. No storage bucket/avatar upload is part of this bounded City increment.
3. Own namespace `private-native-policy[-preview].sql`: explicit capacity table, transactional counters/triggers and bounded operator receipt-prune function. It installs NO policy row/default limits; private operations fail closed until separately approved configuration exists. New native tables must be empty before a zero-counter policy row is installed. If any data exists, stop for a reviewed count/reconciliation migration; never seed zero over existing data.
4. Own namespace `private-native-progress[-preview]-rpc.sql`: authority/RPC definition and minimal execute grants. Refresh the PostgREST schema cache through the reviewed operator path and verify actual RPC discovery. Anonymous role or caller UID alone is never authority; actual server-selected sealed generation, existing Worker proof and current verified provider/product session are required in each transaction after locks.
5. Seed the ONE reviewed policy row under locks covering policy and all three native tables after verifying no row/data exists, with explicit approved capacities below or revised root values. No UPSERT or counter reset. Record counts/grants/DDL receipt and maintain the original account migration history untouched.

Before activation, test direct public/anon/authenticated access denial and actual Worker proof/session enforcement with controlled users. Operator-only functions remain revoked from public/anon/authenticated. No service-role key enters the browser; runtime uses the existing publishable key plus existing server-only product proof/secret from the approved secret store.

Rollback before activation means leave routes/flags/installer OFF. A missing policy is unavailable, not a local fallback claiming cloud. Do not drop installed tables, delete native data or reset account migrations. After any accepted native write, preserve data and disable access while diagnosing; schema rollback/data migration requires its own reviewed plan.

## Proposed finite capacities and maintenance (NOT approved)

These are candidate reservations for root's shared HQ capacity review. They are NOT defaults, installed limits, promises about provider storage, or permission to spend.

| Budget | Preview candidate | Production candidate |
| --- | ---: | ---: |
| Native slots per verified owner | 5 | 20 |
| Mutation receipts per verified owner | 1,000 | 2,000 |
| Native slots total | 500 | 5,000 |
| Profiles total | 500 | 5,000 |
| Mutation receipts total | 5,000 | 50,000 |
| Logical UTF-8 native JSON bytes total | 16 MiB | 128 MiB |
| Receipt retention | 7 days | 7 days |

Logical payload counters exclude PostgreSQL row/index/TOAST/WAL overhead, profile/receipt payload overhead, other products and backups. Root must reserve actual provider capacity with headroom; these counters alone do not guarantee the provider's physical disk quota. Profile/name/receipt counts and bounded field sizes limit auxiliary growth. A full owner/global/bytes budget returns an authoritative quota refusal, never Saved or silent truncation/fallback. Rename/retry/counter updates are transactional. Receipt cleanup never deletes native slots/profiles. Beyond retained idempotency history, changed operations may explicitly fail; do not promise unlimited retry history.

Proposed browser-local budget:5 named slots,8 receipts,2 MiB per verified owner, explicit Web Locks required. Browser quota/private-mode/storage errors remain unconfirmed until exact readback; native recovery and explicit device download remain distinct. A requested download is not proof the OS wrote a file.

Before activation choose and review a maintenance owner and schedule. Candidate: bounded operator prune of at most1,000 expired receipts per namespace every15minutes, repeat only within an explicitly bounded run; alarm on no successful run for1hour, counters approaching80%, or policy/physical-storage errors. Existing pg_cron/pg_net are absent. Do not install extensions, add a secret-bearing scheduler or assume a service exists. Root must separately approve either managed scheduling or a narrowly authorized existing operational runner, including secret handling and observability. A stopped cleanup may deny writes at capacity while preserving native saves; no eviction workaround.

Proposed separate private limiter budgets:120 reads/minute and30 writes/minute, each applied to IP and verified UID using the existing handler. Candidate new Cloudflare namespace IDs5/6 preview and7/8 production require account-wide collision and capacity review before configuration. Preserve existing credential10/minute and BOT12/minute budgets. No private bindings/flags are added to wrangler by this source-only increment.

## Dormant product integration

`cloudflare/private-progress-install.mjs` is an explicit PREVIEW-ONLY factory, default OFF, not imported/called by any production build/entry/router. It composes the actual catalogue account trigger and Studio/Arena City host, retaining original iframe identity and controls. Inherited renderer realms receive their captured store/adapter bridge and cannot mount another account UI. Active frame document, canonical UID/session generation and native epoch fence all operations; atomic candidate reopen uses the original City codec, not a generic project format. Library profile/list may open without inventing a scene; Save requires actual City current state.

Canonical focus/pageshow/visibility/account change checks are preserved. Pause and parent focus happen before canonical prepare verification, so nested native modal autofocus cannot clear a newly opened profile in a second check. Pending/expired/changed ownership conceals fields and native UI, cancels captured operations and cannot acknowledge late responses. Close/Escape cancel the captured candidate and return focus. Controller, API routing, asset serving and flag activation each remain separate reviewed steps, not implicit side effects of merging the factory.

## Required genuine hosted acceptance

The existing serial publisher and exact-head Verify/gameplay/account-native/CodeQL/provider/lab checks stay mandatory. First inventory a concrete preview URL/build SHA and bind only its own namespace. A source-approved preview integration must use real deployed Worker transport and existing HQ Supabase; synthetic response routes and in-process Worker tests do not satisfy this stage.

Root must authorize two controlled QA inboxes and actual hosted SMTP/code delivery before sending mail. Inspect shared HQ provider code-bearing registration/sign-in/recovery templates, redirect allowlists and delivery configuration without altering another product's shared Auth/SMTP settings blindly. No production mail has been sent by this readiness increment. Isolated Mailpit proves local delivery/flow only.

Hosted acceptance must record redacted per-step results for registration plus delivered verification, separate fresh-code sign-in, session restore, lost-response/no-resend recovery, password recovery, reachable Close/Back/profile/My projects, actual City cloud/browser/device save/rename/reopen, stable provider UID, two-user list/direct-ID/mutation isolation, cross-namespace refusal, conflict/quota/unavailable truthfulness and actual native rollback. Exercise logout, expiry and A→B→A in two real tabs, delayed response/body/Open, foreground/offline recovery and old-handle retirement. Preserve unsaved native bytes and original codecs. Validate compact approved form/profile at mobile/desktop in en/de/yo/pcm and themes, original header/footer/search/native rendering and unchanged publisher. Never include codes/passwords/sealed cookies in evidence.

Only after preview acceptance, root's explicit production provisioning/activation decision and exact-head gates may the original production publisher deliver a separately reviewed activation increment. Verify the canonical served revision and actual downloaded asset bytes again, then run genuine hosted native smoke. Keep this assignment marked incomplete until that acceptance or a specific external prerequisite is recorded.

## Evidence available now

- Published main e43 receipt: `docs/evidence/2026-12-21-accounts/live-e43e914.json`; original publisher50721720529 passed,15actual asset hashes, original City offline41→Resume40 and blank form, private API/UI404. Separate unchanged homepageNotify50721788525 failed public product refresh.
- Disposable exact f2176e0 lab50721856646:281real Auth/PostgreSQL/PostgREST/Mailpit/actual City UI checks across both product-owned namespaces, including concurrent owner/global quota caps, logical bytes, atomic counters/rollback and bounded retention. Artifact17405251470 inspected, sanitized receipt `private-quota-lab-f2176e0.json`. No hosted writes/mail/activation; browser transport is in-process.
- Controlled original Studio regression: actual library→Arena/City WebGL2/browser save/rename/staged reopen/same-ID revision3/logout passed. Provider/profile responses are controlled in this local test; it is not hosted privacy proof. Final exact-source CI and the added real disposable Studio/backend extension must pass independently.
