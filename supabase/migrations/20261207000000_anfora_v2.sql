-- Ánfora v2: mediciones, metas, recordatorio y fotos, con Row Level Security.
-- Cada persona solo puede ver y modificar sus propios datos.

-- ---------- Perfil (altura y frecuencia del recordatorio) ----------
create table public.perfiles (
  id uuid primary key references auth.users on delete cascade,
  altura numeric(5,1) check (altura between 50 and 250),
  frecuencia_dias int not null default 28 check (frecuencia_dias between 7 and 90),
  actualizado timestamptz not null default now()
);

-- ---------- Mediciones ----------
create table public.mediciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  fecha date not null,
  peso numeric(5,1),
  pecho numeric(5,1),
  cintura numeric(5,1),
  cadera numeric(5,1),
  muslo numeric(5,1),
  brazo numeric(5,1),
  cuello numeric(5,1),
  notas text check (char_length(notas) <= 500),
  creado timestamptz not null default now()
);
create index mediciones_user_fecha on public.mediciones (user_id, fecha);

-- ---------- Metas por medida ----------
create table public.metas (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  zona text not null check (zona in ('peso','pecho','cintura','cadera','muslo','brazo','cuello')),
  valor numeric(5,1) not null check (valor > 0),
  primary key (user_id, zona)
);

-- ---------- Fotos de progreso ----------
create table public.fotos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  medicion_id uuid not null references public.mediciones on delete cascade,
  ruta text not null unique,
  vista text not null default 'frente' check (vista in ('frente','perfil','espalda')),
  creado timestamptz not null default now()
);
create index fotos_user on public.fotos (user_id);
create index fotos_medicion on public.fotos (medicion_id);

-- ---------- Row Level Security ----------
alter table public.perfiles   enable row level security;
alter table public.mediciones enable row level security;
alter table public.metas      enable row level security;
alter table public.fotos      enable row level security;

create policy "perfil propio" on public.perfiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "mediciones propias" on public.mediciones for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "metas propias" on public.metas for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "fotos propias" on public.fotos for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.perfiles, public.mediciones, public.metas, public.fotos to authenticated;
revoke all on public.perfiles, public.mediciones, public.metas, public.fotos from anon;

-- ---------- Storage: bucket privado para fotos ----------
-- Las fotos se guardan en fotos/<user_id>/<archivo>.jpg
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "ver fotos propias" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "subir fotos propias" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "borrar fotos propias" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
