/** Un Pokémon creado por un alumno, tal como se guarda en la tabla "pokemones" de Supabase. */
export class PokemonJugadorDTO {
  id: number = 0;
  alumno: string = '';
  nombre: string = '';
  tipo: string = '';
  especie: string = ''; // pikachu, charmander… (vacío en Pokémon antiguos)
  vida: number = 0;
  ataque: number = 0;
  defensa: number = 0;
  imagen: string = '';
  equipo: number[] = []; // ids de la PokéAPI de los 2 Pokémon atrapados que lo acompañan
  victorias: number = 0;
  derrotas: number = 0;
}
