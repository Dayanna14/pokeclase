-- Actualización 3: atrapar Pokémon, puntos extra (hasta 130) y equipos de 3
-- Pega TODO esto en Supabase → SQL Editor → New query → Run (no cambia tu PIN)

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
