-- =========================================================
--  PokéClase · Base de datos en Supabase
--  Pega TODO esto en Supabase → SQL Editor → New query → Run
-- =========================================================

-- 1) Puntajes del juego "¿Quién es ese Pokémon?"
create table if not exists public.puntajes (
  id       bigint generated always as identity primary key,
  alumno   text not null check (char_length(alumno) between 1 and 20),
  avatar   text not null default '',
  puntaje  int  not null check (puntaje between 0 and 2000),
  creado   timestamptz not null default now()
);

-- 2) Pokémon creados por los alumnos (uno por alumno)
create table if not exists public.pokemones (
  id         bigint generated always as identity primary key,
  alumno     text not null unique check (char_length(alumno) between 1 and 20),
  nombre     text not null check (char_length(nombre) between 1 and 14),
  tipo       text not null check (tipo in ('fuego','agua','planta','eléctrico','roca','normal')),
  vida       int  not null check (vida >= 1),
  ataque     int  not null check (ataque >= 1),
  defensa    int  not null check (defensa >= 1),
  victorias  int  not null default 0,
  derrotas   int  not null default 0,
  creado     timestamptz not null default now(),
  check (vida + ataque + defensa <= 100)   -- la misma regla del constructor
);

-- 3) Seguridad (Row Level Security)
alter table public.puntajes  enable row level security;
alter table public.pokemones enable row level security;

grant select, insert on public.puntajes to anon;
grant select on public.pokemones to anon;

create policy "Ver puntajes"    on public.puntajes  for select to anon using (true);
create policy "Guardar puntaje" on public.puntajes  for insert to anon with check (true);
create policy "Ver pokemones"   on public.pokemones for select to anon using (true);

-- 4) Funciones (RPC): la app NO puede editar la tabla directamente,
--    solo guardar su Pokémon y registrar el resultado de una batalla.
create or replace function public.guardar_pokemon(
  p_alumno text, p_nombre text, p_tipo text, p_vida int, p_ataque int, p_defensa int)
returns void language sql security definer set search_path = public as $$
  insert into pokemones (alumno, nombre, tipo, vida, ataque, defensa)
  values (p_alumno, p_nombre, p_tipo, p_vida, p_ataque, p_defensa)
  on conflict (alumno) do update
    set nombre = excluded.nombre, tipo = excluded.tipo,
        vida = excluded.vida, ataque = excluded.ataque, defensa = excluded.defensa;
$$;

create or replace function public.registrar_batalla(p_ganador bigint, p_perdedor bigint)
returns void language sql security definer set search_path = public as $$
  update pokemones set victorias = victorias + 1 where id = p_ganador and p_ganador <> p_perdedor;
  update pokemones set derrotas  = derrotas  + 1 where id = p_perdedor and p_ganador <> p_perdedor;
$$;

grant execute on function public.guardar_pokemon(text, text, text, int, int, int) to anon;
grant execute on function public.registrar_batalla(bigint, bigint) to anon;

-- Batalla contra un Pokémon salvaje: suma victoria o derrota solo al alumno
create or replace function public.registrar_resultado(p_id bigint, p_gano boolean)
returns void language sql security definer set search_path = public as $$
  update pokemones
     set victorias = victorias + case when p_gano then 1 else 0 end,
         derrotas  = derrotas  + case when p_gano then 0 else 1 end
   where id = p_id;
$$;

grant execute on function public.registrar_resultado(bigint, boolean) to anon;

-- ============ Apariencia del Pokémon (imagen elegida) ============
alter table public.pokemones add column if not exists imagen text not null default '';

drop function if exists public.guardar_pokemon(text, text, text, int, int, int);
create or replace function public.guardar_pokemon(
  p_alumno text, p_nombre text, p_tipo text, p_vida int, p_ataque int, p_defensa int, p_imagen text default '')
returns void language sql security definer set search_path = public as $$
  insert into pokemones (alumno, nombre, tipo, vida, ataque, defensa, imagen)
  values (p_alumno, p_nombre, p_tipo, p_vida, p_ataque, p_defensa, left(coalesce(p_imagen, ''), 300))
  on conflict (alumno) do update
    set nombre = excluded.nombre, tipo = excluded.tipo, vida = excluded.vida,
        ataque = excluded.ataque, defensa = excluded.defensa, imagen = excluded.imagen;
$$;
grant execute on function public.guardar_pokemon(text, text, text, int, int, int, text) to anon;

-- ============ Panel de expositores (/admin) ============
-- ⚠️ CAMBIA '2468' POR TU PROPIO PIN (solo aquí, en esta función)
create or replace function public.pin_correcto(p_pin text)
returns boolean language sql security definer set search_path = public as $$
  select p_pin = '2468';
$$;
revoke execute on function public.pin_correcto(text) from public, anon;

create or replace function public.admin_verificar(p_pin text)
returns boolean language sql security definer set search_path = public as $$
  select public.pin_correcto(p_pin);
