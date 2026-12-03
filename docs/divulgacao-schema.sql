-- REVIEW AND APPLY IN STAGING FIRST. No payment is collected by this module.
begin;
create table public.promotion_campaigns (
 id uuid primary key default gen_random_uuid(),
 provider_id uuid not null references public.provider_profiles(user_id) on delete cascade,
 tier smallint not null check(tier between 1 and 3),
 price_cents integer generated always as (case tier when 1 then 990 when 2 then 1990 else 3990 end) stored,
 duration_days integer generated always as (case tier when 1 then 7 when 2 then 15 else 30 end) stored,
 status text not null default 'pending' check(status in ('pending','active','cancelled')),
 created_at timestamptz not null default now(),
 starts_at timestamptz, ends_at timestamptz,
 check ((starts_at is null and ends_at is null) or (starts_at is not null and ends_at>starts_at))
);
create unique index promotion_one_pending on public.promotion_campaigns(provider_id) where status='pending';
create index promotion_provider_dates on public.promotion_campaigns(provider_id,ends_at);
alter table public.promotion_campaigns enable row level security;
revoke all on public.promotion_campaigns from anon,authenticated;
grant select on public.promotion_campaigns to authenticated;
grant insert(provider_id,tier),update(status) on public.promotion_campaigns to authenticated;
create policy promotion_read on public.promotion_campaigns for select to authenticated using(provider_id=(select auth.uid()) or exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())));
create policy promotion_request on public.promotion_campaigns for insert to authenticated with check(provider_id=(select auth.uid()) and status='pending' and exists(select 1 from public.provider_profiles p where p.user_id=(select auth.uid()) and p.is_active and not p.is_suspended));
create policy promotion_admin_update on public.promotion_campaigns for update to authenticated using(exists(select 1 from public.admin_members a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())));
create function private.promotion_status_change() returns trigger language plpgsql security invoker set search_path='' as $$
begin
 if old.status='pending' and new.status='active' then
  perform pg_advisory_xact_lock(hashtextextended(new.provider_id::text,0));
  if exists(select 1 from public.promotion_campaigns c where c.provider_id=new.provider_id and c.status='active' and c.ends_at>now()) then raise exception 'Já existe uma campanha ativa'; end if;
  if not exists(select 1 from public.provider_profiles p where p.user_id=new.provider_id and p.is_active and not p.is_suspended) then raise exception 'Perfil indisponível'; end if;
  new.starts_at:=now();new.ends_at:=now()+make_interval(days=>case new.tier when 1 then 7 when 2 then 15 else 30 end);
 elsif old.status in ('pending','active') and new.status='cancelled' then null;
 else raise exception 'Transição inválida';
 end if;
 return new;
end $$;
create trigger promotion_status before update of status on public.promotion_campaigns for each row execute function private.promotion_status_change();

create table public.promotion_events (
 campaign_id uuid not null references public.promotion_campaigns(id) on delete cascade,
 session_id uuid not null,
 day date not null,
 kind text not null check(kind in ('view','contact')),
 primary key(campaign_id,session_id,day,kind)
);
alter table public.promotion_events enable row level security;
revoke all on public.promotion_events from anon,authenticated;
grant select(campaign_id,kind) on public.promotion_events to authenticated;
create policy promotion_events_owner on public.promotion_events for select to authenticated using(exists(select 1 from public.promotion_campaigns c where c.id=campaign_id and c.provider_id=(select auth.uid())));
create function public.my_promotion_metrics() returns table(campaign_id uuid,views bigint,clicks bigint) language sql stable security invoker set search_path='' as $$
 select e.campaign_id,count(*) filter(where e.kind='view'),count(*) filter(where e.kind='contact')
 from public.promotion_events e join public.promotion_campaigns c on c.id=e.campaign_id where c.provider_id=(select auth.uid()) group by e.campaign_id
$$;
revoke all on function public.my_promotion_metrics() from public,anon;
grant execute on function public.my_promotion_metrics() to authenticated;
-- Anonymous impressions are estimates; no personal identifiers beyond a random session UUID.
create function private.record_promotion_event(p_provider uuid,p_session uuid,p_kind text) returns void language sql security definer set search_path='' as $$
 insert into public.promotion_events(campaign_id,session_id,day,kind)
 select c.id,p_session,(now() at time zone 'America/Sao_Paulo')::date,p_kind
 from public.promotion_campaigns c join public.provider_profiles p on p.user_id=c.provider_id
 where c.provider_id=p_provider and p.is_active and not p.is_suspended and c.status='active' and c.starts_at<=now() and c.ends_at>now()
 and p_session is not null and p_kind in ('view','contact') and (auth.uid() is null or auth.uid()<>p_provider)
 on conflict do nothing
$$;
revoke all on function private.record_promotion_event(uuid,uuid,text) from public;
grant usage on schema private to anon,authenticated;
grant execute on function private.record_promotion_event(uuid,uuid,text) to anon,authenticated;
create function public.record_promotion_event(p_provider uuid,p_session uuid,p_kind text) returns void language sql security invoker set search_path='' as $$ select private.record_promotion_event(p_provider,p_session,p_kind) $$;
revoke all on function public.record_promotion_event(uuid,uuid,text) from public;
grant execute on function public.record_promotion_event(uuid,uuid,text) to anon,authenticated;

