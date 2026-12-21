-- PROPOSAL ONLY. Requires this product's new native tables, not baseline replay.
-- No policy row/default limits are installed: missing configuration fails closed.
-- Root must review explicit capacities/retention and reserve hosted capacity.
begin;
create table adigungamesbank_preview_private.native_saving_policy (
  singleton boolean primary key check(singleton),
  owner_slots_limit integer not null check(owner_slots_limit between 1 and 100),
  owner_receipts_limit integer not null check(owner_receipts_limit between 1 and 10000),
  total_slots_limit integer not null check(total_slots_limit between 1 and 100000),
  total_profiles_limit integer not null check(total_profiles_limit between 1 and 100000),
  total_receipts_limit integer not null check(total_receipts_limit between 1 and 1000000),
  native_bytes_limit bigint not null check(native_bytes_limit between 1 and 1073741824),
  receipt_retention_seconds integer not null check(receipt_retention_seconds between 86400 and 2592000),
  used_slots bigint not null default 0 check(used_slots between 0 and total_slots_limit),
  used_profiles bigint not null default 0 check(used_profiles between 0 and total_profiles_limit),
  used_receipts bigint not null default 0 check(used_receipts between 0 and total_receipts_limit),
  used_native_bytes bigint not null default 0 check(used_native_bytes between 0 and native_bytes_limit)
);
alter table adigungamesbank_preview_private.native_saving_policy enable row level security;
revoke all on adigungamesbank_preview_private.native_saving_policy from public,anon,authenticated;

create function adigungamesbank_preview_private.enforce_native_saving_policy()
returns trigger language plpgsql volatile security invoker set search_path = ''
as $$
declare policy adigungamesbank_preview_private.native_saving_policy%rowtype;
  slots_delta bigint=0; profiles_delta bigint=0; receipts_delta bigint=0; bytes_delta bigint=0; owner_count bigint;
begin
  if tg_table_schema<>'adigungamesbank_preview_private' then raise exception using errcode='GB007'; end if;
  select * into policy from adigungamesbank_preview_private.native_saving_policy where singleton for update;
  if not found then raise exception using errcode='GB007'; end if;
  if tg_op='UPDATE' and new.user_id is distinct from old.user_id then raise exception using errcode='GB002'; end if;
  if tg_table_name='native_mutation_receipts' then
    if tg_op='INSERT' then
      -- Lock before checking existing receipts. A concurrent cleanup cannot turn
      -- an ON CONFLICT replay into an uncounted insertion after the check.
      perform 1 from adigungamesbank_preview_private.native_mutation_receipts where user_id=new.user_id and operation_id=new.operation_id for key share;
      if found then return new; end if;
      select count(*) into owner_count from adigungamesbank_preview_private.native_mutation_receipts where user_id=new.user_id;
      if owner_count>=policy.owner_receipts_limit then raise exception using errcode='GB006'; end if;
      receipts_delta=1;
    elsif tg_op='DELETE' then receipts_delta=-1;
    end if;
  elsif tg_table_name='profiles' then
    if tg_op='INSERT' then
      perform 1 from adigungamesbank_preview_private.profiles where user_id=new.user_id for key share;
      if found then return new; end if;
      profiles_delta=1;
    elsif tg_op='DELETE' then profiles_delta=-1;
    end if;
  elsif tg_table_name='native_save_slots' then
    if tg_op='INSERT' then
      select count(*) into owner_count from adigungamesbank_preview_private.native_save_slots where user_id=new.user_id;
      if owner_count>=policy.owner_slots_limit then raise exception using errcode='GB006'; end if;
      slots_delta=1;bytes_delta=pg_catalog.octet_length(new.native_state::text);
    elsif tg_op='UPDATE' then
      if new.id is distinct from old.id then raise exception using errcode='GB002'; end if;
      bytes_delta=pg_catalog.octet_length(new.native_state::text)-pg_catalog.octet_length(old.native_state::text);
    elsif tg_op='DELETE' then slots_delta=-1;bytes_delta=-pg_catalog.octet_length(old.native_state::text);
    end if;
  else raise exception using errcode='GB007';
  end if;
  if policy.used_slots+slots_delta>policy.total_slots_limit or policy.used_profiles+profiles_delta>policy.total_profiles_limit
    or policy.used_receipts+receipts_delta>policy.total_receipts_limit or policy.used_native_bytes+bytes_delta>policy.native_bytes_limit then
    raise exception using errcode='GB006';
  end if;
  if policy.used_slots+slots_delta<0 or policy.used_profiles+profiles_delta<0 or policy.used_receipts+receipts_delta<0 or policy.used_native_bytes+bytes_delta<0 then
    raise exception using errcode='GB007';
  end if;
  update adigungamesbank_preview_private.native_saving_policy set used_slots=used_slots+slots_delta,used_profiles=used_profiles+profiles_delta,
    used_receipts=used_receipts+receipts_delta,used_native_bytes=used_native_bytes+bytes_delta where singleton;
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function adigungamesbank_preview_private.enforce_native_saving_policy() from public,anon,authenticated;
create trigger native_receipt_policy before insert or update or delete on adigungamesbank_preview_private.native_mutation_receipts
  for each row execute function adigungamesbank_preview_private.enforce_native_saving_policy();
create trigger native_profile_policy before insert or update or delete on adigungamesbank_preview_private.profiles
  for each row execute function adigungamesbank_preview_private.enforce_native_saving_policy();
create trigger native_slot_policy before insert or update or delete on adigungamesbank_preview_private.native_save_slots
  for each row execute function adigungamesbank_preview_private.enforce_native_saving_policy();

-- Root-owned scheduled maintenance only. Never delete profiles/native slots.
-- Retention is at least24h, beyond the existing8h selected Worker session;
-- exact prepared UI actions cannot cross a new selected account generation.
create function adigungamesbank_preview_private.prune_native_progress_receipts(batch_size integer default 1000)
returns bigint language plpgsql volatile security invoker set search_path = ''
as $$
declare policy adigungamesbank_preview_private.native_saving_policy%rowtype; removed bigint;
begin
  if batch_size is null or batch_size<1 or batch_size>1000 then raise exception using errcode='GB002'; end if;
  select * into policy from adigungamesbank_preview_private.native_saving_policy where singleton for update;
  if not found then raise exception using errcode='GB007'; end if;
  delete from adigungamesbank_preview_private.native_mutation_receipts receipt using (
    select user_id,operation_id from adigungamesbank_preview_private.native_mutation_receipts
      where completed_at<pg_catalog.clock_timestamp()-pg_catalog.make_interval(secs=>policy.receipt_retention_seconds)
      order by completed_at,user_id,operation_id limit batch_size for update
  ) stale where receipt.user_id=stale.user_id and receipt.operation_id=stale.operation_id;
  get diagnostics removed=row_count;
  return removed;
end;
$$;
revoke all on function adigungamesbank_preview_private.prune_native_progress_receipts(integer) from public,anon,authenticated;
commit;
