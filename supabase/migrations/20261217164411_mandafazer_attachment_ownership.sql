create policy request_files_owner_read on storage.objects for select to authenticated
using (bucket_id='request-files' and (storage.foldername(name))[1]=(select auth.uid())::text);
alter policy attachments_insert_request_owner on public.request_attachments
with check (exists(select 1 from public.service_requests r where r.id=request_attachments.request_id and r.client_id=(select auth.uid()) and split_part(request_attachments.storage_path,'/',1)=r.client_id::text and split_part(request_attachments.storage_path,'/',2)=r.id::text and split_part(request_attachments.storage_path,'/',3)<>''));
alter policy attachments_read_request_access on public.request_attachments
using (exists(select 1 from public.service_requests r where r.id=request_attachments.request_id and split_part(request_attachments.storage_path,'/',1)=r.client_id::text and split_part(request_attachments.storage_path,'/',2)=r.id::text and (r.client_id=(select auth.uid()) or (r.status='published' and exists(select 1 from public.provider_profiles pp where pp.user_id=(select auth.uid()) and pp.is_active and not pp.is_suspended)) or (r.status in ('in_progress','completed') and exists(select 1 from public.conversations c where c.request_id=r.id and c.provider_id=(select auth.uid()))))));
alter policy request_files_participant_read on storage.objects
using (bucket_id='request-files' and exists(select 1 from public.request_attachments a where a.storage_path=objects.name));
