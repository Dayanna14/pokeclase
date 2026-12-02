import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Pokemon } from '../../models/Pokemon';
import { PokemonJugadorDTO } from '../../models/PokemonJugadorDTO';
import { Pokemonjugadorservice } from '../../services/pokemonjugadorservice';
import { Avatarservice } from '../../services/avatarservice';
import { Sonidoservice } from '../../services/sonidoservice';
import { Arenacomponent, LuchadorArena } from '../arenacomponent/arenacomponent';
import { ejecutarAccion, elegirAccion } from '../../core/utils/ia-batalla';
import { lanzarConfeti } from '../../core/utils/confeti';
import { especieDe } from '../../models/Pokedex';

interface Combate { a: PokemonJugadorDTO; b: PokemonJugadorDTO | null; ganador: PokemonJugadorDTO | null; }

/**
 * 🏆 El Gran Torneo: todos los Pokémon de la clase pelean en llaves eliminatorias,
 * controlados por la computadora, hasta que queda un campeón. Ideal para el proyector.
 */
@Component({
  selector: 'app-torneocomponent',
  imports: [RouterLink, Arenacomponent],
  templateUrl: './torneocomponent.html',
  styleUrl: './torneocomponent.css',
})
export class Torneocomponent implements OnInit, OnDestroy {
  @ViewChild(Arenacomponent) arena?: Arenacomponent;

  participantes: PokemonJugadorDTO[] = [];
  rondas: Combate[][] = [];
  izq: LuchadorArena | null = null;
  der: LuchadorArena | null = null;
  ganadorLado: 'izq' | 'der' | null = null;
  relato = '';
  estado: 'cargando' | 'listo' | 'peleando' | 'campeon' = 'cargando';
  campeon: PokemonJugadorDTO | null = null;
  velocidad = 700;
  private activo = true;

  constructor(
    private pjS: Pokemonjugadorservice,
    public aS: Avatarservice,
    private sS: Sonidoservice,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.pjS.list().subscribe({
      next: data => { this.participantes = data; this.estado = 'listo'; this.cdr.detectChanges(); },
      error: () => { this.estado = 'listo'; this.cdr.detectChanges(); },
    });
  }

  ngOnDestroy(): void {
    this.activo = false;
  }

  nombreRonda(i: number): string {
    const quedan = this.rondas[i].length;
    if (quedan === 1) return '🏆 Final';
    if (quedan === 2) return 'Semifinal';
    if (quedan <= 4) return 'Cuartos de final';
    if (quedan <= 8) return 'Octavos de final';
    return `Ronda ${i + 1}`;
  }

  async iniciar(): Promise<void> {
    if (this.participantes.length < 2) return;
    this.estado = 'peleando';
    this.campeon = null;
    let vivos = [...this.participantes].sort(() => Math.random() - 0.5);
    this.rondas = [];

    while (vivos.length > 1 && this.activo) {
      const ronda: Combate[] = [];
      for (let i = 0; i < vivos.length; i += 2) ronda.push({ a: vivos[i], b: vivos[i + 1] ?? null, ganador: null });
      this.rondas.push(ronda);
      this.cdr.detectChanges();
      for (const c of ronda) {
        if (!this.activo) return;
        c.ganador = c.b ? await this.pelear(c.a, c.b) : c.a; // si no tiene rival, pasa directo
        this.cdr.detectChanges();
      }
      vivos = ronda.map(c => c.ganador!);
    }
    this.campeon = vivos[0];
    this.estado = 'campeon';
    this.sS.lider();
    lanzarConfeti(200);
    this.cdr.detectChanges();
  }

  // Una pelea automática entre dos Pokémon (los dos los controla la computadora)
  private async pelear(a: PokemonJugadorDTO, b: PokemonJugadorDTO): Promise<PokemonJugadorDTO> {
    const pa = new Pokemon(a.nombre, especieDe(a), a.vida, a.ataque, a.defensa, 130);
    const pb = new Pokemon(b.nombre, especieDe(b), b.vida, b.ataque, b.defensa, 130);
    this.izq = { objeto: pa, imagen: this.aS.imagenDe(a), subtitulo: `de ${a.alumno}` };
    this.der = { objeto: pb, imagen: this.aS.imagenDe(b), subtitulo: `de ${b.alumno}` };
    this.ganadorLado = null;
    this.relato = `¡${a.nombre} vs ${b.nombre}!`;
    this.cdr.detectChanges();
    await this.esperar(1200);

    let turnoIzq = Math.random() < 0.5;
    for (let turno = 0; turno < 60 && pa.estaVivo() && pb.estaVivo() && this.activo; turno++) {
      const lado = turnoIzq ? 'izq' : 'der';
      const [atk, def] = turnoIzq ? [pa, pb] : [pb, pa];
      const accion = elegirAccion(atk);
      const r = ejecutarAccion(atk, def, accion);
      this.relato = r.texto;
      if (accion === 'atacar' || accion === 'especial') { this.arena?.ataque(lado, atk.tipo, accion === 'especial', r.valor); this.sS.ataque(atk.tipo); }
      else if (accion === 'defender') this.arena?.defensa(lado);
      else this.arena?.cura(lado, r.valor);
      this.cdr.detectChanges();
      turnoIzq = !turnoIzq;
      await this.esperar(this.velocidad);
    }
    // Si se alargó demasiado, gana el que tenga más vida (en porcentaje)
    const ganaA = pb.estaVivo() ? (pa.estaVivo() && pa.vidaActual / pa.vidaMaxima >= pb.vidaActual / pb.vidaMaxima) : true;
    this.ganadorLado = ganaA ? 'izq' : 'der';
    this.relato = `🏆 ¡${ganaA ? a.nombre : b.nombre} pasa a la siguiente ronda!`;
    this.sS.victoria();
    this.cdr.detectChanges();
    await this.esperar(1500);
    return ganaA ? a : b;
  }

  private esperar(ms: number): Promise<void> {
    return new Promise(r => setTimeout(r, ms));
  }
}
