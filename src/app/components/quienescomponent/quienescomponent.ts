import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Pokeapiservice } from '../../services/pokeapiservice';
import { Puntajeservice } from '../../services/puntajeservice';
import { Jugadorservice } from '../../services/jugadorservice';
import { Avatarservice } from '../../services/avatarservice';
import { PokemonApiDTO } from '../../models/PokemonApiDTO';
import { PuntajeDTOInsert } from '../../models/PuntajeDTOInsert';
import { Sonidoservice } from '../../services/sonidoservice';
import { Capturaservice } from '../../services/capturaservice';
import { CapturaDTO } from '../../models/CapturaDTO';
import { bonusPorPuntaje } from '../../core/utils/bonus';
import { lanzarConfeti } from '../../core/utils/confeti';
import { mensajeErrorSupabase } from '../../core/utils/error-supabase';

@Component({
  selector: 'app-quienescomponent',
  imports: [RouterLink, MatSnackBarModule],
  templateUrl: './quienescomponent.html',
  styleUrl: './quienescomponent.css',
})
export class Quienescomponent implements OnInit, OnDestroy {
  readonly DURACION = 60;

  lista: PokemonApiDTO[] = [];
  actual: PokemonApiDTO | null = null;
  opciones: PokemonApiDTO[] = [];
  elegido: PokemonApiDTO | null = null; // la opción que tocó el alumno
  estado: 'cargando' | 'listo' | 'jugando' | 'fin' | 'error' = 'cargando';
  puntos = 0;
  racha = 0;
  aciertos = 0;
  tiempo = this.DURACION;
  guardado = false;
  atrapados: PokemonApiDTO[] = []; // los que adivinó en esta partida
  mejorAntes = 0;

  private reloj?: ReturnType<typeof setInterval>;

  constructor(
    private pokeS: Pokeapiservice,
    private pS: Puntajeservice,
    private jS: Jugadorservice,
    private aS: Avatarservice,
    private sS: Sonidoservice,
    private cS: Capturaservice,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    // Pide los 151 Pokémon a la PokéAPI
    this.pokeS.list().subscribe({
      next: data => {
        this.lista = data;
        this.estado = 'listo';
        this.cdr.detectChanges();
      },
      error: () => {
        this.estado = 'error';
        this.cdr.detectChanges();
      },
    });
  }

  ngOnDestroy(): void {
    clearInterval(this.reloj);
  }

  get bonus(): number {
    return bonusPorPuntaje(Math.max(this.puntos, this.mejorAntes));
  }

  empezar(): void {
    this.atrapados = [];
    this.pS.mejor(this.jS.getNombre()).subscribe({ next: m => (this.mejorAntes = m), error: () => {} });
    this.puntos = 0; this.racha = 0; this.aciertos = 0; this.tiempo = this.DURACION; this.guardado = false;
    this.estado = 'jugando';
    this.siguiente();
    clearInterval(this.reloj);
    this.reloj = setInterval(() => {
      this.tiempo--;
      if (this.tiempo <= 0) this.terminar();
      this.cdr.detectChanges();
    }, 1000);
  }

  // Elige un Pokémon al azar y 3 opciones incorrectas
  siguiente(): void {
    this.elegido = null;
    this.actual = this.azar();
    const opciones = [this.actual];
    while (opciones.length < 4) {
      const otro = this.azar();
      if (!opciones.some(o => o.id === otro.id)) opciones.push(otro);
    }
    this.opciones = opciones.sort(() => Math.random() - 0.5);
    this.cdr.detectChanges();
  }

  responder(opcion: PokemonApiDTO): void {
    if (this.elegido || this.estado !== 'jugando') return;
    this.elegido = opcion;
    if (opcion.id === this.actual?.id) {
      this.racha++;
      this.aciertos++;
      this.puntos += 10 + Math.min(this.racha - 1, 5) * 2; // la racha da puntos extra
      this.sS.acierto();
      // ¡Lo atrapaste! Queda en tu Pokédex
      if (this.actual && !this.atrapados.some(a => a.id === this.actual!.id)) this.atrapados.push(this.actual);
    } else {
      this.racha = 0;
      this.sS.error();
    }
    setTimeout(() => {
      if (this.estado === 'jugando') this.siguiente();
    }, 900);
  }

  terminar(): void {
    clearInterval(this.reloj);
    this.estado = 'fin';
    this.elegido = null;
    if (this.puntos === 0) return;
    this.sS.victoria();
    lanzarConfeti(80);

    // Guarda los Pokémon atrapados en la Pokédex del alumno
    if (this.atrapados.length) {
      const capturas: CapturaDTO[] = this.atrapados.map(a => ({ alumno: this.jS.getNombre(), pokeid: a.id, nombre: a.nombre }));
      this.cS.insert(capturas).subscribe({ error: () => this.notificar('No se pudieron guardar tus Pokémon atrapados.', 'error') });
    }

    const puntaje: PuntajeDTOInsert = {
      alumno: this.jS.getNombre(),
      avatar: this.aS.deJugador(this.jS.getNombre()),
      puntaje: this.puntos,
    };
    this.pS.insert(puntaje).subscribe({
      next: () => {
        this.guardado = true;
        this.notificar('¡Tu puntaje se guardó en el ranking! 🏆', 'exito');
        this.cdr.detectChanges();
      },
      error: err => {
        this.notificar(mensajeErrorSupabase(err, 'guardar tu puntaje'), 'error');
        this.cdr.detectChanges();
      },
    });
  }

  notificar(texto: string, tipo: 'exito' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }

  claseOpcion(opcion: PokemonApiDTO): string {
    if (!this.elegido) return '';
    if (opcion.id === this.actual?.id) return 'correcta';
    return opcion.id === this.elegido.id ? 'incorrecta' : 'apagada';
  }

  private azar(): PokemonApiDTO {
    return this.lista[Math.floor(Math.random() * this.lista.length)];
  }
}
