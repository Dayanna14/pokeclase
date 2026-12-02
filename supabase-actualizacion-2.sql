-- Actualización 2: apariencia del Pokémon + panel de expositores con PIN
-- Pega TODO esto en Supabase → SQL Editor → New query → Run
-- (antes cambia el PIN '2468' por el tuyo)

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
