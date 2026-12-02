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

  private reloj?: ReturnType<typeof setInterval>;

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
    clearInterval(this.reloj);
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
    let turnoDeYo = Math.random() < 0.5;
    this.registro = [`¡${this.yo.objeto.nombre} vs ${rival.objeto.nombre}! Empieza ${turnoDeYo ? this.yo.objeto.nombre : rival.objeto.nombre}.`];
    this.cdr.detectChanges();

    clearInterval(this.reloj);
    this.reloj = setInterval(() => {
      const atacante = turnoDeYo ? this.yo! : this.rival!;
      const defensor = turnoDeYo ? this.rival! : this.yo!;

      // ⭐ Aquí se usa el MÉTODO atacar() de la clase Pokemon
      const danio = atacante.objeto.atacar(defensor.objeto);
      const ventaja = Pokemon.ventaja(atacante.objeto.tipo, defensor.objeto.tipo);
      const extra = ventaja > 1 ? ' ¡Súper efectivo!' : ventaja < 1 ? ' Poco efectivo…' : '';
      this.registro.unshift(`${atacante.objeto.nombre}.atacar(${defensor.objeto.nombre}) → ${danio} de daño.${extra}`);
      this.turnoGolpeado = turnoDeYo ? 'rival' : 'yo';

      if (!defensor.objeto.estaVivo()) this.terminar(atacante, defensor);
      turnoDeYo = !turnoDeYo;
      this.cdr.detectChanges();
    }, 1100);
  }

  private terminar(ganador: Luchador, perdedor: Luchador): void {
    clearInterval(this.reloj);
    this.enCurso = false;
    this.ganador = ganador;
    this.registro.unshift(`🏆 ¡${ganador.objeto.nombre} gana la batalla!`);

    // Solo las batallas contra compañeros cuentan para el ranking
    if (ganador.dto && perdedor.dto) {
      this.pjS.registrarBatalla(ganador.dto.id, perdedor.dto.id).subscribe({
        next: () => this.listar(),
        error: () => this.notificar('No se pudo guardar el resultado.', 'error'),
      });
    }
  }

  porcentajeVida(l: Luchador): number {
    return (l.objeto.vidaActual / l.objeto.vidaMaxima) * 100;
  }

  notificar(texto: string, tipo: 'exito' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
