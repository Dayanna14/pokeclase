import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { PuntajeDTOInsert } from '../models/PuntajeDTOInsert';
import { PuntajeDTOList } from '../models/PuntajeDTOList';

/** Puntajes del juego "¿Quién es ese Pokémon?" (tabla "puntajes" en Supabase). */
@Injectable({
  providedIn: 'root',
})
export class Puntajeservice {
  private apiURL = `${environment.supabaseUrl}/rest/v1/puntajes`;
  private headers = new HttpHeaders({ apikey: environment.supabaseKey });

  constructor(private http: HttpClient) {}

  insert(puntaje: PuntajeDTOInsert): Observable<void> {
    return this.http
      .post<void>(this.apiURL, puntaje, { headers: this.headers.set('Prefer', 'return=minimal') });
  }

  // El mejor puntaje de un alumno (0 si todavía no juega)
  mejor(alumno: string): Observable<number> {
    return this.http
      .get<{ puntaje: number }[]>(this.apiURL, { headers: this.headers, params: { select: 'puntaje', alumno: `eq.${alumno}`, order: 'puntaje.desc', limit: 1 } })
      .pipe(map(lista => lista[0]?.puntaje ?? 0));
  }

  // Todos los nombres que tienen puntajes (para el panel)
  alumnos(): Observable<string[]> {
    return this.http
      .get<{ alumno: string }[]>(this.apiURL, { headers: this.headers, params: { select: 'alumno' } })
      .pipe(map(lista => [...new Set(lista.map(x => x.alumno))]));
  }

  // Top 10: el mejor puntaje de cada alumno
  ranking(): Observable<PuntajeDTOList[]> {
    return this.http
      .get<PuntajeDTOList[]>(this.apiURL, {
        headers: this.headers,
        params: { select: 'alumno,avatar,puntaje,creado', order: 'puntaje.desc,creado.asc', limit: 100 },
      })
      .pipe(
        map(lista => {
          const vistos = new Set<string>();
          return lista.filter(p => !vistos.has(p.alumno) && vistos.add(p.alumno)).slice(0, 10);
        }),
      );
  }
}
