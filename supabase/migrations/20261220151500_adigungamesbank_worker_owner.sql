-- Additive product-local Worker gateway. Existing account schema is a prerequisite.
-- Installation requires central review; never replay the baseline migration.
begin;
create function public.adigungamesbank_worker_session_owner(worker_proof text, owner_id uuid, provider_session_id uuid, revoke_session boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare resolved uuid; deadline timestamptz;
begin
  if adigungamesbank_private.worker_is_authorized(worker_proof) is not true then return null; end if;
  select verified.user_id, least(verified.expires_at, coalesce(provider.not_after,'infinity'::timestamptz)) into resolved,deadline
  from adigungamesbank_private.verified_sessions verified
  join adigungamesbank_private.product_accounts account on account.user_id=verified.user_id
  join auth.users identity on identity.id=verified.user_id and identity.email_confirmed_at is not null and identity.is_anonymous is not true
  join auth.sessions provider on provider.id=verified.session_id and provider.user_id=verified.user_id
  where verified.user_id=owner_id and verified.session_id=provider_session_id
    and verified.expires_at>pg_catalog.statement_timestamp()
    and (provider.not_after is null or provider.not_after>pg_catalog.statement_timestamp());
  if resolved is not null and revoke_session then
    delete from adigungamesbank_private.verified_sessions
    where user_id=resolved and session_id=provider_session_id;
  end if;
  if resolved is null then return null; end if;
  return pg_catalog.jsonb_build_object('userId',resolved,'expiresAtMs',(extract(epoch from deadline)*1000)::bigint,'serverNowMs',(extract(epoch from pg_catalog.statement_timestamp())*1000)::bigint);
end;
$$;
revoke all on function public.adigungamesbank_worker_session_owner(text,uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.adigungamesbank_worker_session_owner(text,uuid,uuid,boolean) to anon;
comment on function public.adigungamesbank_worker_session_owner(text,uuid,uuid,boolean) is 'Product Worker proof gateway; no direct browser table access; null for absent, revoked or expired product/provider session.';
commit;
