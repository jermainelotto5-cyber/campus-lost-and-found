-- CampusFind database (PostgreSQL on Supabase).
-- Already installed on the live project; run this only to build a new copy.

create table public.items (
  id                  uuid primary key default gen_random_uuid(),
  title               text not null,
  description         text,
  category            text not null default 'other' check (category in
                        ('electronics','clothing','accessories','books','keys',
                         'wallet','bag','sports','documents','other')),
  type                text not null default 'found' check (type in ('lost','found')),
  status              text not null default 'open'
                        check (status in ('open','claimed','returned','expired')),
  location            text not null,
  date                date,
  image_url           text,
  contact_name        text,
  contact_email       text,
  contact_phone       text,
  contact_visibility  text not null default 'admin_only' check (contact_visibility in ('public','admin_only')),
  returned_to_name    text,
  returned_to_email   text,
  returned_visibility text not null default 'admin_only' check (returned_visibility in ('public','admin_only')),
  created_by          text,
  created_at          timestamptz not null default now()
);

create table public.claims (
  id                uuid primary key default gen_random_uuid(),
  item_id           uuid not null references public.items (id) on delete cascade,
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  claimant_email    text not null,
  claimant_phone    text,
  message           text not null,
  proof_description text,
  status            text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at        timestamptz not null default now()
);
create index claims_item_id_idx on public.claims (item_id);
create index claims_user_id_idx on public.claims (user_id);

-- Who is the administrator? Change the address for your own copy.
create function public.is_admin() returns boolean
language sql stable set search_path to '' as $$
  select coalesce(lower(auth.jwt() ->> 'email'), '') = '20234702@std.neu.edu.tr'
$$;

-- What the public may see: every item, with private contact details blanked out.
create function public.public_items() returns setof public.items
language sql stable security definer set search_path to '' as $$
  select i.id, i.title, i.description, i.category, i.type, i.status, i.location, i.date, i.image_url,
    case when i.contact_visibility = 'public' then i.contact_name end,
    case when i.contact_visibility = 'public' then i.contact_email end,
    case when i.contact_visibility = 'public' then i.contact_phone end,
    i.contact_visibility,
    case when i.returned_visibility = 'public' then i.returned_to_name end,
    case when i.returned_visibility = 'public' then i.returned_to_email end,
    i.returned_visibility,
    null::text,
    i.created_at
  from public.items i
$$;

-- Row Level Security: with no matching rule, access is refused.
alter table public.items  enable row level security;
alter table public.claims enable row level security;

create policy "admin manages items" on public.items for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "users read own claims" on public.claims for select to authenticated
  using (user_id = auth.uid() or public.is_admin());
create policy "users create own claims" on public.claims for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending');
create policy "admin updates claims" on public.claims for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes claims" on public.claims for delete to authenticated
  using (public.is_admin());

insert into storage.buckets (id, name, public) values ('item-images', 'item-images', true);
create policy "admin uploads item images" on storage.objects for insert to authenticated
  with check (bucket_id = 'item-images' and public.is_admin());
create policy "admin deletes item images" on storage.objects for delete to authenticated
  using (bucket_id = 'item-images' and public.is_admin());
