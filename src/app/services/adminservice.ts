import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

/**
 * Panel para los expositores. El PIN se revisa DENTRO de la base de datos (funciones RPC),
 * así nadie puede borrar datos sin saberlo, aunque mire el código de la página.
 */
@Injectable({
  providedIn: 'root',
})
export class Adminservice {
  private apiURL = `${environment.supabaseUrl}/rest/v1/rpc`;
  private headers = new HttpHeaders({ apikey: environment.supabaseKey });
  private readonly CLAVE = 'pokeclase-pin';

  verificar(pin: string): Observable<boolean> {
    return this.http.post<boolean>(`${this.apiURL}/admin_verificar`, { p_pin: pin }, { headers: this.headers });
  }

  borrarJugador(alumno: string): Observable<void> {
    return this.http.post<void>(`${this.apiURL}/admin_borrar_jugador`, { p_pin: this.pin, p_alumno: alumno }, { headers: this.headers });
  }

  reiniciar(): Observable<void> {
    return this.http.post<void>(`${this.apiURL}/admin_reiniciar`, { p_pin: this.pin }, { headers: this.headers });
  }

  constructor(private http: HttpClient) {}

  get pin(): string {
    try { return sessionStorage.getItem(this.CLAVE) ?? ''; } catch { return ''; }
  }

  guardarPin(pin: string): void {
    try { sessionStorage.setItem(this.CLAVE, pin); } catch { /* sin almacenamiento */ }
  }

  salir(): void {
    try { sessionStorage.removeItem(this.CLAVE); } catch { /* sin almacenamiento */ }
  }
}
