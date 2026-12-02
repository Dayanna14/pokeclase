import { Injectable } from '@angular/core';

/** Guarda el nombre del jugador en el navegador mientras usa la app. */
@Injectable({
  providedIn: 'root',
})
export class Jugadorservice {
  private readonly CLAVE = 'pokeclase-jugador';

  getNombre(): string {
    try { return localStorage.getItem(this.CLAVE) ?? ''; } catch { return ''; }
  }

  registrar(nombre: string): void {
    try { localStorage.setItem(this.CLAVE, nombre.trim()); } catch { /* sin almacenamiento */ }
  }

  salir(): void {
    try { localStorage.removeItem(this.CLAVE); } catch { /* sin almacenamiento */ }
  }

  estaRegistrado(): boolean {
    return this.getNombre().length > 0;
  }
}
