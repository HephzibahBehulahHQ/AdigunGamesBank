-- PROPOSAL ONLY: no installation/activation without root's exact source review.
-- Prerequisites: existing account schema plus reviewed table proposal.
-- Worker must validate the actual native City codec before any save mutation.
-- This file neither installs its prerequisites nor enables a Worker route/flag.
begin;
create function adigungamesbank_preview_private.progress_session_authorized(worker_proof text,owner_id uuid,provider_session_id uuid)
returns boolean language plpgsql volatile security invoker set search_path = ''
as $$
declare product_deadline timestamptz; provider_deadline timestamptz;
begin
  if adigungamesbank_preview_private.worker_is_authorized(worker_proof) is not true then return false; end if;
  select verified.expires_at,provider.not_after into product_deadline,provider_deadline from adigungamesbank_preview_private.verified_sessions verified
    join adigungamesbank_preview_private.product_accounts account on account.user_id=verified.user_id
    join auth.users identity on identity.id=verified.user_id
    join auth.sessions provider on provider.id=verified.session_id and provider.user_id=verified.user_id
    where verified.user_id=owner_id and verified.session_id=provider_session_id
      and identity.email_confirmed_at is not null and identity.is_anonymous is not true
    for share of verified,account,identity,provider;
  return found and product_deadline>pg_catalog.clock_timestamp() and (provider_deadline is null or provider_deadline>pg_catalog.clock_timestamp());
end;
$$;
revoke all on function adigungamesbank_preview_private.progress_session_authorized(text,uuid,uuid) from public,anon,authenticated;

create function public.adigungamesbank_preview_native_progress(worker_proof text,owner_id uuid,provider_session_id uuid,operation text,input jsonb default '{}'::jsonb)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  allowed text[]; op_id uuid; target uuid; wanted bigint; fingerprint bytea;
  receipt adigungamesbank_preview_private.native_mutation_receipts%rowtype;
  saved_slot adigungamesbank_preview_private.native_save_slots%rowtype;
  saved_profile adigungamesbank_preview_private.profiles%rowtype;
  changed bigint; inserted uuid; answer jsonb; before_time timestamptz; before_id uuid;
