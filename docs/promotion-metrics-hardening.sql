-- Count authenticated viewers only; ignore client-supplied session identifiers.
-- Keep signature for old installed PWAs. Anonymous browsing remains unchanged.
create or replace function private.record_promotion_event(p_provider uuid,p_session uuid,p_kind text)
returns void language sql security definer set search_path='' as $$
 insert into public.promotion_events(campaign_id,session_id,day,kind)
 select c.id,md5(auth.uid()::text||':'||c.id::text||':'||(now() at time zone 'America/Sao_Paulo')::date::text)::uuid,
 (now() at time zone 'America/Sao_Paulo')::date,p_kind
 from public.promotion_campaigns c
 join public.provider_profiles p on p.user_id=c.provider_id
 where c.provider_id=p_provider and p.is_active and not p.is_suspended
 and c.status='active' and c.starts_at<=now() and c.ends_at>now()
 and auth.uid() is not null and auth.uid()<>p_provider and p_kind in ('view','contact')
 and exists(select 1 from public.profiles a where a.id=auth.uid() and a.account_type in ('client','provider'))
 on conflict do nothing
$$;
