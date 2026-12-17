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

-- Retain daily pseudonyms for 90 days, then preserve only campaign totals.
create table if not exists private.promotion_event_totals (
 campaign_id uuid primary key references public.promotion_campaigns(id) on delete cascade,
 views bigint not null default 0 check(views>=0),
 clicks bigint not null default 0 check(clicks>=0)
);
alter table private.promotion_event_totals enable row level security;
revoke all on private.promotion_event_totals from public,anon,authenticated;
grant select on private.promotion_event_totals to authenticated;
create policy promotion_totals_owner on private.promotion_event_totals for select to authenticated
using(exists(select 1 from public.promotion_campaigns c where c.id=campaign_id and c.provider_id=(select auth.uid())));
create or replace function public.my_promotion_metrics()
returns table(campaign_id uuid,views bigint,clicks bigint) language sql stable security invoker set search_path='' as $$
 select m.campaign_id,sum(m.views)::bigint,sum(m.clicks)::bigint from (
  select e.campaign_id,count(*) filter(where e.kind='view') as views,count(*) filter(where e.kind='contact') as clicks
  from public.promotion_events e join public.promotion_campaigns c on c.id=e.campaign_id where c.provider_id=(select auth.uid()) group by e.campaign_id
  union all
  select t.campaign_id,t.views,t.clicks from private.promotion_event_totals t join public.promotion_campaigns c on c.id=t.campaign_id where c.provider_id=(select auth.uid())
 ) m group by m.campaign_id
$$;
create function private.archive_old_promotion_events() returns void language sql security invoker set search_path='' as $$
 with aged as (
  delete from public.promotion_events where day < (now() at time zone 'America/Sao_Paulo')::date-90 returning campaign_id,kind
 )
 insert into private.promotion_event_totals as totals(campaign_id,views,clicks)
 select a.campaign_id,count(*) filter(where a.kind='view'),count(*) filter(where a.kind='contact') from aged a group by a.campaign_id
 on conflict(campaign_id) do update set views=totals.views+excluded.views,clicks=totals.clicks+excluded.clicks
$$;
revoke all on function private.archive_old_promotion_events() from public,anon,authenticated;
select cron.schedule('mandafazer-promotion-retention','23 5 * * *','select private.archive_old_promotion_events()');

