create function public.publish_my_service_request(p_request_id uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); r public.service_requests%rowtype;
begin
 if actor is null or not private.has_account_role('client') then raise exception 'Entre com uma conta de cliente.' using errcode='42501'; end if;
 select * into r from public.service_requests where id=p_request_id for update;
 if r.client_id is distinct from actor then raise exception 'Pedido indisponível.' using errcode='42501'; end if;
 if r.status='published' then return true; end if;
 if r.status<>'draft' then raise exception 'Pedido não pode ser publicado.' using errcode='22023'; end if;
 if exists(select 1 from public.request_attachments a where a.request_id=r.id and (split_part(a.storage_path,'/',1)<>actor::text or split_part(a.storage_path,'/',2)<>r.id::text or not exists(select 1 from storage.objects o where o.bucket_id='request-files' and o.name=a.storage_path))) then raise exception 'Há anexos pendentes. Revise os arquivos.' using errcode='22023'; end if;
 update public.service_requests set status='published',updated_at=now() where id=r.id;
 return true;
end $$;
revoke all on function public.publish_my_service_request(uuid) from public,anon,authenticated;
grant execute on function public.publish_my_service_request(uuid) to authenticated;
