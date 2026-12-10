begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('seattle-checkins', 'seattle-checkins', false, 4194304, array['image/jpeg'])
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.seattle_checkins (
  id uuid primary key default gen_random_uuid(),
  visitor_id uuid not null unique references auth.users (id) on delete cascade,
  photo_path text not null unique,
  submitted_at timestamptz not null default now(),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  check (photo_path = visitor_id::text || '/seattle.jpg')
);

alter table public.seattle_checkins enable row level security;
revoke all on public.seattle_checkins from public, anon, authenticated;

create index if not exists seattle_approved_recent
  on public.seattle_checkins (submitted_at desc) where status = 'approved';

create or replace function public.submit_seattle_checkin()
returns date
language plpgsql security definer set search_path = ''
as $$
declare
  visitor uuid := auth.uid();
  photo text := visitor::text || '/seattle.jpg';
  receipt date;
begin
  if visitor is null then
    raise exception 'A visitor session is required' using errcode = '42501';
  end if;

  if not exists (
    select 1 from storage.objects
    where bucket_id = 'seattle-checkins' and name = photo and owner_id = visitor::text
  ) then
    raise exception 'Upload a photo first' using errcode = '22023';
  end if;

  insert into public.seattle_checkins (visitor_id, photo_path) values (visitor, photo)
  on conflict (visitor_id) do nothing;

  select (submitted_at at time zone 'America/Los_Angeles')::date
  into receipt from public.seattle_checkins where visitor_id = visitor;
  return receipt;
end;
$$;

create or replace function public.seattle_checkin_receipt()
returns date
language sql stable security definer set search_path = ''
as $$
  select (submitted_at at time zone 'America/Los_Angeles')::date
  from public.seattle_checkins where visitor_id = auth.uid();
$$;

create or replace function public.approved_seattle_checkins()
returns table (photo_path text, submitted_on date)
language sql stable security definer set search_path = ''
as $$
  select c.photo_path, (c.submitted_at at time zone 'America/Los_Angeles')::date
  from public.seattle_checkins c
  where c.status = 'approved'
  order by c.submitted_at desc, c.id
  limit 24;
$$;

create or replace function public.seattle_photo_is_approved(object_name text)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.seattle_checkins
    where photo_path = object_name and status = 'approved'
  );
$$;

revoke all on function public.submit_seattle_checkin() from public, anon, authenticated;
revoke all on function public.seattle_checkin_receipt() from public, anon, authenticated;
revoke all on function public.approved_seattle_checkins() from public, anon, authenticated;
revoke all on function public.seattle_photo_is_approved(text) from public, anon, authenticated;
grant execute on function public.submit_seattle_checkin() to authenticated;
grant execute on function public.seattle_checkin_receipt() to authenticated;
grant execute on function public.approved_seattle_checkins() to anon, authenticated;
grant execute on function public.seattle_photo_is_approved(text) to anon, authenticated;

drop policy if exists seattle_upload_own_photo on storage.objects;
create policy seattle_upload_own_photo on storage.objects for insert to authenticated
with check (
  bucket_id = 'seattle-checkins'
  and name = (select auth.uid()::text) || '/seattle.jpg'
);

drop policy if exists seattle_read_approved_photos on storage.objects;
create policy seattle_read_approved_photos on storage.objects for select to anon, authenticated
using (
  bucket_id = 'seattle-checkins'
  and public.seattle_photo_is_approved(name)
);

commit;
