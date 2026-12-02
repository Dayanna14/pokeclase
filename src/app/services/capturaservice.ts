import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { CapturaDTO } from '../models/CapturaDTO';

/** Pokémon atrapados por cada alumno (tabla "capturas" en Supabase). */
@Injectable({
  providedIn: 'root',
})
export class Capturaservice {
  private apiURL = `${environment.supabaseUrl}/rest/v1/capturas`;
  private headers = new HttpHeaders({ apikey: environment.supabaseKey });

  constructor(private http: HttpClient) {}

  list(alumno: string): Observable<CapturaDTO[]> {
    return this.http
      .get<CapturaDTO[]>(this.apiURL, { headers: this.headers, params: { select: 'alumno,pokeid,nombre', alumno: `eq.${alumno}`, order: 'pokeid.asc' } })
      .pipe(map(lista => lista ?? []));
  }

  // Guarda varios a la vez; si ya lo tenía atrapado, no lo repite
  insert(capturas: CapturaDTO[]): Observable<void> {
    return this.http.post<void>(this.apiURL, capturas, {
      headers: this.headers.set('Prefer', 'resolution=ignore-duplicates,return=minimal'),
      params: { on_conflict: 'alumno,pokeid' },
    });
  }
}
