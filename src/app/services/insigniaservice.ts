import { Injectable } from '@angular/core';

export interface Insignia { icono: string; nombre: string; }

/** Insignias (logros) que se ganan jugando. Se calculan con los datos del ranking. */
@Injectable({
  providedIn: 'root',
})
export class Insigniaservice {
  dePuntaje(puntaje: number): Insignia[] {
    const lista: Insignia[] = [];
    if (puntaje >= 50) lista.push({ icono: '👀', nombre: 'Buen ojo (50+ pts)' });
    if (puntaje >= 120) lista.push({ icono: '📖', nombre: 'Pokédex humana (120+ pts)' });
    if (puntaje >= 200) lista.push({ icono: '🧠', nombre: 'Maestro Pokémon (200+ pts)' });
    return lista;
  }

  deBatallas(victorias: number, derrotas: number): Insignia[] {
    const lista: Insignia[] = [];
    if (victorias >= 1) lista.push({ icono: '🥊', nombre: 'Primera victoria' });
    if (victorias >= 5) lista.push({ icono: '⚔️', nombre: 'Guerrero (5 victorias)' });
    if (victorias >= 10) lista.push({ icono: '🐉', nombre: 'Leyenda (10 victorias)' });
    if (victorias + derrotas >= 10) lista.push({ icono: '🔥', nombre: 'Incansable (10 batallas)' });
    return lista;
  }
}
