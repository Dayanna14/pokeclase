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

  // Imagen del Pokémon del alumno: la que eligió, o un robot generado con su nombre
  imagenDe(p: { nombre: string; tipo: string; imagen?: string }): string {
    return p.imagen || this.dePokemon(p.nombre, p.tipo);
  }

  // Galería de robots para elegir (cada semilla da un robot distinto)
  robots(): string[] {
    return ['Chispa', 'Trueno', 'Lodo', 'Brisa', 'Magma', 'Coral', 'Nube', 'Titan', 'Pixel', 'Bolt', 'Ola', 'Roca']
      .map(s => `${this.apiURL}/bottts/svg?seed=${s}`);
  }

  // Imagen del Pokémon creado por el alumno (un "monstruito" robot)
  dePokemon(nombre: string, tipo: string): string {
    return `${this.apiURL}/bottts/svg?seed=${encodeURIComponent(nombre + '-' + tipo)}`;
  }
}
