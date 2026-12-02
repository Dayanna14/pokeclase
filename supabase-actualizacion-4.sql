-- Actualización 4: Pokémon reales (especie) en vez de robots
-- Pega TODO esto en Supabase → SQL Editor → New query → Run (no cambia tu PIN)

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
