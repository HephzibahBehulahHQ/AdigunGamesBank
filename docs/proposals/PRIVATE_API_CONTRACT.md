# Private profile/native-progress API contract — not implemented or enabled

This is the product-owned Worker/RPC contract for root review, not a live endpoint or a provisioning approval. No route, UI or production flag is enabled by this proposal. It uses only the existing GamesBank production/preview Supabase namespaces and actual native City codecs described in PRIVATE_NATIVE_PROGRESS.md.

## Authority and namespace

All operations use POST /api/native-progress with same-origin JSON, no-store request/response semantics, bounded JSON size and a selected generation from the existing account coordinator. The generation selects its own matching HttpOnly envelope and denial marker; it never grants authority by itself. The Worker derives stable provider UID and provider session ID from that sealed envelope, revalidates the live confirmed-user/product/provider session, and sends only those server-derived values and the matching environment's proof to an explicitly named product RPC. Never accept owner/user ID, role, email or user_metadata as request authority. No bearer/refresh/service-role secret goes into browser state.

Production RPC/table names must bind only adigungamesbank_private. Preview binds only adigungamesbank_preview_private and must remain unavailable until its currently absent owner gateway has been separately reviewed/provisioned. Missing proof/RPC/namespace is unavailable; never fall back to production or another product. No Supabase project/provider replacement is proposed.

RPCs recheck confirmed auth.users, product_accounts, verified_sessions and auth.sessions in the same mutation transaction. Serialize revision/idempotency checks and recheck actual wall-clock deadlines after row-lock waits. Keep the existing worker proof requirement and fixed search_path/explicit function grants; direct browser roles receive no table access. A role, a previously cached resolver result or a client-supplied UID is insufficient authority.

## Requests and durable responses

The only top-level common field is generation. Each operation rejects unknown authority/data keys and malformed types rather than silently filtering a supposedly saved document. Error responses never echo native content, password/code/token or another owner's record metadata.

| Operation | Exact additional request fields | Response after authorization |
| --- | --- | --- |
| profile-read | none | profile {displayName or null, revision, verifiedProductEmail}; missing profile is revision0 and does not create data. |
| profile-update | operationId UUID, expectedRevision integer, displayName Unicode text | Acknowledged actual displayName/revision/updatedAt. Expected revision0 creates only if absent; otherwise conflict. |
| slot-list | optional beforeUpdatedAt timestamp + beforeId UUID together | Up to50 own metadata entries {id, gameId, codecId, name, revision, updatedAt}, stable owner-scoped keyset ordering and next cursor. No payload/preview from other owners. |
| slot-read | id UUID | Own metadata and exact nativeState key/string map only after matching actual supported codec validation. |
| slot-create | operationId UUID, gameId=game26, codecId=adigun-city-native-v1, name Unicode text, nativeState | Server-generated independent slot UUID and durable metadata/revision1. No caller-supplied owner or reused slot ID. |
| slot-update | operationId UUID, id UUID, expectedRevision integer, name, nativeState | Atomic own-slot content/title update with incremented revision and durable metadata. |
| slot-rename | operationId UUID, id UUID, expectedRevision integer, name | Same slot UUID and native content, new authoritative name/revision. No accidental copy. |
| slot-delete | operationId UUID, id UUID, expectedRevision integer | Acknowledged deletion of that own revision; does not delete browser recovery, native files or another slot. |

Every mutation receipt is bound to the trusted owner, operation ID, action, actual target and a server-computed fingerprint of the exact request. A retry of the same operation returns its original durable acknowledgement, creates no extra slot and overwrites nothing newer. Reusing an operation ID with changed bytes/action/target returns conflict. Receipt lifetime/quotas require root review before activation; no unbounded retry-history allocation is proposed.

The proposed SQL caps name120Unicode code points/480UTF-8 bytes, profile80code points/320bytes and serialized native-state256KiB. These are explicit proposed limits pending measured codec round trips. Validate size before parsing large payloads and validate all native keys/values with the actual shared City codec before any mutation. A request-body envelope limit must accommodate those declared values without silent truncation. Unknown/newer codec versions remain preserved and visibly unsupported, never automatically downgraded or partially imported.

## Error/status behavior

- 401 account-authority-ended: stop/fence operations, advance local authority epoch and conceal native/profile/list state; preserve same-owner recovery.
- 404 slot-unavailable: same public result for absent slot and another owner's ID; no title/count/existence detail. Read/update/rename/delete are enforced server-side, not list filtering.
- 409 revision-conflict: no overwrite. Return only the current own revision when ownership is already established; offer explicit reload or separate copy. A stale completion cannot change the active account's title/status.
- 409 operation-conflict: no second mutation for reused operation ID with different content.
- 413 payload-too-large / 422 invalid-native-state / 422 invalid-name: no write, no fallback destination, no changed native workspace.
- 429 wait-and-retry: retain protected state appropriately and use an actual supplied retry deadline/header; do not invent a minute or weaken credential/OTP limits. Root reviews separate read/write budget bindings before activation.
- 503 private-progress-unavailable: no cloud success or browser fallback disguised as cloud. Retries reuse their original operation ID and expected revision.