begin
  if adigungamesbank_preview_private.progress_session_authorized(worker_proof,owner_id,provider_session_id) is not true then
    return pg_catalog.jsonb_build_object('error','account-authority-ended');
  end if;
  if not exists(select 1 from adigungamesbank_preview_private.native_saving_policy where singleton) then return pg_catalog.jsonb_build_object('error','private-progress-unavailable'); end if;
  allowed=case operation
    when 'profile-read' then array[]::text[]
    when 'profile-update' then array['operationId','expectedRevision','displayName']
    when 'slot-list' then array['beforeUpdatedAt','beforeId']
    when 'slot-read' then array['id']
    when 'slot-create' then array['operationId','gameId','codecId','name','nativeState']
    when 'slot-update' then array['operationId','id','expectedRevision','name','nativeState']
    when 'slot-rename' then array['operationId','id','expectedRevision','name']
    when 'slot-delete' then array['operationId','id','expectedRevision']
    else null end;
  if allowed is null or pg_catalog.jsonb_typeof(input) is distinct from 'object' or exists(
    select 1 from pg_catalog.jsonb_object_keys(input) key where not(key=any(allowed))) then
    raise exception using errcode='GB002';
  end if;
  if operation='profile-read' then
    select pg_catalog.jsonb_build_object('profile',pg_catalog.jsonb_build_object(
      'displayName',profile.display_name,'revision',coalesce(profile.revision,0),
      'verifiedProductEmail',account.login_email)) into answer
    from adigungamesbank_preview_private.product_accounts account
    left join adigungamesbank_preview_private.profiles profile on profile.user_id=account.user_id
    where account.user_id=owner_id;
    if adigungamesbank_preview_private.progress_session_authorized(worker_proof,owner_id,provider_session_id) is not true then raise exception using errcode='GB001'; end if;
    return answer;
  elsif operation='slot-list' then
    if (input?'beforeUpdatedAt')<>(input?'beforeId') then raise exception using errcode='GB002'; end if;
    if input?'beforeUpdatedAt' then before_time=(input->>'beforeUpdatedAt')::timestamptz;before_id=(input->>'beforeId')::uuid;
      if before_time is null or before_id is null then raise exception using errcode='GB002'; end if;
    end if;
    select pg_catalog.jsonb_build_object('slots',coalesce(pg_catalog.jsonb_agg(item),'[]'::jsonb)) into answer from (
      select pg_catalog.jsonb_build_object('id',id,'name',name,'gameId',game_id,'codecId',codec_id,
        'revision',revision,'updatedAt',updated_at) item
      from adigungamesbank_preview_private.native_save_slots
      where user_id=owner_id and (before_time is null or updated_at<before_time or (updated_at=before_time and id>before_id))
      order by updated_at desc,id limit 50
    ) page;
    if adigungamesbank_preview_private.progress_session_authorized(worker_proof,owner_id,provider_session_id) is not true then raise exception using errcode='GB001'; end if;
    return answer;
  elsif operation='slot-read' then
    target=(input->>'id')::uuid;
    select * into saved_slot from adigungamesbank_preview_private.native_save_slots where id=target and user_id=owner_id for share;
    if not found then raise exception using errcode='GB003'; end if;
    if adigungamesbank_preview_private.progress_session_authorized(worker_proof,owner_id,provider_session_id) is not true then raise exception using errcode='GB001'; end if;
    return pg_catalog.jsonb_build_object('slot',pg_catalog.jsonb_build_object('id',saved_slot.id,'name',saved_slot.name,
      'gameId',saved_slot.game_id,'codecId',saved_slot.codec_id,'revision',saved_slot.revision,
      'updatedAt',saved_slot.updated_at,'nativeState',saved_slot.native_state));
  end if;
  if pg_catalog.jsonb_typeof(input->'operationId') is distinct from 'string' then raise exception using errcode='GB002'; end if;
  op_id=(input->>'operationId')::uuid;
  if operation not in ('profile-update','slot-create') then target=(input->>'id')::uuid;
    if target is null then raise exception using errcode='GB002'; end if;
  end if;
  if operation<>'slot-create' then
    if pg_catalog.jsonb_typeof(input->'expectedRevision') is distinct from 'number' then raise exception using errcode='GB002'; end if;
    wanted=(input->>'expectedRevision')::bigint;
    if wanted<0 or (operation<>'profile-update' and wanted=0) then raise exception using errcode='GB002'; end if;
  end if;
  fingerprint=pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.jsonb_build_object('operation',operation,'input',input)::text,'UTF8'));
  insert into adigungamesbank_preview_private.native_mutation_receipts(user_id,operation_id,operation_kind,target_id,request_fingerprint)
    values(owner_id,op_id,operation,target,fingerprint) on conflict do nothing returning operation_id into inserted;
  if inserted is null then
    select * into receipt from adigungamesbank_preview_private.native_mutation_receipts where user_id=owner_id and operation_id=op_id for update;
    if adigungamesbank_preview_private.progress_session_authorized(worker_proof,owner_id,provider_session_id) is not true then raise exception using errcode='GB001'; end if;
    if receipt.request_fingerprint is distinct from fingerprint or receipt.operation_kind<>operation or receipt.result_revision is null then raise exception using errcode='GB005'; end if;
    return pg_catalog.jsonb_build_object('acknowledged',true,'replayed',true,'id',receipt.target_id,'revision',receipt.result_revision);
  end if;
  if operation='profile-update' then
    if pg_catalog.jsonb_typeof(input->'displayName') is distinct from 'string' then raise exception using errcode='GB002'; end if;
    if wanted=0 then
      insert into adigungamesbank_preview_private.profiles(user_id,display_name) values(owner_id,input->>'displayName')
        on conflict do nothing returning revision into changed;
      if changed is null then raise exception using errcode='GB004'; end if;
    else
      select * into saved_profile from adigungamesbank_preview_private.profiles where user_id=owner_id for update;
      if not found or saved_profile.revision<>wanted then raise exception using errcode='GB004'; end if;
      if adigungamesbank_preview_private.progress_session_authorized(worker_proof,owner_id,provider_session_id) is not true then raise exception using errcode='GB001'; end if;
      update adigungamesbank_preview_private.profiles set display_name=input->>'displayName',revision=revision+1,updated_at=pg_catalog.clock_timestamp()
        where user_id=owner_id returning revision into changed;
    end if;
  elsif operation='slot-create' then
    if input->>'gameId' is distinct from 'game26' or input->>'codecId' is distinct from 'adigun-city-native-v1'
      or pg_catalog.jsonb_typeof(input->'name') is distinct from 'string' or not(input?'nativeState') then raise exception using errcode='GB002'; end if;
    target=pg_catalog.gen_random_uuid();
    insert into adigungamesbank_preview_private.native_save_slots(id,user_id,game_id,codec_id,name,native_state)
      values(target,owner_id,'game26','adigun-city-native-v1',input->>'name',input->'nativeState') returning revision into changed;
  else
    select * into saved_slot from adigungamesbank_preview_private.native_save_slots where id=target and user_id=owner_id for update;
    if not found then raise exception using errcode='GB003'; end if;
    if saved_slot.revision<>wanted then raise exception using errcode='GB004'; end if;
    if adigungamesbank_preview_private.progress_session_authorized(worker_proof,owner_id,provider_session_id) is not true then raise exception using errcode='GB001'; end if;
    if operation in ('slot-update','slot-rename') and pg_catalog.jsonb_typeof(input->'name') is distinct from 'string' then raise exception using errcode='GB002'; end if;
    if operation='slot-update' then
      if not(input?'nativeState') then raise exception using errcode='GB002'; end if;
      update adigungamesbank_preview_private.native_save_slots set name=input->>'name',native_state=input->'nativeState',revision=revision+1,updated_at=pg_catalog.clock_timestamp()
        where id=target and user_id=owner_id returning revision into changed;
    elsif operation='slot-rename' then
      update adigungamesbank_preview_private.native_save_slots set name=input->>'name',revision=revision+1,updated_at=pg_catalog.clock_timestamp()
        where id=target and user_id=owner_id returning revision into changed;
    elsif operation='slot-delete' then
      delete from adigungamesbank_preview_private.native_save_slots where id=target and user_id=owner_id;
      changed=saved_slot.revision+1;
    end if;
  end if;
  if adigungamesbank_preview_private.progress_session_authorized(worker_proof,owner_id,provider_session_id) is not true then raise exception using errcode='GB001'; end if;
  update adigungamesbank_preview_private.native_mutation_receipts set target_id=target,result_revision=changed,completed_at=pg_catalog.clock_timestamp()
    where user_id=owner_id and operation_id=op_id;
  return pg_catalog.jsonb_build_object('acknowledged',true,'replayed',false,'id',target,'revision',changed);
