
create extension if not exists pg_net;
create extension if not exists pg_cron;
create table public.mf_push_devices(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references public.profiles(id) on delete cascade,
 endpoint text not null unique check(length(endpoint)<=2048 and endpoint ~ '^https://(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)/'),
 p256dh text not null check(p256dh ~ '^[A-Za-z0-9_-]{80,100}$'),
 auth_key text not null check(auth_key ~ '^[A-Za-z0-9_-]{20,30}$'),
 created_at timestamptz not null default now()
);
alter table public.mf_push_devices enable row level security;
revoke all on public.mf_push_devices from public,anon,authenticated;
grant select,insert,delete on public.mf_push_devices to authenticated;
grant all on public.mf_push_devices to service_role;
create policy mf_push_own_read on public.mf_push_devices for select to authenticated using(user_id=(select auth.uid()));
create policy mf_push_own_insert on public.mf_push_devices for insert to authenticated with check(user_id=(select auth.uid()));
create policy mf_push_own_delete on public.mf_push_devices for delete to authenticated using(user_id=(select auth.uid()));
create index mf_push_devices_user on public.mf_push_devices(user_id);
create table public.mf_push_jobs(
 id uuid primary key default gen_random_uuid(),
 device_id uuid not null references public.mf_push_devices(id) on delete cascade,
 notification_id uuid not null references public.notifications(id) on delete cascade,
 created_at timestamptz not null default now(),
 next_attempt timestamptz not null default now(),
 attempts integer not null default 0,
 unique(device_id,notification_id)
);
alter table public.mf_push_jobs enable row level security;
revoke all on public.mf_push_jobs from public,anon,authenticated;
grant all on public.mf_push_jobs to service_role;
create index mf_push_jobs_due on public.mf_push_jobs(next_attempt);
create table public.mf_push_public_config(
 id boolean primary key default true check(id),
 public_key text not null check(public_key ~ '^[A-Za-z0-9_-]{80,100}$')
);
alter table public.mf_push_public_config enable row level security;
revoke all on public.mf_push_public_config from public,anon,authenticated;
grant select on public.mf_push_public_config to authenticated;
grant all on public.mf_push_public_config to service_role;
create policy mf_push_public_key_read on public.mf_push_public_config for select to authenticated using(true);
select vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'mf_push_worker_token');
create or replace function private.mf_enqueue_push() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.mf_push_jobs(device_id,notification_id)
 select id,NEW.id from public.mf_push_devices where user_id=NEW.recipient_id
 on conflict do nothing;
 return NEW;
end; $$;
revoke all on function private.mf_enqueue_push() from public,anon,authenticated;
create trigger mf_enqueue_push after insert on public.notifications for each row execute function private.mf_enqueue_push();
create or replace function public.mf_push_worker_config() returns jsonb language sql security definer set search_path='' as $$
select jsonb_build_object(
 'token',(select decrypted_secret from vault.decrypted_secrets where name='mf_push_worker_token'),
 'privateKey',(select decrypted_secret from vault.decrypted_secrets where name='mf_push_vapid_private'),
 'publicKey',(select public_key from public.mf_push_public_config where id)
);
$$;
revoke all on function public.mf_push_worker_config() from public,anon,authenticated;
grant execute on function public.mf_push_worker_config() to service_role;
create or replace function public.mf_push_initialize(p_public text,p_private text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform pg_advisory_xact_lock(612884903);
 if not exists(select 1 from public.mf_push_public_config where id) then
  perform vault.create_secret(p_private,'mf_push_vapid_private');
  insert into public.mf_push_public_config(id,public_key) values(true,p_public);
 end if;
end; $$;
revoke all on function public.mf_push_initialize(text,text) from public,anon,authenticated;
grant execute on function public.mf_push_initialize(text,text) to service_role;
create or replace function public.mf_push_claim() returns table(job_id uuid,device_id uuid,endpoint text,p256dh text,auth_key text,kind text,conversation_id uuid,request_id uuid,attempts integer) language sql set search_path='' as $$
 with picked as (
  select j.id from public.mf_push_jobs j join public.notifications n on n.id=j.notification_id
  where j.next_attempt<=now() and j.attempts<4 and j.created_at>now()-interval '1 day' and n.read_at is null
  order by j.next_attempt limit 30 for update of j skip locked
 ), claimed as (
  update public.mf_push_jobs j set attempts=j.attempts+1,next_attempt=now()+interval '5 minutes' from picked where j.id=picked.id returning j.*
 )
 select c.id,d.id,d.endpoint,d.p256dh,d.auth_key,n.kind,n.conversation_id,n.request_id,c.attempts
 from claimed c join public.mf_push_devices d on d.id=c.device_id
 join public.notifications n on n.id=c.notification_id and n.recipient_id=d.user_id;
$$;
revoke all on function public.mf_push_claim() from public,anon,authenticated;
grant execute on function public.mf_push_claim() to service_role;
