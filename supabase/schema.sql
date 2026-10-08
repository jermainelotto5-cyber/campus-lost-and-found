-- Campus Lost & Found — Supabase schema, security rules and seed data.
-- Run once in the Supabase SQL editor (or via the Management API). Safe to re-run.

-- ── Admin ────────────────────────────────────────────────────────────────────
-- Only this account gets the admin dashboard and write access. Keep in sync with
-- VITE_ADMIN_EMAIL in the frontend (which only controls what the UI shows).
-- Relies on Supabase's "Confirm email" setting (on by default), so nobody can
-- sign in as this address without access to its inbox.
create or replace function public.is_admin()
returns boolean
language sql stable set search_path = ''
as $
  select coalesce(lower(auth.jwt() ->> 'email'), '') = '20234702@std.neu.edu.tr'
$$;

-- ── Tables ───────────────────────────────────────────────────────────────────
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  category text not null default 'other'
    check (category in ('electronics','clothing','accessories','books','keys','wallet','bag','sports','documents','other')),
  type text not null default 'found' check (type in ('lost','found')),
  status text not null default 'open' check (status in ('open','claimed','returned','expired')),
  location text not null,
  date date,
  image_url text,
  contact_name text,
  contact_email text,
  contact_phone text,
  contact_visibility text not null default 'admin_only' check (contact_visibility in ('public','admin_only')),
  returned_to_name text,
  returned_to_email text,
  returned_visibility text not null default 'admin_only' check (returned_visibility in ('public','admin_only')),
  created_by text,
  created_at timestamptz not null default now()
);

create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  claimant_email text not null,
  claimant_phone text,
  message text not null,
  proof_description text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);
create index if not exists claims_item_id_idx on public.claims(item_id);
create index if not exists claims_user_id_idx on public.claims(user_id);

-- ── Row level security ───────────────────────────────────────────────────────
alter table public.items enable row level security;
alter table public.claims enable row level security;

-- items: only the admin touches the table directly; everyone else reads items_public.
drop policy if exists "admin manages items" on public.items;
create policy "admin manages items" on public.items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- claims: signed-in users create pending claims for themselves and see their own;
-- the admin sees and updates all of them.
drop policy if exists "users create own claims" on public.claims;
create policy "users create own claims" on public.claims
  for insert to authenticated with check (user_id = auth.uid() and status = 'pending');

drop policy if exists "users read own claims" on public.claims;
create policy "users read own claims" on public.claims
  for select to authenticated using (user_id = auth.uid() or public.is_admin());

drop policy if exists "admin updates claims" on public.claims;
create policy "admin updates claims" on public.claims
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin deletes claims" on public.claims;
create policy "admin deletes claims" on public.claims
  for delete to authenticated using (public.is_admin());

-- Public item list: same shape as the items table, but "Lost/Found By" and
-- "Returned To" details are blanked unless the admin made them public. A
-- security-definer function (not a view) so Supabase's advisor stays clean.
drop view if exists public.items_public;
drop function if exists public.public_items();
create function public.public_items()
returns setof public.items
language sql stable security definer set search_path = '' as $$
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
revoke all on function public.public_items() from public;
grant execute on function public.public_items() to anon, authenticated;

-- ── Storage for item photos ──────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('item-images', 'item-images', true, 10485760, array['image/png','image/jpeg','image/webp','image/gif','image/avif'])
on conflict (id) do nothing;

drop policy if exists "admin uploads item images" on storage.objects;
create policy "admin uploads item images" on storage.objects
  for insert to authenticated with check (bucket_id = 'item-images' and public.is_admin());

drop policy if exists "admin deletes item images" on storage.objects;
create policy "admin deletes item images" on storage.objects
  for delete to authenticated using (bucket_id = 'item-images' and public.is_admin());

-- ── Seed data (only when the table is empty) ─────────────────────────────────
do $$
declare
  base text := 'https://base44.app/api/apps/69c66b89aef1b7afc76d8768/files/mp/public/69c66b89aef1b7afc76d8768/';
