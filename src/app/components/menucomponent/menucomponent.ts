import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { Sonidoservice } from '../../services/sonidoservice';

@Component({
  selector: 'app-menucomponent',
  imports: [RouterLink, RouterLinkActive, MatToolbarModule, MatButtonModule],
  templateUrl: './menucomponent.html',
  styleUrl: './menucomponent.css',
})
export class Menucomponent {
  enlaces = [
    { ruta: '/inicio', texto: 'Inicio' },
    { ruta: '/quien-es', texto: '1 · ¿Quién es?' },
    { ruta: '/crea-tu-pokemon', texto: '2 · Crea tu Pokémon' },
    { ruta: '/batalla', texto: '3 · Batallas' },
    { ruta: '/ranking', texto: '🏆 Ranking' },
    { ruta: '/torneo', texto: '👑 Torneo' },
  ];

  constructor(public sS: Sonidoservice) {}
}
