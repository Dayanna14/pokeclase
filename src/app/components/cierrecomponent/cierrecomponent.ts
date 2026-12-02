import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-cierrecomponent',
  imports: [RouterLink],
  templateUrl: './cierrecomponent.html',
  styleUrl: './cierrecomponent.css',
})
export class Cierrecomponent {
  // Cambien aquí sus nombres
  equipo: string[] = ['Dayana', 'Nayara', 'Axel'];

  aprendieron = [
    { icono: '🧬', titulo: 'Clases y objetos', texto: 'Crearon un objeto con new Pokemon(...). Así se programan casi todos los sistemas del mundo.' },
    { icono: '🛡️', titulo: 'Validaciones', texto: 'El constructor no los dejó pasarse de 100 puntos. Los sistemas reales también protegen sus datos.' },
    { icono: '🌐', titulo: 'APIs', texto: 'El juego trajo Pokémon de la PokéAPI y sus avatares de DiceBear: sistemas distintos conectados por internet.' },
    { icono: '☁️', titulo: 'Base de datos en la nube', texto: 'El ranking y sus Pokémon se guardaron en PostgreSQL (Supabase) y todos los vieron en vivo.' },
  ];
}
