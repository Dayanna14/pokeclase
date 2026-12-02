import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Pokemon } from '../../models/Pokemon';
import { PokemonJugadorDTO } from '../../models/PokemonJugadorDTO';
import { Pokemonjugadorservice } from '../../services/pokemonjugadorservice';
import { Pokeapiservice } from '../../services/pokeapiservice';
import { Jugadorservice } from '../../services/jugadorservice';
import { Avatarservice } from '../../services/avatarservice';
import { Sonidoservice } from '../../services/sonidoservice';
import { TipoemojiPipe } from '../../pipes/tipoemoji-pipe';
import { Arenacomponent, LuchadorArena } from '../arenacomponent/arenacomponent';
import { Accion, ejecutarAccion, elegirAccion } from '../../core/utils/ia-batalla';
import { lanzarConfeti } from '../../core/utils/confeti';

interface Luchador extends LuchadorArena { dto: PokemonJugadorDTO | null; }

@Component({
  selector: 'app-batallacomponent',
  imports: [RouterLink, MatSnackBarModule, TipoemojiPipe, Arenacomponent],
  templateUrl: './batallacomponent.html',
  styleUrl: './batallacomponent.css',
})
export class Batallacomponent implements OnInit, OnDestroy {
  @ViewChild(Arenacomponent) arena?: Arenacomponent;

  miDTO: PokemonJugadorDTO | null = null;
  rivales: PokemonJugadorDTO[] = [];
  buscar = '';
  cargando = true;
  errorConexion = false;

  yo: Luchador | null = null;
  rival: Luchador | null = null;
  registro: string[] = [];
  enCurso = false;
  miTurno = false;
  ganador: 'izq' | 'der' | null = null;

  constructor(
    private pjS: Pokemonjugadorservice,
    private pokeS: Pokeapiservice,
    private jS: Jugadorservice,
    public aS: Avatarservice,
    private sS: Sonidoservice,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.listar();
  }

  ngOnDestroy(): void {
    this.enCurso = false;
  }

  get rivalesFiltrados(): PokemonJugadorDTO[] {
    const t = this.buscar.trim().toLowerCase();
    return t ? this.rivales.filter(r => r.alumno.toLowerCase().includes(t) || r.nombre.toLowerCase().includes(t)) : this.rivales;
  }

  listar(): void {
    this.pjS.list().subscribe({
      next: data => {
        const yo = this.jS.getNombre();
        this.miDTO = data.find(p => p.alumno === yo) ?? null;
        this.rivales = data.filter(p => p.alumno !== yo);
        this.cargando = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cargando = false;
        this.errorConexion = true;
        this.cdr.detectChanges();
      },
    });
  }

  // Convierte un DTO (datos de la base de datos) en un OBJETO de la clase Pokemon
  private aLuchador(dto: PokemonJugadorDTO): Luchador {
    return {
      objeto: new Pokemon(dto.nombre, dto.tipo, dto.vida, dto.ataque, dto.defensa),
      imagen: this.aS.imagenDe(dto),
      subtitulo: `de ${dto.alumno}`,
      dto,
    };
  }

  retar(rivalDTO: PokemonJugadorDTO): void {
    if (!this.miDTO || this.enCurso) return;
    this.empezar(this.aLuchador(rivalDTO));
  }

  retarSalvaje(): void {
    if (!this.miDTO || this.enCurso) return;
    this.pokeS.salvajeAleatorio().subscribe({
      next: s => this.empezar({ objeto: s.pokemon, imagen: s.imagen, subtitulo: 'Pokémon salvaje', dto: null }),
      error: () => this.notificar('No se pudo traer un Pokémon salvaje de la PokéAPI.', 'error'),
    });
  }

  private empezar(rival: Luchador): void {
    this.yo = this.aLuchador(this.miDTO!);
    this.rival = rival;
    this.ganador = null;
    this.enCurso = true;
    const empiezoYo = Math.random() < 0.5;
    this.registro = [`¡${this.yo.objeto.nombre} vs ${rival.objeto.nombre}! Empieza ${empiezoYo ? this.yo.objeto.nombre : rival.objeto.nombre}.`];
    this.miTurno = empiezoYo;
    this.cdr.detectChanges();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (!empiezoYo) this.turnoRival();
  }

  /** El alumno elige qué hace en su turno. Cada botón llama a un MÉTODO del objeto. */
  jugar(accion: Accion): void {
    if (!this.miTurno || !this.enCurso || !this.yo || !this.rival) return;
    if (accion === 'curarse' && this.yo.objeto.curasRestantes === 0) return;
    this.miTurno = false;
    this.ejecutar('izq', accion);
    if (this.enCurso) this.turnoRival();
  }

  // El rival lo controla la computadora
  private turnoRival(): void {
    setTimeout(() => {
      if (!this.enCurso || !this.rival) return;
      this.ejecutar('der', elegirAccion(this.rival.objeto));
      if (this.enCurso) this.miTurno = true;
      this.cdr.detectChanges();
    }, 1300);
  }

  private ejecutar(lado: 'izq' | 'der', accion: Accion): void {
    const atacante = lado === 'izq' ? this.yo! : this.rival!;
    const defensor = lado === 'izq' ? this.rival! : this.yo!;
    const r = ejecutarAccion(atacante.objeto, defensor.objeto, accion);
    this.registro.unshift(r.texto);

    // Animación + sonido en la arena
    if (accion === 'atacar' || accion === 'especial') {
      this.arena?.ataque(lado, atacante.objeto.tipo, accion === 'especial', r.valor);
      this.sS.ataque(atacante.objeto.tipo);
      setTimeout(() => (r.valor > 0 ? this.sS.golpe() : this.sS.error()), 550);
    } else if (accion === 'defender') {
      this.arena?.defensa(lado); this.sS.defensa();
    } else {
      this.arena?.cura(lado, r.valor); this.sS.curar();
    }

    if (!defensor.objeto.estaVivo()) setTimeout(() => this.terminar(lado), 650);
    this.cdr.detectChanges();
  }

  private terminar(ladoGanador: 'izq' | 'der'): void {
    this.enCurso = false;
    this.miTurno = false;
    this.ganador = ladoGanador;
    const gane = ladoGanador === 'izq';
    const ganador = gane ? this.yo! : this.rival!;
    const perdedor = gane ? this.rival! : this.yo!;
    this.registro.unshift(`🏆 ¡${ganador.objeto.nombre} gana la batalla!`);
    if (gane) { this.sS.victoria(); lanzarConfeti(); } else this.sS.derrota();

    // Contra un compañero: suma a los dos. Contra un salvaje: solo al alumno.
    const guardar$ = ganador.dto && perdedor.dto
      ? this.pjS.registrarBatalla(ganador.dto.id, perdedor.dto.id)
      : this.pjS.registrarResultado(this.miDTO!.id, gane);
    guardar$.subscribe({
      next: () => this.listar(),
      error: () => this.notificar('No se pudo guardar el resultado.', 'error'),
    });
    this.cdr.detectChanges();
  }

  notificar(texto: string, tipo: 'exito' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
