import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, of, shareReplay } from 'rxjs';
import { PokemonApiDTO } from '../models/PokemonApiDTO';
import { Pokemon } from '../models/Pokemon';

/**
 * PokéAPI (https://pokeapi.co): API pública y gratuita con datos de todos los Pokémon.
 * Usamos los 151 de la primera generación, los más conocidos.
 */
@Injectable({
  providedIn: 'root',
})
export class Pokeapiservice {
  private apiURL = 'https://pokeapi.co/api/v2';
  private imagenesURL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';
  private readonly CANTIDAD = 151;

  private lista$?: Observable<PokemonApiDTO[]>;

  constructor(private http: HttpClient) {}

  // Lista de los 151 Pokémon (se pide una sola vez y se reutiliza)
  list(): Observable<PokemonApiDTO[]> {
    this.lista$ ??= this.http
      .get<{ results: { name: string }[] }>(`${this.apiURL}/pokemon`, { params: { limit: this.CANTIDAD } })
      .pipe(
        map(resp => resp.results.map((p, i) => ({
          id: i + 1,
          nombre: p.name.charAt(0).toUpperCase() + p.name.slice(1),
          imagen: `${this.imagenesURL}/${i + 1}.png`,
        }))),
        shareReplay(1),
      );
    return this.lista$;
  }

  // Trae un Pokémon por su número y lo convierte en un OBJETO de nuestra clase Pokemon
  porId(id: number): Observable<{ pokemon: Pokemon; imagen: string }> {
    return this.http.get<any>(`${this.apiURL}/pokemon/${id}`).pipe(
      map(p => {
        const stat = (n: string) => p.stats.find((s: any) => s.stat.name === n)?.base_stat ?? 50;
        const [hp, atk, def] = [stat('hp'), stat('attack'), stat('defense')];
        const total = hp + atk + def;
        // Escalamos sus estadísticas reales para que sumen como máximo 100 puntos (igual que los alumnos)
        const vida = Math.max(1, Math.floor((hp / total) * 100));
        const ataque = Math.max(1, Math.floor((atk / total) * 100));
        const defensa = Math.max(1, Math.min(100 - vida - ataque, Math.floor((def / total) * 100)));
        const nombre = (p.name.charAt(0).toUpperCase() + p.name.slice(1)).slice(0, 14);
        return { pokemon: new Pokemon(nombre, this.traducirTipo(p.types[0].type.name), vida, ataque, defensa), imagen: `${this.imagenesURL}/${id}.png` };
      }),
    );
  }

  // Un Pokémon salvaje al azar
  salvajeAleatorio(): Observable<{ pokemon: Pokemon; imagen: string }> {
    return this.porId(1 + Math.floor(Math.random() * this.CANTIDAD));
  }

  imagenDe(id: number): string {
    return `${this.imagenesURL}/${id}.png`;
  }

  private traducirTipo(tipo: string): string {
    const tipos: Record<string, string> = { fire: 'fuego', water: 'agua', ice: 'agua', grass: 'planta', bug: 'planta', electric: 'eléctrico', rock: 'roca', ground: 'roca' };
    return tipos[tipo] ?? 'normal';
  }
}
