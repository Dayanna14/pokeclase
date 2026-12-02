import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { PokemonJugadorDTO } from '../models/PokemonJugadorDTO';

/**
 * Pokémon creados por los alumnos (tabla "pokemones" en Supabase).
 * Para guardar y sumar victorias usamos funciones de la base de datos (RPC),
 * así nadie puede editar directamente los datos de otro.
 */
@Injectable({
  providedIn: 'root',
})
export class Pokemonjugadorservice {
  private apiURL = `${environment.supabaseUrl}/rest/v1`;
  private headers = new HttpHeaders({ apikey: environment.supabaseKey });

  constructor(private http: HttpClient) {}

  list(): Observable<PokemonJugadorDTO[]> {
    return this.http.get<PokemonJugadorDTO[]>(`${this.apiURL}/pokemones`, {
      headers: this.headers,
      params: { select: '*', order: 'victorias.desc,derrotas.asc,creado.asc' },
    });
  }

  buscarPorAlumno(alumno: string): Observable<PokemonJugadorDTO | null> {
    return this.http
      .get<PokemonJugadorDTO[]>(`${this.apiURL}/pokemones`, { headers: this.headers, params: { select: '*', alumno: `eq.${alumno}` } })
      .pipe(map(lista => lista[0] ?? null));
  }

  // Crea o reemplaza el Pokémon del alumno
  guardar(p: PokemonJugadorDTO): Observable<void> {
    return this.http.post<void>(`${this.apiURL}/rpc/guardar_pokemon`, {
      p_alumno: p.alumno, p_nombre: p.nombre, p_tipo: p.tipo, p_vida: p.vida, p_ataque: p.ataque, p_defensa: p.defensa, p_imagen: p.imagen, p_equipo: p.equipo, p_especie: p.especie,
    }, { headers: this.headers });
  }

  // Batalla contra un Pokémon salvaje: suma una victoria o una derrota solo al alumno
  registrarResultado(id: number, gano: boolean): Observable<void> {
    return this.http.post<void>(`${this.apiURL}/rpc/registrar_resultado`, { p_id: id, p_gano: gano }, { headers: this.headers });
  }

  // Batalla entre compañeros: suma una victoria al ganador y una derrota al perdedor
  registrarBatalla(idGanador: number, idPerdedor: number): Observable<void> {
    return this.http.post<void>(`${this.apiURL}/rpc/registrar_batalla`, { p_ganador: idGanador, p_perdedor: idPerdedor }, { headers: this.headers });
  }
}
