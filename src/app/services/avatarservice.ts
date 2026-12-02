import { Injectable } from '@angular/core';

/**
 * API de DiceBear: genera una imagen única a partir de un texto (la "semilla").
 * El mismo nombre siempre da el mismo avatar. No necesita clave.
 */
@Injectable({
  providedIn: 'root',
})
export class Avatarservice {
  private apiURL = 'https://api.dicebear.com/9.x';

  // Avatar del alumno
  deJugador(nombre: string): string {
    return `${this.apiURL}/adventurer/svg?seed=${encodeURIComponent(nombre)}`;
  }

  // Imagen del Pokémon creado por el alumno (un "monstruito" robot)
  dePokemon(nombre: string, tipo: string): string {
    return `${this.apiURL}/bottts/svg?seed=${encodeURIComponent(nombre + '-' + tipo)}`;
  }
}
