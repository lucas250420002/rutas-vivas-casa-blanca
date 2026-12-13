-- Migración para crear la tabla de publicaciones y configurar RLS seguro utilizando public.puede_publicar_aviso()

create table if not exists public.publicaciones (
  id text primary key,
  category text not null check (category in ('Noticias', 'Mercados', 'Viñas', 'Gastronomía', 'Servicios')),
  title text not null,
  summary text not null,
  establishment text not null,
  image text not null,
  images text[] default '{}',
  address text not null,
  schedule text not null,
  lat double precision not null,
  lng double precision not null,
  date text not null default 'Nuevo',
  status text not null default 'Pendiente' check (status in ('Publicado', 'Pendiente', 'Oculto')),
  author text,
  usuario_id uuid references auth.users(id) on delete set null,
  featured boolean default false,
  created_at timestamptz not null default now()
);

-- Habilitar Row Level Security (RLS)
alter table public.publicaciones enable row level security;

-- Permisos básicos
revoke all on public.publicaciones from public, anon, authenticated;
grant select on public.publicaciones to anon, authenticated;
grant insert, update, delete on public.publicaciones to authenticated;

-- 1. Política de Lectura: Cualquiera puede ver publicaciones con estado 'Publicado'.
-- Los usuarios autenticados también pueden ver otras (ej. pendientes o propias según se requiera).
drop policy if exists publicaciones_select_policy on public.publicaciones;
create policy publicaciones_select_policy
  on public.publicaciones
  for select
  using (
    status = 'Publicado'
    or auth.uid() is not null
  );

-- 2. Política de Inserción: Solo usuarios autorizados mediante public.puede_publicar_aviso()
drop policy if exists publicaciones_insert_policy on public.publicaciones;
create policy publicaciones_insert_policy
  on public.publicaciones
  for insert
  to authenticated
  with check (
    public.puede_publicar_aviso()
  );

-- 3. Política de Actualización: Admin municipal o el propio creador (usuario_id)
drop policy if exists publicaciones_update_policy on public.publicaciones;
create policy publicaciones_update_policy
  on public.publicaciones
  for update
  to authenticated
  using (
    public.es_admin_municipal()
    or usuario_id = auth.uid()
  )
  with check (
    public.es_admin_municipal()
    or usuario_id = auth.uid()
  );

-- 4. Política de Eliminación: Admin municipal o el propio creador (usuario_id)
drop policy if exists publicaciones_delete_policy on public.publicaciones;
create policy publicaciones_delete_policy
  on public.publicaciones
  for delete
  to authenticated
  using (
    public.es_admin_municipal()
    or usuario_id = auth.uid()
  );
