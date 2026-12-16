create table if not exists public.perfiles_usuario (
  usuario_id uuid primary key references auth.users(id) on delete cascade,
  rol text not null default 'visitante'
    check (rol in ('visitante', 'turista', 'prestador_local', 'admin_municipal')),
  created_at timestamptz not null default now()
);

create table if not exists public.solicitudes_prestador (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users(id) on delete cascade,
  nombre_local text not null
    check (char_length(btrim(nombre_local)) between 3 and 100),
  rut_patente text
    check (rut_patente is null or char_length(btrim(rut_patente)) <= 40),
  direccion text not null
    check (char_length(btrim(direccion)) between 5 and 180),
  categoria text not null
    check (categoria in ('Mercados', 'Viñas', 'Gastronomía', 'Servicios')),
  telefono text not null
    check (char_length(btrim(telefono)) between 8 and 25),
  estado_verificacion text not null default 'pendiente'
    check (estado_verificacion in ('pendiente', 'aprobada', 'rechazada')),
  created_at timestamptz not null default now(),
  revisado_por uuid references auth.users(id) on delete set null,
  revisado_at timestamptz
);

create unique index if not exists solicitudes_prestador_pendiente_por_usuario
  on public.solicitudes_prestador (usuario_id)
  where estado_verificacion = 'pendiente';

create index if not exists solicitudes_prestador_estado_fecha
  on public.solicitudes_prestador (estado_verificacion, created_at desc);

create or replace function public.es_admin_municipal()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(
  lower(auth.jwt() -> 'app_metadata' ->> 'role')
    in ('admin', 'admin municipal', 'admin_muni'),
    false
  );
$$;

create or replace function public.puede_publicar_aviso()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.es_admin_municipal()
    or exists (
      select 1
      from public.perfiles_usuario
      where usuario_id = auth.uid()
        and rol = 'prestador_local'
    );
$$;

create or replace function public.crear_perfil_usuario_por_defecto()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfiles_usuario (usuario_id, rol)
  values (new.id, 'visitante')
  on conflict (usuario_id) do nothing;
  return new;
end;
$$;

drop trigger if exists crear_perfil_turista_despues_de_registro on auth.users;
drop trigger if exists crear_perfil_usuario_despues_de_registro on auth.users;
create trigger crear_perfil_usuario_despues_de_registro
  after insert on auth.users
  for each row execute function public.crear_perfil_usuario_por_defecto();

insert into public.perfiles_usuario (usuario_id, rol)
select id, 'visitante'
from auth.users
on conflict (usuario_id) do nothing;

alter table public.perfiles_usuario enable row level security;
alter table public.solicitudes_prestador enable row level security;

revoke all on public.perfiles_usuario from public, anon, authenticated;
grant select on public.perfiles_usuario to authenticated;

drop policy if exists perfiles_usuario_consulta_propia_o_municipal
  on public.perfiles_usuario;
create policy perfiles_usuario_consulta_propia_o_municipal
  on public.perfiles_usuario
  for select to authenticated
  using (usuario_id = auth.uid() or public.es_admin_municipal());

revoke all on public.solicitudes_prestador from public, anon, authenticated;
grant select, insert on public.solicitudes_prestador to authenticated;

drop policy if exists solicitudes_prestador_consulta_propia_o_municipal
  on public.solicitudes_prestador;
create policy solicitudes_prestador_consulta_propia_o_municipal
  on public.solicitudes_prestador
  for select to authenticated
  using (usuario_id = auth.uid() or public.es_admin_municipal());

drop policy if exists solicitudes_prestador_autopostulacion_pendiente
  on public.solicitudes_prestador;
create policy solicitudes_prestador_autopostulacion_pendiente
  on public.solicitudes_prestador
  for insert to authenticated
  with check (
    usuario_id = auth.uid()
    and estado_verificacion = 'pendiente'
    and not public.es_admin_municipal()
  );

create or replace function public.revisar_solicitud_prestador(
  p_solicitud_id uuid,
  p_aprobar boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario_id uuid;
  v_estado text;
begin
  if not public.es_admin_municipal() then
    raise exception 'Solo un administrador municipal puede revisar postulaciones'
      using errcode = '42501';
  end if;

  select usuario_id, estado_verificacion
    into v_usuario_id, v_estado
  from public.solicitudes_prestador
  where id = p_solicitud_id
  for update;

  if not found then
    raise exception 'La postulación no existe' using errcode = 'P0002';
  end if;

  if v_estado <> 'pendiente' then
    raise exception 'La postulación ya fue revisada' using errcode = 'P0001';
  end if;

  update public.solicitudes_prestador
  set estado_verificacion = case when p_aprobar then 'aprobada' else 'rechazada' end,
      revisado_por = auth.uid(),
      revisado_at = now()
  where id = p_solicitud_id;

  if p_aprobar then
    update public.perfiles_usuario
    set rol = 'prestador_local'
    where usuario_id = v_usuario_id;
  end if;
end;
$$;

revoke all on function public.es_admin_municipal() from public, anon;
grant execute on function public.es_admin_municipal() to authenticated;

revoke all on function public.puede_publicar_aviso() from public, anon;
grant execute on function public.puede_publicar_aviso() to authenticated;

revoke all on function public.crear_perfil_turista() from public, anon, authenticated;
revoke all on function public.revisar_solicitud_prestador(uuid, boolean)
  from public, anon;
grant execute on function public.revisar_solicitud_prestador(uuid, boolean)
  to authenticated;
