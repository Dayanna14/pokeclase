-- Actualización: batallas por turnos (las victorias contra salvajes ahora suman)
-- Pega esto en Supabase → SQL Editor → New query → Run

-- Batalla contra un Pokémon salvaje: suma victoria o derrota solo al alumno
create or replace function public.registrar_resultado(p_id bigint, p_gano boolean)
returns void language sql security definer set search_path = public as $$
  update pokemones
     set victorias = victorias + case when p_gano then 1 else 0 end,
         derrotas  = derrotas  + case when p_gano then 0 else 1 end
   where id = p_id;
$$;

grant execute on function public.registrar_resultado(bigint, boolean) to anon;