$$;

create or replace function public.admin_borrar_jugador(p_pin text, p_alumno text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.pin_correcto(p_pin) then raise exception 'PIN incorrecto'; end if;
  delete from puntajes  where alumno = p_alumno;
  delete from pokemones where alumno = p_alumno;
end;
$$;

create or replace function public.admin_reiniciar(p_pin text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.pin_correcto(p_pin) then raise exception 'PIN incorrecto'; end if;
  delete from puntajes  where true;
  delete from pokemones where true;
end;
$$;

grant execute on function public.admin_verificar(text) to anon;
grant execute on function public.admin_borrar_jugador(text, text) to anon;
grant execute on function public.admin_reiniciar(text) to anon;

-- ============ Pokémon atrapados (Pokédex de cada alumno) ============
create table if not exists public.capturas (
  id      bigint generated always as identity primary key,
  alumno  text not null check (char_length(alumno) between 1 and 20),
  pokeid  int  not null check (pokeid between 1 and 151),
  nombre  text not null check (char_length(nombre) between 1 and 30),
  creado  timestamptz not null default now(),
  unique (alumno, pokeid)
);
alter table public.capturas enable row level security;
grant select, insert on public.capturas to anon;
drop policy if exists "Ver capturas" on public.capturas;
drop policy if exists "Guardar capturas" on public.capturas;
create policy "Ver capturas"     on public.capturas for select to anon using (true);
create policy "Guardar capturas" on public.capturas for insert to anon with check (true);

-- ============ Puntos extra (hasta +30) y equipo de 3 ============
alter table public.pokemones drop constraint if exists pokemones_check;
alter table public.pokemones drop constraint if exists pokemones_puntos;
alter table public.pokemones add constraint pokemones_puntos check (vida + ataque + defensa <= 130);
alter table public.pokemones add column if not exists equipo int[] not null default '{}';

drop function if exists public.guardar_pokemon(text, text, text, int, int, int, text);
create or replace function public.guardar_pokemon(
  p_alumno text, p_nombre text, p_tipo text, p_vida int, p_ataque int, p_defensa int,
  p_imagen text default '', p_equipo int[] default '{}')
returns void language sql security definer set search_path = public as $$
  insert into pokemones (alumno, nombre, tipo, vida, ataque, defensa, imagen, equipo)
  values (p_alumno, p_nombre, p_tipo, p_vida, p_ataque, p_defensa, left(coalesce(p_imagen, ''), 300), coalesce(p_equipo[1:2], '{}'))
  on conflict (alumno) do update
    set nombre = excluded.nombre, tipo = excluded.tipo, vida = excluded.vida, ataque = excluded.ataque,
        defensa = excluded.defensa, imagen = excluded.imagen, equipo = excluded.equipo;
$$;
grant execute on function public.guardar_pokemon(text, text, text, int, int, int, text, int[]) to anon;

-- El panel también borra los Pokémon atrapados
create or replace function public.admin_borrar_jugador(p_pin text, p_alumno text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.pin_correcto(p_pin) then raise exception 'PIN incorrecto'; end if;
  delete from puntajes  where alumno = p_alumno;
  delete from pokemones where alumno = p_alumno;
  delete from capturas  where alumno = p_alumno;
end;
$$;

create or replace function public.admin_reiniciar(p_pin text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.pin_correcto(p_pin) then raise exception 'PIN incorrecto'; end if;
  delete from puntajes  where true;
  delete from pokemones where true;
  delete from capturas  where true;
end;
$$;

-- ============ Pokémon reales (especie) ============

alter table public.pokemones add column if not exists especie text not null default '';

drop function if exists public.guardar_pokemon(text, text, text, int, int, int, text, int[]);
create or replace function public.guardar_pokemon(
  p_alumno text, p_nombre text, p_tipo text, p_vida int, p_ataque int, p_defensa int,
  p_imagen text default '', p_equipo int[] default '{}', p_especie text default '')
returns void language sql security definer set search_path = public as $$
  insert into pokemones (alumno, nombre, tipo, vida, ataque, defensa, imagen, equipo, especie)
  values (p_alumno, p_nombre, p_tipo, p_vida, p_ataque, p_defensa, left(coalesce(p_imagen, ''), 300),
          coalesce(p_equipo[1:2], '{}'), left(coalesce(p_especie, ''), 20))
  on conflict (alumno) do update
    set nombre = excluded.nombre, tipo = excluded.tipo, vida = excluded.vida, ataque = excluded.ataque,
        defensa = excluded.defensa, imagen = excluded.imagen, equipo = excluded.equipo, especie = excluded.especie;
$$;
grant execute on function public.guardar_pokemon(text, text, text, int, int, int, text, int[], text) to anon;

-- =========================================================
-- Para dejar todo en cero antes de la clase (correr a mano):
--   delete from public.puntajes;
--   delete from public.pokemones;
--   delete from public.capturas;
-- =========================================================
