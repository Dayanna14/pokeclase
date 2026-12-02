import { ChangeDetectorRef, Component, OnDestroy, OnInit, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { Pokemon } from '../../models/Pokemon';
import { PokemonJugadorDTO } from '../../models/PokemonJugadorDTO';
import { Pokemonjugadorservice } from '../../services/pokemonjugadorservice';
import { Jugadorservice } from '../../services/jugadorservice';
import { Avatarservice } from '../../services/avatarservice';
import { TipoemojiPipe } from '../../pipes/tipoemoji-pipe';
import { Pokeapiservice } from '../../services/pokeapiservice';
import { esNombreInapropiado } from '../../core/utils/filtro-nombres';
import { Capturaservice } from '../../services/capturaservice';
import { Puntajeservice } from '../../services/puntajeservice';
import { CapturaDTO } from '../../models/CapturaDTO';
import { bonusPorPuntaje } from '../../core/utils/bonus';
import { INICIALES, buscarEspecie, especieDe } from '../../models/Pokedex';
import { interpretar, Programa } from '../../core/utils/interprete';
import { ejecutarAccion } from '../../core/utils/ia-batalla';
import { Arenacomponent, LuchadorArena } from '../arenacomponent/arenacomponent';
import { Sonidoservice } from '../../services/sonidoservice';
import { mensajeErrorSupabase } from '../../core/utils/error-supabase';
import { Router } from '@angular/router';

const LINEAS_RIVAL = `const rival = new Pokemon("Rocky", "onix", 30, 30, 40);
miPokemon.atacar(rival);
rival.defender();
miPokemon.ataqueEspecial(rival);`;

@Component({
  selector: 'app-creapokemoncomponent',
  imports: [RouterLink, MatSnackBarModule, TipoemojiPipe, Arenacomponent],
  templateUrl: './creapokemoncomponent.html',
  styleUrl: './creapokemoncomponent.css',
})
export class Creapokemoncomponent implements OnInit, OnDestroy {
  @ViewChild(Arenacomponent) arena?: Arenacomponent;

  codigo = `const miPokemon = new Pokemon("Chispita", "pikachu", 40, 35, 25);\n${LINEAS_RIVAL}`;
  lineaError = 0;
  lineaActual = 0; // la línea que se está ejecutando

  // ▶ Ejecución del programa en la arena
  ejecutando = false;
  izq: LuchadorArena | null = null;
  der: LuchadorArena | null = null;
  salida: string[] = [];
  private activo = true;
  resultado: { titulo: string; detalle: string; gano: boolean } | null = null;
  pokemon: Pokemon | null = null;
  error = '';
  guardando = false;
  guardado = false;
  bonus = 0; // puntos extra ganados adivinando
  capturas: CapturaDTO[] = [];
  equipo: number[] = []; // ids de los 2 Pokémon atrapados que lo acompañan

  get maximo(): number {
    return Pokemon.PUNTOS_MAXIMOS + this.bonus;
  }

  // Apariencia: un robot generado o un Pokémon real de la PokéAPI

  constructor(
    private pjS: Pokemonjugadorservice,
    private pokeS: Pokeapiservice,
    private cS: Capturaservice,
    private pS: Puntajeservice,
    private jS: Jugadorservice,
    public aS: Avatarservice,
    private sS: Sonidoservice,
    private router: Router,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    const alumno = this.jS.getNombre();
    // Puntos extra según su mejor puntaje adivinando
    this.pS.mejor(alumno).subscribe({ next: m => { this.bonus = bonusPorPuntaje(m); this.leerCodigo(); this.cdr.detectChanges(); }, error: () => {} });
    // Los Pokémon que atrapó (para su apariencia y su equipo)
    this.cS.list(alumno).subscribe({ next: c => { this.capturas = c; this.leerCodigo(); this.cdr.detectChanges(); }, error: () => {} });
    this.leerCodigo();
    // Si ya creó uno antes, lo mostramos en el código
    this.pjS.buscarPorAlumno(this.jS.getNombre()).subscribe({
      next: p => {
        if (p) {
          this.codigo = `const miPokemon = new Pokemon("${p.nombre}", "${especieDe(p)}", ${p.vida}, ${p.ataque}, ${p.defensa});\n${LINEAS_RIVAL}`;
          this.guardado = true;
          this.equipo = p.equipo ?? [];
          this.leerCodigo();
        }
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  // Especies que puede usar: las 4 iniciales + las que atrapó
  get permitidas(): Set<string> {
    return new Set([...INICIALES, ...this.capturas.map(c => buscarEspecie(c.nombre)?.especie ?? '')]);
  }

  get disponibles(): string[] {
    return [...this.permitidas].filter(Boolean);
  }

  sprite(id: number): string {
    return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`;
  }

  // Elige o quita un Pokémon atrapado del equipo (máximo 2)
  alternarEquipo(id: number): void {
    if (this.equipo.includes(id)) this.equipo = this.equipo.filter(x => x !== id);
    else if (this.equipo.length < 2) this.equipo = [...this.equipo, id];
    this.guardado = false;
  }


  ngOnDestroy(): void {
    this.activo = false;
  }

  get numeros(): number[] {
    return Array.from({ length: this.codigo.split('\n').length }, (_, i) => i + 1);
  }

  get puntosUsados(): number {
    return this.pokemon ? this.pokemon.vida + this.pokemon.ataque + this.pokemon.defensa : 0;
  }

  cambiar(valor: string): void {
    this.codigo = valor;
    this.guardado = false;
    this.leerCodigo();
  }

  // Lee el programa: crea los OBJETOS (corre el constructor) y revisa las órdenes, sin ejecutarlas todavía
  leerCodigo(): Programa {
    const prog = interpretar(this.codigo, this.maximo, this.permitidas);
    const nombreMio = prog.objetos.has('miPokemon') ? 'miPokemon' : prog.orden[0];
    this.pokemon = nombreMio ? prog.objetos.get(nombreMio) ?? null : null;
    this.error = prog.error ? `Línea ${prog.error.linea}: ${prog.error.mensaje}` : '';
    this.lineaError = prog.error?.linea ?? 0;
    if (!prog.error && this.pokemon && esNombreInapropiado(this.pokemon.nombre)) {
      this.error = 'Ese nombre no está permitido 🙅 Elige otro.';
      this.pokemon = null;
    }
    return prog;
  }

  /** ▶ Ejecuta el programa del alumno línea por línea y lo muestra en la arena. */
  async ejecutar(): Promise<void> {
    if (this.ejecutando) return;
    const prog = this.leerCodigo();
    if (prog.error || this.error) return;
    const [a, b] = prog.orden;
    const objA = prog.objetos.get(a)!, objB = b ? prog.objetos.get(b)! : null;
    this.izq = { objeto: objA, imagen: objA.imagen, subtitulo: `${a} · ${objA.nombreEspecie}` };
    this.der = objB ? { objeto: objB, imagen: objB.imagen, subtitulo: `${b} · ${objB.nombreEspecie}` } : null;
    this.resultado = null;
    this.salida = [`▶ Se crearon ${prog.orden.length} objetos: ${prog.orden.join(' y ')}`];
    this.ejecutando = true;
    this.cdr.detectChanges();
    document.getElementById('programa-arena')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    this.arena?.entrada('izq'); if (objB) this.arena?.entrada('der');
    await this.esperar(900);

    for (const paso of prog.pasos) {
      if (!this.activo) return;
      this.lineaActual = paso.linea;
      const sujeto = prog.objetos.get(paso.sujeto)!;
      const objetivo = paso.objetivo ? prog.objetos.get(paso.objetivo)! : sujeto;
      const lado = paso.sujeto === a ? 'izq' : 'der';
      if (!sujeto.estaVivo()) { this.salida.unshift(`Línea ${paso.linea}: ${sujeto.nombre} está debilitado y no puede actuar.`); continue; }
      const r = ejecutarAccion(sujeto, objetivo, paso.accion);
      this.salida.unshift(`Línea ${paso.linea} → ${r.texto}`);
      if (paso.accion === 'atacar' || paso.accion === 'especial') {
        this.arena?.ataque(lado, sujeto.tipo, paso.accion === 'especial', r.valor);
        this.sS.ataque(sujeto.tipo);
      } else if (paso.accion === 'defender') { this.arena?.defensa(lado); this.sS.defensa(); }
      else { this.arena?.cura(lado, r.valor); this.sS.curar(); }
      this.cdr.detectChanges();
      await this.esperar(1300);
      if (!objetivo.estaVivo()) { this.salida.unshift(`💫 ¡${objetivo.nombre} se debilitó!`); break; }
    }
    this.lineaActual = 0;
    this.ejecutando = false;
    this.salida.unshift('✅ ¡Tu programa terminó!');
    // Explica qué pasó al final, para que el alumno sepa qué hacer después
    const vida = (o: Pokemon) => `${o.vidaActual}/${o.vidaMaxima}`;
    if (objB && !objB.estaVivo()) {
      this.resultado = { gano: true, titulo: `🏆 ¡Tu programa debilitó a ${objB.nombre}!`, detalle: `${objA.nombre} quedó con ${vida(objA)} de vida. Ahora guarda tu Pokémon y reta a tus compañeros en Batallas.` };
      this.sS.victoria();
    } else if (!objA.estaVivo()) {
      this.resultado = { gano: false, titulo: `😵 ${objA.nombre} se debilitó`, detalle: 'Cambia los números o el orden de las órdenes. Por ejemplo, agrega miPokemon.curarse(); o miPokemon.defender(); y vuelve a ejecutar.' };
      this.sS.derrota();
    } else {
      this.resultado = { gano: false, titulo: `Se acabaron tus líneas: ${objB ? objB.nombre + ' sigue en pie (' + vida(objB) + ')' : 'no hay rival'}`, detalle: objB ? `🎯 Reto: agrega más líneas como ${a}.atacar(${b}); o ${a}.ataqueEspecial(${b}); hasta debilitar a ${objB.nombre}. El programa solo hace lo que tú escribes.` : 'Crea un rival en la línea 2 para poder atacar.' };
      this.sS.defensa();
    }
    this.cdr.detectChanges();
  }

  guardarEIrABatallas(): void {
    this.guardar(() => this.router.navigate(['/batalla']));
  }

  private esperar(ms: number): Promise<void> {
    return new Promise(r => setTimeout(r, ms));
  }

  guardar(despues?: () => void): void {
    if (!this.pokemon) return;
    const dto: PokemonJugadorDTO = {
      ...new PokemonJugadorDTO(),
      alumno: this.jS.getNombre(),
      nombre: this.pokemon.nombre,
      tipo: this.pokemon.tipo,
      vida: this.pokemon.vida,
      ataque: this.pokemon.ataque,
      defensa: this.pokemon.defensa,
      especie: this.pokemon.especie,
      imagen: '',
      equipo: this.equipo,
    };
    this.guardando = true;
    this.pjS.guardar(dto).subscribe({
      next: () => {
        this.guardando = false;
        this.guardado = true;
        this.notificar(`¡${dto.nombre} está listo para pelear! ⚔️`, 'exito');
        despues?.();
        this.cdr.detectChanges();
      },
      error: err => {
        this.guardando = false;
        this.notificar(mensajeErrorSupabase(err, 'guardar tu Pokémon'), 'error');
        this.cdr.detectChanges();
      },
    });
  }

  notificar(texto: string, tipo: 'exito' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