exception
  when sqlstate 'GB001' then return pg_catalog.jsonb_build_object('error','account-authority-ended');
  when sqlstate 'GB002' or invalid_text_representation or datetime_field_overflow or invalid_datetime_format or numeric_value_out_of_range then return pg_catalog.jsonb_build_object('error','invalid-request');
  when sqlstate 'GB003' then return pg_catalog.jsonb_build_object('error','slot-unavailable');
  when sqlstate 'GB004' then return pg_catalog.jsonb_build_object('error','revision-conflict');
  when sqlstate 'GB006' then return pg_catalog.jsonb_build_object('error','private-quota-exceeded');
  when sqlstate 'GB007' then return pg_catalog.jsonb_build_object('error','private-progress-unavailable');
  when sqlstate 'GB005' then return pg_catalog.jsonb_build_object('error','operation-conflict');
  when check_violation or not_null_violation then return pg_catalog.jsonb_build_object('error','invalid-native-or-profile-data');
  when unique_violation then return pg_catalog.jsonb_build_object('error','revision-conflict');
end;
$$;
revoke all on function public.adigungamesbank_preview_native_progress(text,uuid,uuid,text,jsonb) from public,anon,authenticated;
-- Proposed Worker proof gateway only. Never grant direct table access; a browser
-- anon/publishable key alone cannot pass the live proof/UID/session checks.
grant execute on function public.adigungamesbank_preview_native_progress(text,uuid,uuid,text,jsonb) to anon;
commit;
