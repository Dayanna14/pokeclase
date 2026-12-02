/** Un Pokémon creado por un alumno, tal como se guarda en la tabla "pokemones" de Supabase. */
export class PokemonJugadorDTO {
  id: number = 0;
  alumno: string = '';
  nombre: string = '';
  tipo: string = '';
  vida: number = 0;
  ataque: number = 0;
  defensa: number = 0;
  imagen: string = '';
  victorias: number = 0;
  derrotas: number = 0;
}
