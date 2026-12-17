-- Candidate migration; apply in staging before publishing the frontend.
begin;
create table public.user_blocks (
 blocker_id uuid not null references auth.users(id) on delete cascade,
 blocked_id uuid not null references auth.users(id) on delete cascade,
 created_at timestamptz not null default now(),
 primary key(blocker_id,blocked_id),
 check(blocker_id<>blocked_id)
);
alter table public.user_blocks enable row level security;
revoke all on public.user_blocks from public,anon,authenticated;
create policy user_blocks_no_direct_access on public.user_blocks for select to authenticated using (false);
create function private.mf_pair_blocked(a uuid,b uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.user_blocks x where (x.blocker_id=a and x.blocked_id=b) or (x.blocker_id=b and x.blocked_id=a))
$$;
revoke all on function private.mf_pair_blocked(uuid,uuid) from public,anon,authenticated;
create function public.my_conversation_block_state(p_conversation_id uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare actor uuid:=auth.uid(); other_id uuid;
begin
 select case when client_id=actor then provider_id else client_id end into other_id
 from public.conversations where id=p_conversation_id and actor in (client_id,provider_id);
 if actor is null or other_id is null then raise exception 'Conversa indisponível' using errcode='42501'; end if;
 return jsonb_build_object('mine',exists(select 1 from public.user_blocks where blocker_id=actor and blocked_id=other_id),'blocked',private.mf_pair_blocked(actor,other_id));
end $$;
revoke all on function public.my_conversation_block_state(uuid) from public,anon,authenticated;
grant execute on function public.my_conversation_block_state(uuid) to authenticated;
create function public.set_my_conversation_block(p_conversation_id uuid,p_block boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); other_id uuid;
begin
 select case when client_id=actor then provider_id else client_id end into other_id
 from public.conversations where id=p_conversation_id and actor in (client_id,provider_id);
 if actor is null or other_id is null or p_block is null then raise exception 'Conversa indisponível' using errcode='42501'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(least(actor,other_id)::text||greatest(actor,other_id)::text,0));
 if p_block then
  insert into public.user_blocks(blocker_id,blocked_id) values(actor,other_id) on conflict do nothing;
 else
  delete from public.user_blocks where blocker_id=actor and blocked_id=other_id;
 end if;
 return public.my_conversation_block_state(p_conversation_id);
end $$;
revoke all on function public.set_my_conversation_block(uuid,boolean) from public,anon,authenticated;
grant execute on function public.set_my_conversation_block(uuid,boolean) to authenticated;
create function private.mf_guard_blocked_messages() returns trigger
language plpgsql security definer set search_path='' as $$
declare a uuid; b uuid;
begin
 select client_id,provider_id into a,b from public.conversations where id=new.conversation_id;
 if a is null or b is null then raise exception 'Conversa indisponível' using errcode='42501'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(least(a,b)::text||greatest(a,b)::text,0));
 if private.mf_pair_blocked(a,b) then raise exception 'Envio indisponível para este contato.' using errcode='42501'; end if;
 return new;
end $$;
revoke all on function private.mf_guard_blocked_messages() from public,anon,authenticated;
create trigger mf_guard_blocked_messages before insert on public.messages
for each row execute function private.mf_guard_blocked_messages();
commit;
