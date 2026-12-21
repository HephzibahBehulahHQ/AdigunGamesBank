-- PROPOSAL ONLY: the missing gateway in this product's existing PREVIEW scope.
-- Root must confirm it remains absent. Never replay the installed account
-- baseline/production owner migration, replace proofs, or apply to another scope.
begin;
create function public.adigungamesbank_preview_worker_session_owner(worker_proof text, owner_id uuid, provider_session_id uuid, revoke_session boolean default false)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare resolved uuid; deadline timestamptz; checked_at timestamptz;
begin
  if adigungamesbank_preview_private.worker_is_authorized(worker_proof) is not true then return null; end if;
  -- Take the revocation lock first; concurrent revocations cannot upgrade two
  -- shared locks on the same row. The subsequent join still checks live scope.
  if revoke_session then
    perform 1 from adigungamesbank_preview_private.verified_sessions
      where user_id=owner_id and session_id=provider_session_id for update;
  end if;
  select verified.user_id,least(verified.expires_at,coalesce(provider.not_after,'infinity'::timestamptz)) into resolved,deadline
    from adigungamesbank_preview_private.verified_sessions verified
    join adigungamesbank_preview_private.product_accounts account on account.user_id=verified.user_id
    join auth.users identity on identity.id=verified.user_id and identity.email_confirmed_at is not null and identity.is_anonymous is not true
    join auth.sessions provider on provider.id=verified.session_id and provider.user_id=verified.user_id
    where verified.user_id=owner_id and verified.session_id=provider_session_id
    for share of verified,account,identity,provider;
  checked_at=pg_catalog.clock_timestamp();
  if resolved is null or deadline is null or not pg_catalog.isfinite(deadline) or deadline<=checked_at then return null; end if;
  if revoke_session then
    delete from adigungamesbank_preview_private.verified_sessions where user_id=resolved and session_id=provider_session_id;
  end if;
  return pg_catalog.jsonb_build_object('userId',resolved,'expiresAtMs',(extract(epoch from deadline)*1000)::bigint,'serverNowMs',(extract(epoch from checked_at)*1000)::bigint);
end;
$$;
revoke all on function public.adigungamesbank_preview_worker_session_owner(text,uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.adigungamesbank_preview_worker_session_owner(text,uuid,uuid,boolean) to anon;
comment on function public.adigungamesbank_preview_worker_session_owner(text,uuid,uuid,boolean) is 'Product-owned preview Worker gateway; existing preview proof and live verified provider session required; no direct browser tables.';
commit;
