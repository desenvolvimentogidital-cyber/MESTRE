-- Defense in depth: private tables have no anonymous access policy.
revoke all privileges on table public.admin_members,public.conversations,public.favorites,public.messages,public.mf_push_devices,public.mf_push_jobs,public.mf_push_public_config,public.notifications,public.profiles,public.promotion_campaigns,public.promotion_events,public.proposals,public.reports,public.request_attachments,public.service_requests,public.support_tickets,public.verification_requests from anon;
-- Public reviews need display fields and filters, not private client/request IDs.
revoke all privileges on table public.reviews from anon;
grant select(id,rating,comment,created_at,provider_id,is_visible) on public.reviews to anon;
-- A client can create a review, but cannot set moderation flags or timestamps.
revoke insert,update,delete,truncate,references,trigger on public.reviews from authenticated;
grant insert(request_id,client_id,provider_id,rating,comment) on public.reviews to authenticated;
-- Conversations have no UPDATE policy; changes are handled by authorized RPCs.
revoke update,delete,truncate,references,trigger on public.conversations from authenticated;