create table public.partner_banners (
 id uuid primary key default gen_random_uuid(),company text not null check(length(company) between 1 and 80),
 headline text not null check(length(headline) between 1 and 140),
 target_url text not null check(length(target_url)<=500 and target_url ~ '^https://[A-Za-z0-9][^[:space:]]+$'),
 starts_at timestamptz not null default now(), ends_at timestamptz not null, enabled boolean not null default true,
 check(ends_at>starts_at)
);
alter table public.partner_banners enable row level security;
revoke all on public.partner_banners from anon,authenticated;
grant select,insert,update on public.partner_banners to authenticated;
grant select on public.partner_banners to anon;
create policy banner_public on public.partner_banners for select to anon,authenticated using(enabled and starts_at<=now() and ends_at>now());
create policy banner_admin_read on public.partner_banners for select to authenticated using(exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())));
create policy banner_admin_insert on public.partner_banners for insert to authenticated with check(exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())));
create policy banner_admin_update on public.partner_banners for update to authenticated using(exists(select 1 from public.admin_members a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.admin_members a where a.user_id=(select auth.uid())));
create function public.active_partner_banners() returns table(id uuid,company text,headline text,target_url text) language sql stable security invoker set search_path='' as $$
 select b.id,b.company,b.headline,b.target_url from public.partner_banners b where b.enabled and b.starts_at<=now() and b.ends_at>now() order by md5(b.id::text||current_date::text) limit 20
$$;
revoke all on function public.active_partner_banners() from public;
grant execute on function public.active_partner_banners() to anon,authenticated;

CREATE OR REPLACE FUNCTION public.search_promoted_professionals(p_query text DEFAULT ''::text, p_category_id uuid DEFAULT NULL::uuid, p_city text DEFAULT ''::text, p_limit integer DEFAULT 20, p_offset integer DEFAULT 0, p_home boolean DEFAULT false)
 RETURNS TABLE(user_id uuid, display_name text, bio text, city text, state text, years_experience integer, is_verified boolean, average_rating numeric, review_count integer, specialties text[], promotion_tier smallint)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
select pp.user_id,
       private.public_excerpt(pp.display_name,90),
       private.public_excerpt(pp.bio,220),
       pp.city,pp.state,pp.years_experience,pp.is_verified,pp.average_rating,pp.review_count,
       coalesce((
         select array_agg(sc.name order by sc.name)
         from public.provider_categories pc
         join public.service_categories sc on sc.id=pc.category_id and sc.is_active
         where pc.provider_id=pp.user_id
       ),array[]::text[])
       ||
       coalesce((
         select array_agg(private.public_excerpt(s.service,60) order by s.idx)
         from unnest(pp.services) with ordinality as s(service,idx)
         where length(btrim(s.service)) > 0
       ),array[]::text[]),
       coalesce(pc_active.tier,0::smallint)
from public.provider_profiles pp
left join lateral (select max(c.tier) as tier from public.promotion_campaigns c where c.provider_id=pp.user_id and c.status='active' and c.starts_at<=now() and c.ends_at>now() and (not p_home or c.tier>=2)) pc_active on true
where pp.is_active=true and pp.is_suspended=false
  and (
    p_category_id is null
    or exists (select 1 from public.provider_categories pc
        where pc.provider_id=pp.user_id and pc.category_id=p_category_id)
  )
  and (coalesce(btrim(p_city),'')='' or pp.city ilike '%'||left(btrim(p_city),80)||'%')
  and (coalesce(btrim(p_query),'')=''
    or pp.display_name ilike '%'||left(btrim(p_query),80)||'%'
    or coalesce(pp.bio,'') ilike '%'||left(btrim(p_query),80)||'%'
    or coalesce(pp.city,'') ilike '%'||left(btrim(p_query),80)||'%'
    or exists (
      select 1 from unnest(pp.services) as s(service)
      where s.service ilike '%'||left(btrim(p_query),80)||'%'
    )
    or exists (
      select 1 from public.provider_categories pc
      join public.service_categories sc on sc.id=pc.category_id and sc.is_active
      where pc.provider_id=pp.user_id and
        (sc.name ilike '%'||left(btrim(p_query),80)||'%'
         or (lower(btrim(p_query)) ~ '^pedreir|^alvenari|^obras?$' and sc.slug='reformas-construcao'))
    )
  )
order by coalesce(pc_active.tier,0) desc, case when pc_active.tier>0 then md5(pp.user_id::text || current_date::text) end, pp.is_verified desc,pp.review_count desc,pp.average_rating desc,pp.created_at desc,pp.user_id
limit least(greatest(coalesce(p_limit,20),1),50)
offset least(greatest(coalesce(p_offset,0),0),100000);
$function$;
revoke all on function public.search_promoted_professionals(text,uuid,text,integer,integer,boolean) from public;
grant execute on function public.search_promoted_professionals(text,uuid,text,integer,integer,boolean) to anon,authenticated;
commit;