Only an actual durable transaction acknowledgement may say Saved to my cloud. An aborted/timed-out operation remains unconfirmed and is reconciled via its receipt/status after verified same-owner authority returns. A late A→B→A acknowledgement cannot mark the current draft saved. An offline cached list/profile is never shown under another or unverified owner.

## Native UI and recovery

Use the existing compact account dialog for Profile and My saved games with explicit Back/Close/Escape and four-language/theme support. Show only actually supported native save slots. A first manual Save asks for a real name and selected destination; native automatic per-click progress remains automatic browser recovery, never implicit cloud upload. Rename and Save as a separate copy are separate explicit actions.

Cloud Reopen validates the entire exact native state and requires an explicit user choice after same-owner verification. Pause/fence the old native writer before the atomic import, keep same-owner recovery, and preserve the workspace on cancel, quota or importer failure. Do not retain native file handles or silently write a browser/cloud/device copy the user did not choose.

No avatar/object-upload endpoint, public storage bucket, fake device picker, login-email mutation or generic project wrapper is included in this first profile/native-progress increment. Any later avatar/file feature requires its own existing-product Supabase Storage bucket/RLS/object-owner proposal and real create/read/update/delete acceptance before it appears. The current native games do not gain an invented file format by naming a cloud slot.

## Acceptance before enabling

Exact-source root schema/RPC/provisioning review, actual isolated PostgreSQL authority/CRUD/conflict/idempotency/role tests, native City codec round trips, cancellation/offline/quota/expiry/race UI checks, and two controlled real hosted accounts are all required. Test both product namespaces without data/proof crossover. All original game/release checks and the sole serial publisher remain mandatory. No source fixture, table DDL or screenshot alone certifies hosted privacy.

Concrete proposed RPC source is private-native-progress-rpc.sql and private-native-progress-preview-rpc.sql. Both remain outside the migration path and are not installed. They validate proof and confirmed stable UID/live provider/product membership, hold shared authority locks, recheck wall-clock expiry after waits, enforce owner-scoped CRUD/profile/revisions and use transactional operation receipts. Both actual isolated PostgreSQL namespace fixtures passed45assertions each, including namespace-proof separation, profile changes, direct-ID CRUD denial, revision/idempotent retry, failed-receipt rollback and a separate native copy. These add to35table/constraint/role checks per namespace (160total assertions), not hosted/privacy/native-importer certification. The actual native codec, Worker route/flag, quotas/receipt lifetime and real hosted acceptance remain implementation/review prerequisites; do not activate or install blindly from these fixtures.


The RPC fixture now also validates the real City native payload before create and after read, and confirms the codec byte count equals PostgreSQL octet_length(native_state::text). Both namespaces passed45checks each. Native string content is preserved through the actual isolated SQL transaction; this still does not exercise a live Worker, current-model serializer or browser importer.

Unwired Worker source is now cloudflare/native-progress.mjs, using a server-only selected-cookie authority consumer in the existing account module. The current public router and Wrangler configuration do not import/expose it, and production has no private-progress flag or read/write limiter bindings added. Absent flag/bindings returns unavailable; the handler rejects caller owner fields, derives UID/session from the existing sealed generation, validates the actual City codec, calls only the selected product namespace RPC, and returns Saved acknowledgement only after the backend's durable revision receipt. Both IP and owner read/write budgets are required; existing credential/OTP limits are untouched.

Five focused private API tests and the three original Worker lifecycle/cookie tests passed. The original lifecycle fixture now also exercises successful authority resolution using a session actually sealed by the real Worker, wrong-generation/denial rejection and post-logout denial. API transport/authority fixtures are controlled tests, not live-provider or hosted-privacy acceptance. No runtime routing, new bindings, hosted SQL, UI or private feature activation accompanies this source checkpoint. Full current-model capture/atomic native reopen, quota/receipt-lifetime review and real hosted acceptance are still required.


The unwired handler also rejects malformed backend list/profile/slot metadata and non-durable/mismatched mutation acknowledgements. A successful response must contain the actual expected next revision and stable target ID; an expiry during the backend request is not announced as Saved. Native reads validate their real codec before offering content. These checks are covered by controlled API tests; route activation, hosted provider/RPC acceptance and native UI remain pending.

Real disposable backend acceptance: run50697497417 passed195 checks with actual local Supabase Auth/PostgreSQL/PostgREST/Mailpit and this in-process Worker, using controlled limiter bindings. Actual delivered registration/fresh sign-in, two provider users per namespace, profile/slot direct-ID isolation, authenticated-role denial, revision/idempotency and revoked-session denial passed. This does not certify deployed routing, production two-user privacy, current-model export or atomic native browser reopen. Production private capabilities remain OFF.
