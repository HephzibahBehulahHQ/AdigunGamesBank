-- PROPOSAL ONLY: outside supabase/migrations; do not install without root's
-- exact-source/schema/provisioning review. Existing migrations are not replayed.
-- No RPC grants or runtime feature activation accompany this table proposal.
begin;

create table adigungamesbank_preview_private.profiles (
  user_id uuid primary key references adigungamesbank_preview_private.product_accounts(user_id) on delete cascade,
  display_name text not null,
  revision bigint not null default 1 check (revision > 0),
  created_at timestamptz not null default pg_catalog.clock_timestamp(),
  updated_at timestamptz not null default pg_catalog.clock_timestamp(),
  check (pg_catalog.char_length(display_name) between 1 and 80),
  check (pg_catalog.octet_length(display_name) <= 320),
  check (display_name !~ '^[[:space:]]*$' and display_name !~ '[[:cntrl:]]'),
  check (updated_at >= created_at)
);

-- Shape/allowlist validation is additional to the actual shared City engine
-- codec validation required in the Worker. It is not a replacement importer.
create function adigungamesbank_preview_private.proposed_city_state_shape(state jsonb)
returns boolean language sql immutable strict security invoker set search_path = ''
as $$
  select case when pg_catalog.jsonb_typeof(state) <> 'object' then false
    when pg_catalog.octet_length(state::text) > 262144 then false
    else coalesce((select pg_catalog.bool_and(
      pg_catalog.jsonb_typeof(value) = 'string' and key = any(array[
        'adigun-city-contract','adigun-city-best-times','adigun-city-discoveries',
        'adigun-city-roam','adigun-city-active-run','adigun-city-parked-shuttle',
        'adigun-city-active-driving-trial','adigun-city-workshop-restored',
        'adigun-city-workshop-service','adigun-city-clinic-driving-best',
        'adigun-city-depot-driving-best'
      ]::text[])) from pg_catalog.jsonb_each(state)), true)
  end;
$$;
revoke all on function adigungamesbank_preview_private.proposed_city_state_shape(jsonb) from public, anon, authenticated;

create table adigungamesbank_preview_private.native_save_slots (
  id uuid primary key,
  user_id uuid not null references adigungamesbank_preview_private.product_accounts(user_id) on delete cascade,
  game_id text not null check (game_id = 'game26'),
  codec_id text not null check (codec_id = 'adigun-city-native-v1'),
  name text not null,
  native_state jsonb not null,
  revision bigint not null default 1 check (revision > 0),
  created_at timestamptz not null default pg_catalog.clock_timestamp(),
  updated_at timestamptz not null default pg_catalog.clock_timestamp(),
  check (pg_catalog.char_length(name) between 1 and 120),
  check (pg_catalog.octet_length(name) <= 480),
  check (name !~ '^[[:space:]]*$' and name !~ '[[:cntrl:]]'),
  check (adigungamesbank_preview_private.proposed_city_state_shape(native_state)),
  check (updated_at >= created_at),
  unique (user_id,id)
);
create index adigungamesbank_preview_native_slots_owner_recent
  on adigungamesbank_preview_private.native_save_slots(user_id,updated_at desc,id);

-- Proposed bounded idempotency receipts. Mutation RPC design must bind an
-- operation to trusted owner, target, action and exact request before granting
-- execution. No passwords, email codes, provider tokens or native payload here.
create table adigungamesbank_preview_private.native_mutation_receipts (
  user_id uuid not null references adigungamesbank_preview_private.product_accounts(user_id) on delete cascade,
  operation_id uuid not null,
  operation_kind text not null check (operation_kind in ('profile-update','slot-create','slot-update','slot-rename','slot-delete')),
  target_id uuid,
  request_fingerprint bytea not null check (pg_catalog.octet_length(request_fingerprint) = 32),
  result_revision bigint check (result_revision > 0),
  completed_at timestamptz not null default pg_catalog.clock_timestamp(),
  primary key(user_id,operation_id)
);
create index adigungamesbank_preview_native_receipts_cleanup
  on adigungamesbank_preview_private.native_mutation_receipts(completed_at,user_id,operation_id);

alter table adigungamesbank_preview_private.profiles enable row level security;
alter table adigungamesbank_preview_private.native_save_slots enable row level security;
alter table adigungamesbank_preview_private.native_mutation_receipts enable row level security;
revoke all on adigungamesbank_preview_private.profiles,
  adigungamesbank_preview_private.native_save_slots,
  adigungamesbank_preview_private.native_mutation_receipts from public, anon, authenticated;

-- No direct browser policies/grants. Worker-proof + live product/provider
-- session RPCs and exact revision/idempotency behavior remain separately
-- reviewable source prerequisites; this table proposal alone enables nothing.
commit;
