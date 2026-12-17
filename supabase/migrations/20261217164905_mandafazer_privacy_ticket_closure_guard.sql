create or replace function public.admin_handle_support_ticket(p_ticket_id uuid,p_status text,p_note text default null) returns boolean
language plpgsql security definer set search_path='' as $$
declare ticket public.support_tickets%rowtype;
begin
 if not private.is_moderator() then raise exception 'Acesso administrativo restrito.' using errcode='42501'; end if;
 if p_status is null or p_status not in ('reviewing','resolved','closed') then raise exception 'Situação inválida.' using errcode='22023'; end if;
 if char_length(coalesce(p_note,''))>1200 then raise exception 'Observação muito longa.' using errcode='22023'; end if;
 select * into ticket from public.support_tickets where id=p_ticket_id for update;
 if not found then raise exception 'Solicitação não encontrada.' using errcode='P0002'; end if;
 if ticket.topic='privacy' and starts_with(ticket.message,'[EXCLUSÃO DE CONTA] ') and p_status in ('resolved','closed') and nullif(btrim(coalesce(p_note,'')),'') is null then
 raise exception 'Registre as providências ou justificativa antes de concluir a solicitação de exclusão.' using errcode='22023';
 end if;
 update public.support_tickets set status=p_status,admin_note=nullif(btrim(coalesce(p_note,'')),''),updated_at=now(),
 resolved_at=case when p_status in ('resolved','closed') then now() else null end,
 resolved_by=case when p_status in ('resolved','closed') then (select auth.uid()) else null end where id=p_ticket_id;
 return true;
end $$;
revoke all on function public.admin_handle_support_ticket(uuid,text,text) from public,anon;
grant execute on function public.admin_handle_support_ticket(uuid,text,text) to authenticated;