begin
  if exists (select 1 from public.items) then return; end if;

  insert into public.items (title, description, category, type, status, location, date, image_url, created_at)
  select t.title, t.description, t.category, t.type, t.status, t.location, t.date::date, base || t.img,
         now() - (t.n * interval '1 hour')
  from (values
    (1,'NEU Sports Jacket','Official NEU blue and white sports jacket, size M. Lost after a football match on the outdoor pitch. Has a name written on the inner collar in marker.','clothing','lost','returned','Outdoor Football Pitch','2026-04-20','7f6f9c46d_60188403_h.avif'),
    (2,'Blue Jansport Backpack','Medium-sized blue Jansport backpack found in the cafeteria. Contains notebooks, a pencil case, and a water bottle. No ID found inside. Left on a chair near the window side of the cafeteria.','bag','found','returned','Main Cafeteria','2026-05-01','ed673e9e2_51b6tC89TIL_AC_UY1000_.jpg'),
    (3,'Canon EOS M50 Camera','Black Canon EOS M50 mirrorless camera with a 15-45mm kit lens. Found in the Photography Club room after an event. Handed over to the Lost & Found office. Has a small ''Property of NEU Photo Club'' sticker.','electronics','found','returned','Photography Club Room, B Block','2026-04-15','9e5050910_41d5EWYLgnL_AC_UF8941000_QL80_.jpg'),
    (4,'Grey Apple AirPods Pro','Apple AirPods Pro (2nd generation) in a grey case with a small sticker on the lid. Lost during or after the morning lecture in Room 204, Faculty of Innovation.','electronics','lost','open','Faculty of Innovation, Room 204','2026-05-04','f5c7d4379_97b9493d-5ce9-4777-b751-a63292214641.jfif'),
    (5,'Black iPhone 14 Pro','Black iPhone 14 Pro with a cracked screen protector. Has a dark green silicone case with a small scratch on the back. Phone is locked. Found near the vending machines on the 2nd floor of the Engineering Building.','electronics','found','open','Engineering Building, 2nd Floor','2026-04-28','ad1b46d78_iPhone-14-Pro-Back-Panel.avif'),
    (6,'Student ID Card','NEU student ID card. Lost somewhere between the Faculty of Arts and the dormitories. Urgent – needed for exams.','documents','found','returned','Between Faculty of Arts and Dormitories','2026-04-30','ecf3d5862_university6ss.jpg'),
    (7,'Silver House Keys (3 keys on ring)','A set of 3 silver keys on a small red key ring with a miniature Eiffel Tower keychain. Found on the ground outside the library entrance. No name tag attached.','keys','found','open','Outside Main Library','2026-05-02','f78dbd6ea_images4.jfif'),
    (8,'Brown Leather Wallet','Small brown leather bifold wallet with initials embossed on the front. Contains student ID, bank card, and some cash. Last seen in the sports complex changing room.','wallet','lost','returned','Sports Complex – Changing Room','2026-05-03','1a6f08956_no38-personalized-minimalist-hanmade-leather-wallet-crazy-horse-brown_2048x.jpg'),
    (9,'Red Umbrella','Bright red foldable umbrella with a black handle. Found in the lecture hall after a rainy day.','accessories','found','returned','Lecture Hall A-101','2026-04-10','4fa24cffe_willow-tree-classic-auto-open-red-umbrella-carmine-maroon-724_1024x1024.webp'),
    (10,'Samsung Galaxy Phone','A black Samsung Galaxy S21 smartphone in a dark blue silicone case. The screen is intact with no visible cracks. Last seen near the Engineering Block, Room 204. The device was found powered off.','electronics','lost','open','Engineering Block, Room 204','2023-06-04','c21e6f5d7_n492cdTmAtXoxYWXC3iyrB.jpg'),
    (11,'Laptop (HP / Dell)','A silver HP laptop (15-inch) with a black sleeve case. Last seen in the library study area on the 2nd floor. The laptop sticker on the back may help with identification.','electronics','lost','open','University Library, 2nd Floor','2023-08-31','07a3d7f48_book-9-spin.jpg'),
    (12,'Apple Pencil (2nd Gen)','A white Apple Pencil (2nd Generation) found near a desk in the Faculty of Arts and Sciences building.','electronics','found','open','Faculty of Arts and Sciences, Room 105','2024-06-06','a65a37482_image-asset.webp'),
    (13,'Blue Winter Jacket','A navy blue hooded winter jacket (size M) found hanging on a chair in the student lounge. The jacket has no name tag inside.','clothing','lost','open','Student Center Lounge','2024-08-07','5047a8b6d_mens_hooded_leather_jacket__87731_zoom.webp'),
    (14,'iPhone 14','Apple iPhone 14 (128GB) found in the cafeteria seating area on May 7. The phone is in a transparent case and is currently locked.','electronics','lost','open','Cafeteria, Building A','2024-06-06','87e056110_iPhone-14-Review-Gear.webp'),
    (15,'Apple EarPods (Wired)','A pair of white Apple EarPods (wired, Lightning connector) found in the lecture hall on the 3rd floor of the Engineering Block. Still in working condition.','electronics','found','returned','Engineering Block, Lecture Hall 3B','2024-07-07','12bcd579d_10302990_1757583863.jpg'),
    (16,'Brown Leather Wallet','A medium-sized brown bi-fold leather wallet found on a library table. Contains a student ID card, some cash, and bank cards.','accessories','found','returned','Library Main Hall, Table Section','2024-06-06','d9b8c6ae7_M89636s.webp'),
    (17,'Set of Keys (3 keys + keychain)','A set of three silver keys on a red star keychain, found near the dormitory Block C entrance. Possibly house or locker keys. Currently at the Dormitory Reception desk.','keys','found','returned','Dormitory Block C Reception','2024-03-04','3859a4d00_CSE-AS-ExtraKeys_700x700.webp'),
    (18,'Laptop (ASUS VivoBook)','A silver ASUS VivoBook 15-inch laptop found in the computer lab. The laptop has a blue sticker on the lid. No charger included. Currently secured at the IT Department office. Contact with serial number or proof of purchase to claim.','electronics','found','returned','Computer Lab, Building B','2023-04-07','00406698e_m4-macbook-air-15-11.webp'),
    (19,'Stainless Steel Water Bottle','A 500ml blue insulated stainless steel water bottle found near the gym entrance.','other','found','open','Gym Entrance, Sports Center','2024-04-05','535c3b857_Blue-Thermal-Water-Bottle-950ml-FREE-silicone-bumper-Cheeky-Winx.webp'),
    (20,'Gym Bag with Clothes','A black Nike gym bag containing sports clothes (t-shirt, shorts, socks) and a towel, found in the changing room of the Sports Center. The bag has no name tag.','clothing','found','open','Sports Center, Changing Room','2024-07-08','8f71b6cbc_DSC_1342-2.webp'),
    (21,'Assignment Papers / Printed Handouts','A bundle of stapled assignment papers and printed lecture notes found on a desk in the Engineering Faculty. The documents appear to be for a Computer Science course.','documents','found','returned','Engineering Faculty, Room 201','2023-07-08','a7e252698_60ddceccfaa04e15807f0350de1c6556.jpg'),
    (22,'Lunch Box (Blue Plastic)','A silver plastic lunch box with a secure lid, found in the cafeteria near the vending machines. The box contains an empty food compartment.','accessories','found','open','Cafeteria, Vending Machine Area','2023-02-04','1a9efe946_G14356s.webp'),
    (23,'Backpack','A Herschel backpack found in the main library entrance. The bag contains notebooks and stationery but no electronics.','bag','found','returned','Library Main Entrance','2023-08-02','b42c3f0e1_backpacks-2048px.webp'),
    (24,'Aviator Sunglasses','A pair sunglasses found on an outdoor bench near the Faculty of Business entrance. The glasses are in good condition with a small case attached.','accessories','found','returned','Faculty of Business, Outdoor Seating Area','2023-07-07','31af03d49_61-1MwH203L_AC_UY1000_.jpg'),
    (25,'Scientific Calculator (Casio FX-991ES)','A Casio FX-991ES scientific calculator found on a desk in the Math department. The calculator has a sticker on the back but the name is not legible. It is in full working condition.','accessories','found','returned','Mathematics Department, Room 302','2023-07-08','26b21977b_Use-a-Calculator-Step-17.jpg'),
    (26,'Engineering Textbooks (Set of 2)','Two engineering textbooks (Introduction to Algorithms & Data Structures, and Calculus: Early Transcendentals) found stacked on a library study desk.','books','found','returned','Library Study Area, 3rd Floor','2024-03-06','af9f4a085_English_textbook.jpg'),
    (27,'Black Umbrella','A large black umbrella with a straight wooden handle found at the library main entrance. The umbrella is in good condition with no damage.','accessories','found','returned','Library Main Entrance','2025-03-05','1eb8c8803_black-ladies-canopy-umbrella-with-bamboo-handle-3-web.jpg'),
    (28,'Gray Hoodie','A dark gray fleece hoodie (size L) found on a table in the library quiet study zone. No name tag inside. The hoodie has a small logo on the chest.','clothing','found','returned','Library Quiet Study Zone','2025-07-07','d17f5258e_patagonia-fitz-roy-icon-uprisal-hoody-hoodie.jpg'),
    (29,'Tan Puffer Jacket','A lightweight tan puffer jacket (size M) found on the back of a chair in Lecture Hall B.','clothing','found','open','Engineering Faculty, Lecture Hall B','2024-04-05','e325dc947_Summer_Puffer_Jacket_Malo-Jackets-7292h-914R-4210_golden_brown_329e1ce6-23c1-43a8-b763-de1a3c8c52d2_800x.webp'),
    (30,'Black Owala Water Bottle','A black Owala FreeSip 32oz insulated water bottle with a carry loop lid, found at the gym workout floor. The bottle has no name.','other','found','open','Gym Workout Floor, Sports Center','2024-02-03','a8936b21b_41HXsagebTL_AC_UL480_FMwebp_QL65_.webp'),
    (31,'Pink Wireless Headphones','A pair of pink matte over-ear wireless headphones (possibly Sony or JBL) lost on the campus bus route 3. The headphones were in a small pouch. Battery was low when last seen.','accessories','lost','open','Campus Bus Route 3','2024-06-02','80c4a5160_610ub5kytVL.jpg'),
    (32,'Black Leather Wallet','A black bi-fold textured leather wallet found on a dining table in the main cafeteria. The wallet may contain a student ID, cards, and cash.','accessories','lost','open','Main Cafeteria, Dining Area','2024-03-07','86bee28ba_81WIcyHQ7oL_AC_UY1100_.jpg'),
    (33,'Black Spiral Notebook','A black spiral-bound notebook with gold lettering on the cover found in a lecture hall after class. The notebook contains handwritten notes that appear to be for a Marketing or Business course.','books','found','open','Faculty of Business, Lecture Hall 2A','2023-04-07','81d395ea5_NBK75_LargeSpiralNotebook_Black_Cover.webp'),
    (34,'USB Flash Drive (32GB)','A black 32GB sliding USB flash drive found plugged into a workstation in the computer lab.','other','found','open','Computer Lab, IT Building','2025-02-07','0e63781dc_SanDisk-Cruzer-USB-4GB-ThumbDrive.jpg'),
    (35,'Laptop Charger (65W)','A black 65W laptop charger with a 1.5m cable and barrel connector found in the library study area. The charger is compatible with most Dell and HP laptops. Bundled with a Velcro cable tie.','electronics','found','open','Library Study Area, Ground Floor','2024-07-06','63dd7f6e7_POS00246_1_E48F67AA-F89B-9DBD-840179BE346B2091.jpg'),
    (36,'Samsung Galaxy Phone','A silver Samsung Galaxy smartphone found near the Engineering Block main entrance. The phone is in a black protective case and is currently powered off with a low battery.','electronics','lost','open','Engineering Block Main Entrance','2024-04-08','e19b6b5a5_Samsung20S2520SOURCE20Chokkattu11.webp'),
    (37,'iPhone 14 (Pink/Rose Gold)','A pink/rose gold iPhone 14 found on a desk in Room 101 of the Faculty of Law. The device is in a clear transparent case and is locked.','other','found','open','Faculty of Law, Room 101','2025-06-06','c6e8031e9_3578546d118340fa944a3f9660852406.webp'),
    (38,'Silver House Keys (2 keys + blue fob)','A set of two silver house keys with a small blue keychain fob, found at the Dormitory Block A reception area on May 8. The keys appear to be for a residential unit or apartment.','keys','lost','open','Dormitory Block A Reception','2025-05-05','62ab1a7eb_images1.jfif'),
    (39,'Student ID Card','A NEU student ID card found near the library study cubicles on May 9. The card belongs to a student from the Faculty of Engineering.','other','lost','open','Library Front Desk','2025-04-04','62735939f_basicid4_3dfront.jpg')
  ) as t(n, title, description, category, type, status, location, date, img);
end $$;
