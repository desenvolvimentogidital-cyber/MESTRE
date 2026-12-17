alter table public.notifications drop constraint notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check(kind in ('new_request','new_proposal','proposal_accepted','proposal_rejected','new_message','service_completed','new_review','verification_update','report_update','push_test'));
create function private.request_my_push_test() returns text language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if actor is null or not exists(select 1 from public.profiles p where p.id=actor and p.account_type in ('client','provider')) then raise exception 'Acesso restrito' using errcode='42501'; end if;
 perform pg_advisory_xact_lock(hashtextextended('push-test:'||actor::text,0));
 if not exists(select 1 from public.mf_push_devices d where d.user_id=actor) then return 'no_device';end if;
 if exists(select 1 from public.notifications n where n.recipient_id=actor and n.kind='push_test' and n.created_at>now()-interval '5 minutes') then return 'rate_limit';end if;
 insert into public.notifications(recipient_id,kind,title,body) values(actor,'push_test','Teste de notificação','Este é um teste do MandaFazer. Nenhum pedido ou mensagem foi criado.');
 return 'queued';
end $$;
revoke all on function private.request_my_push_test() from public,anon,authenticated;
grant execute on function private.request_my_push_test() to authenticated;
create function public.request_my_push_test() returns text language sql security invoker set search_path='' as $$ select private.request_my_push_test() $$;
revoke all on function public.request_my_push_test() from public,anon,authenticated;
grant execute on function public.request_my_push_test() to authenticated;
