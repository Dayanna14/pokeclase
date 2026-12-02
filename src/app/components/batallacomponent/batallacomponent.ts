import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Observable, forkJoin, map, of } from 'rxjs';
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
import { mensajeErrorSupabase } from '../../core/utils/error-supabase';
import { BONUS_MAXIMO } from '../../core/utils/bonus';
import { especieDe } from '../../models/Pokedex';

type Lado = 'izq' | 'der';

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
  preparando = false;
  errorConexion = false;

  // ⭐ Un EQUIPO es una lista de objetos: Pokemon[]
  equipoYo: LuchadorArena[] = [];
  equipoRival: LuchadorArena[] = [];
  iYo = 0;
  iRival = 0;
  rivalDTO: PokemonJugadorDTO | null = null; // dueño del equipo rival (null = salvajes)

  registro: string[] = [];
  enCurso = false;
  miTurno = false;
  ganador: Lado | null = null;

  constructor(
    private pjS: Pokemonjugadorservice,
    private pokeS: Pokeapiservice,
    private jS: Jugadorservice,
    public aS: Avatarservice,
    private sS: Sonidoservice,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar,
  ) {}

  get yo(): LuchadorArena | null { return this.equipoYo.at(this.iYo) ?? null; }
  get rival(): LuchadorArena | null { return this.equipoRival.at(this.iRival) ?? null; }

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

  // Arma el equipo de un alumno: su líder (DTO → objeto) + sus Pokémon atrapados (PokéAPI → objetos)
  private cargarEquipo(dto: PokemonJugadorDTO): Observable<LuchadorArena[]> {
    const lider: LuchadorArena = {
      objeto: new Pokemon(dto.nombre, especieDe(dto), dto.vida, dto.ataque, dto.defensa, Pokemon.PUNTOS_MAXIMOS + BONUS_MAXIMO),
      imagen: this.aS.imagenDe(dto),
      subtitulo: `líder de ${dto.alumno}`,
    };
    const ids = (dto.equipo ?? []).slice(0, 2);
    if (!ids.length) return of([lider]);
    return forkJoin(ids.map(id => this.pokeS.porId(id))).pipe(
      map(lista => [lider, ...lista.map(s => ({ objeto: s.pokemon, imagen: s.imagen, subtitulo: `equipo de ${dto.alumno}` }))]),
    );
  }

  retar(rivalDTO: PokemonJugadorDTO): void {
    if (!this.miDTO || this.enCurso || this.preparando) return;
    this.preparar(this.cargarEquipo(rivalDTO), rivalDTO);
  }

  retarSalvaje(): void {
    if (!this.miDTO || this.enCurso || this.preparando) return;
    const cuantos = 1 + Math.min(2, (this.miDTO.equipo ?? []).length); // tantos salvajes como Pokémon tengas
    const salvajes = forkJoin(Array.from({ length: cuantos }, () => this.pokeS.salvajeAleatorio())).pipe(
      map(lista => lista.map(s => ({ objeto: s.pokemon, imagen: s.imagen, subtitulo: 'Pokémon salvaje' }))),
    );
    this.preparar(salvajes, null);
  }

  private preparar(equipoRival$: Observable<LuchadorArena[]>, rivalDTO: PokemonJugadorDTO | null): void {
    this.preparando = true;
    forkJoin([this.cargarEquipo(this.miDTO!), equipoRival$]).subscribe({
      next: ([mio, suyo]) => {
        this.preparando = false;
        // Batalla pareja: los dos equipos con la misma cantidad de Pokémon (la del más chico)
        const n = Math.min(mio.length, suyo.length);
        this.empezar(mio.slice(0, n), suyo.slice(0, n), rivalDTO);
      },
      error: () => { this.preparando = false; this.notificar('No se pudo cargar a los Pokémon (PokéAPI).', 'error'); this.cdr.detectChanges(); },
    });
    this.cdr.detectChanges();
  }

  private empezar(mio: LuchadorArena[], suyo: LuchadorArena[], rivalDTO: PokemonJugadorDTO | null): void {
    this.equipoYo = mio; this.equipoRival = suyo; this.iYo = 0; this.iRival = 0;
    this.rivalDTO = rivalDTO;
    this.ganador = null;
    this.enCurso = true;
    const empiezoYo = Math.random() < 0.5;
    this.registro = [`¡Equipo de ${mio.length} vs equipo de ${suyo.length}! Empieza ${empiezoYo ? this.yo!.objeto.nombre : this.rival!.objeto.nombre}.`];
    this.miTurno = empiezoYo;
    this.cdr.detectChanges();
    this.arena?.entrada('izq'); this.arena?.entrada('der');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (!empiezoYo) this.turnoRival();
  }

  /** El alumno elige qué hace en su turno. Cada botón llama a un MÉTODO del objeto. */
  jugar(accion: Accion): void {
    if (!this.miTurno || !this.enCurso || !this.yo?.objeto.estaVivo() || !this.rival?.objeto.estaVivo()) return;
    if (accion === 'curarse' && this.yo.objeto.curasRestantes === 0) return;
    this.miTurno = false;
    this.ejecutar('izq', accion);
    if (this.enCurso) this.turnoRival();
  }

  /** Cambiar de Pokémon también gasta el turno, como en los juegos. */
  cambiar(i: number): void {
    if (!this.miTurno || !this.enCurso || i === this.iYo || !this.equipoYo.at(i)?.objeto.estaVivo()) return;
    this.miTurno = false;
    const antes = this.yo!.objeto.nombre;
    this.iYo = i;
    this.registro.unshift(`¡Vuelve, ${antes}! ¡Adelante, ${this.yo!.objeto.nombre}! 🔄`);
    this.sS.defensa();
    this.cdr.detectChanges();
    this.arena?.entrada('izq');
    this.turnoRival();
  }

  // El rival lo controla la computadora
  private turnoRival(): void {
    setTimeout(() => {
      if (!this.enCurso || !this.rival?.objeto.estaVivo() || !this.yo?.objeto.estaVivo()) {
        if (this.enCurso) this.turnoRival(); // espera a que entre el siguiente Pokémon
        return;
      }
      this.ejecutar('der', elegirAccion(this.rival.objeto));
      if (this.enCurso) setTimeout(() => { this.miTurno = this.enCurso; this.cdr.detectChanges(); }, this.yo?.objeto.estaVivo() ? 0 : 1000);
      this.cdr.detectChanges();
    }, 1300);
  }

  private ejecutar(lado: Lado, accion: Accion): void {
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

    if (!defensor.objeto.estaVivo()) this.debilitado(lado === 'izq' ? 'der' : 'izq');
    this.cdr.detectChanges();
  }

  // Un Pokémon se debilitó: entra el siguiente de su equipo, o se acaba la batalla
  private debilitado(ladoCaido: Lado): void {
    const equipo = ladoCaido === 'izq' ? this.equipoYo : this.equipoRival;
    const caido = ladoCaido === 'izq' ? this.yo! : this.rival!;
    this.registro.unshift(`💫 ¡${caido.objeto.nombre} se debilitó!`);
    const siguiente = equipo.findIndex(l => l.objeto.estaVivo());
    if (siguiente === -1) {
      setTimeout(() => this.terminar(ladoCaido === 'izq' ? 'der' : 'izq'), 650);
      return;
    }
    setTimeout(() => {
      if (ladoCaido === 'izq') this.iYo = siguiente; else this.iRival = siguiente;
      const nuevo = ladoCaido === 'izq' ? this.yo! : this.rival!;
      this.registro.unshift(`¡Adelante, ${nuevo.objeto.nombre}!`);
      this.cdr.detectChanges();
      this.arena?.entrada(ladoCaido);
    }, 900);
  }

  private terminar(ladoGanador: Lado): void {
    this.enCurso = false;
    this.miTurno = false;
    this.ganador = ladoGanador;
    const gane = ladoGanador === 'izq';
    this.registro.unshift(gane ? '🏆 ¡Tu equipo gana la batalla!' : `🏆 ¡Gana el equipo ${this.rivalDTO ? 'de ' + this.rivalDTO.alumno : 'salvaje'}!`);
    if (gane) { this.sS.victoria(); lanzarConfeti(); } else this.sS.derrota();

    // Contra un compañero: suma a los dos. Contra salvajes: solo al alumno.
    const guardar$ = this.rivalDTO
      ? this.pjS.registrarBatalla(gane ? this.miDTO!.id : this.rivalDTO.id, gane ? this.rivalDTO.id : this.miDTO!.id)
      : this.pjS.registrarResultado(this.miDTO!.id, gane);
    guardar$.subscribe({
      next: () => this.listar(),
      error: err => this.notificar(mensajeErrorSupabase(err, 'guardar el resultado'), 'error'),
    });
    this.cdr.detectChanges();
  }

  revancha(): void {
    if (this.rivalDTO) this.retar(this.rivalDTO); else this.retarSalvaje();
  }

  notificar(texto: string, tipo: 'exito' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
