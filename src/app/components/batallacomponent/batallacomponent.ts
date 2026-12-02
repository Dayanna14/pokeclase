import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Pokemon } from '../../models/Pokemon';
import { PokemonJugadorDTO } from '../../models/PokemonJugadorDTO';
import { Pokemonjugadorservice } from '../../services/pokemonjugadorservice';
import { Pokeapiservice } from '../../services/pokeapiservice';
import { Jugadorservice } from '../../services/jugadorservice';
import { Avatarservice } from '../../services/avatarservice';
import { TipoemojiPipe } from '../../pipes/tipoemoji-pipe';

type Accion = 'atacar' | 'especial' | 'defender' | 'curarse';

interface Luchador { objeto: Pokemon; imagen: string; dueno: string; dto: PokemonJugadorDTO | null; }

@Component({
  selector: 'app-batallacomponent',
  imports: [RouterLink, MatSnackBarModule, TipoemojiPipe],
  templateUrl: './batallacomponent.html',
  styleUrl: './batallacomponent.css',
})
export class Batallacomponent implements OnInit, OnDestroy {
  miDTO: PokemonJugadorDTO | null = null;
  rivales: PokemonJugadorDTO[] = [];
  cargando = true;
  errorConexion = false;

  yo: Luchador | null = null;
  rival: Luchador | null = null;
  registro: string[] = [];
  enCurso = false;
  ganador: Luchador | null = null;
  turnoGolpeado: 'yo' | 'rival' | null = null;
  miTurno = false;

  constructor(
    private pjS: Pokemonjugadorservice,
    private pokeS: Pokeapiservice,
    private jS: Jugadorservice,
    public aS: Avatarservice,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.listar();
  }

  ngOnDestroy(): void {
    this.enCurso = false;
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
      imagen: this.aS.dePokemon(dto.nombre, dto.tipo),
      dueno: dto.alumno,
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
      next: s => this.empezar({ objeto: s.pokemon, imagen: s.imagen, dueno: 'Pokémon salvaje', dto: null }),
      error: () => this.notificar('No se pudo traer un Pokémon salvaje de la PokéAPI.', 'error'),
    });
  }

  private empezar(rival: Luchador): void {
    this.yo = this.aLuchador(this.miDTO!);
    this.rival = rival;
    this.ganador = null;
    this.enCurso = true;
    this.turnoGolpeado = null;
    const empiezoYo = Math.random() < 0.5;
    this.registro = [`¡${this.yo.objeto.nombre} vs ${rival.objeto.nombre}! Empieza ${empiezoYo ? this.yo.objeto.nombre : rival.objeto.nombre}.`];
    this.miTurno = empiezoYo;
    if (!empiezoYo) this.turnoRival();
    this.cdr.detectChanges();
  }

  /** El alumno elige qué hace en su turno. Cada botón llama a un MÉTODO del objeto. */
  jugar(accion: Accion): void {
    if (!this.miTurno || !this.enCurso || !this.yo || !this.rival) return;
    if (accion === 'curarse' && this.yo.objeto.curasRestantes === 0) return;
    this.miTurno = false;
    this.ejecutar(this.yo, this.rival, accion);
    if (this.enCurso) this.turnoRival();
  }

  // El rival lo controla la computadora con reglas simples
  private turnoRival(): void {
    setTimeout(() => {
      if (!this.enCurso || !this.yo || !this.rival) return;
      const r = this.rival.objeto;
      let accion: Accion = 'atacar';
      const azar = Math.random();
      if (r.vidaActual < r.vidaMaxima * 0.35 && r.curasRestantes > 0 && azar < 0.6) accion = 'curarse';
      else if (azar < 0.25) accion = 'especial';
      else if (azar < 0.4) accion = 'defender';
      this.ejecutar(this.rival, this.yo, accion);
      if (this.enCurso) this.miTurno = true;
      this.cdr.detectChanges();
    }, 1000);
  }

  private ejecutar(atacante: Luchador, defensor: Luchador, accion: Accion): void {
    const a = atacante.objeto, d = defensor.objeto;
    let linea = '';
    this.turnoGolpeado = null;
    if (accion === 'atacar') {
      const danio = a.atacar(d);
      linea = `${a.nombre}.atacar(${d.nombre}) → ${danio} de daño.${this.textoVentaja(a, d)}`;
      this.turnoGolpeado = defensor === this.yo ? 'yo' : 'rival';
    } else if (accion === 'especial') {
      const danio = a.ataqueEspecial(d);
      linea = danio > 0
        ? `${a.nombre}.ataqueEspecial(${d.nombre}) → ¡${danio} de daño! 💥${this.textoVentaja(a, d)}`
        : `${a.nombre}.ataqueEspecial(${d.nombre}) → ¡Falló! 😅`;
      if (danio > 0) this.turnoGolpeado = defensor === this.yo ? 'yo' : 'rival';
    } else if (accion === 'defender') {
      a.defender();
      linea = `${a.nombre}.defender() → el próximo golpe le hará la mitad. 🛡️`;
    } else {
      const cura = a.curarse();
      linea = `${a.nombre}.curarse() → recupera ${cura} de vida. ❤️ (le quedan ${a.curasRestantes})`;
    }
    this.registro.unshift(linea);
    if (!d.estaVivo()) this.terminar(atacante, defensor);
    this.cdr.detectChanges();
  }

  private textoVentaja(a: Pokemon, d: Pokemon): string {
    const v = Pokemon.ventaja(a.tipo, d.tipo);
    return v > 1 ? ' ¡Súper efectivo!' : v < 1 ? ' Poco efectivo…' : '';
  }

  private terminar(ganador: Luchador, perdedor: Luchador): void {
    this.enCurso = false;
    this.miTurno = false;
    this.ganador = ganador;
    this.registro.unshift(`🏆 ¡${ganador.objeto.nombre} gana la batalla!`);
    const gane = ganador === this.yo;

    // Contra un compañero: suma a los dos. Contra un salvaje: solo al alumno.
    const guardar$ = ganador.dto && perdedor.dto
      ? this.pjS.registrarBatalla(ganador.dto.id, perdedor.dto.id)
      : this.pjS.registrarResultado(this.miDTO!.id, gane);
    guardar$.subscribe({
      next: () => {
        this.notificar(gane ? '¡Ganaste! +1 victoria en el ranking 🏆' : 'Perdiste esta vez. ¡Cambia tu estrategia y vuelve a intentarlo!', gane ? 'exito' : 'error');
        this.listar();
      },
      error: () => this.notificar('No se pudo guardar el resultado.', 'error'),
    });
  }

  porcentajeVida(l: Luchador): number {
    return (l.objeto.vidaActual / l.objeto.vidaMaxima) * 100;
  }

  notificar(texto: string, tipo: 'exito' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
