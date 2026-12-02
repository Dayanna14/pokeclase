import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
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

@Component({
  selector: 'app-creapokemoncomponent',
  imports: [RouterLink, MatSnackBarModule, TipoemojiPipe],
  templateUrl: './creapokemoncomponent.html',
  styleUrl: './creapokemoncomponent.css',
})
export class Creapokemoncomponent implements OnInit {
  codigo = 'const miPokemon = new Pokemon("Chispita", "fuego", 40, 35, 25);';
  pokemon: Pokemon | null = null;
  error = '';
  guardando = false;
  guardado = false;
  readonly tipos = Pokemon.TIPOS;
  bonus = 0; // puntos extra ganados adivinando
  capturas: CapturaDTO[] = [];
  equipo: number[] = []; // ids de los 2 Pokémon atrapados que lo acompañan

  get maximo(): number {
    return Pokemon.PUNTOS_MAXIMOS + this.bonus;
  }

  // Apariencia: un robot generado o un Pokémon real de la PokéAPI
  imagen = '';
  pestana: 'robots' | 'pokemon' = 'robots';
  robots: string[] = [];
  buscarImagen = '';

  constructor(
    private pjS: Pokemonjugadorservice,
    private pokeS: Pokeapiservice,
    private cS: Capturaservice,
    private pS: Puntajeservice,
    private jS: Jugadorservice,
    public aS: Avatarservice,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.robots = this.aS.robots();
    const alumno = this.jS.getNombre();
    // Puntos extra según su mejor puntaje adivinando
    this.pS.mejor(alumno).subscribe({ next: m => { this.bonus = bonusPorPuntaje(m); this.leerCodigo(); this.cdr.detectChanges(); }, error: () => {} });
    // Los Pokémon que atrapó (para su apariencia y su equipo)
    this.cS.list(alumno).subscribe({ next: c => { this.capturas = c; this.cdr.detectChanges(); }, error: () => {} });
    this.leerCodigo();
    // Si ya creó uno antes, lo mostramos en el código
    this.pjS.buscarPorAlumno(this.jS.getNombre()).subscribe({
      next: p => {
        if (p) {
          this.codigo = `const miPokemon = new Pokemon("${p.nombre}", "${p.tipo}", ${p.vida}, ${p.ataque}, ${p.defensa});`;
          this.guardado = true;
          this.imagen = p.imagen ?? '';
          this.equipo = p.equipo ?? [];
          this.leerCodigo();
        }
        this.cdr.detectChanges();
      },
      error: () => {},
    });
  }

  get imagenActual(): string {
    return this.pokemon ? (this.imagen || this.aS.dePokemon(this.pokemon.nombre, this.pokemon.tipo)) : '';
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

  elegirImagen(url: string): void {
    this.imagen = url;
    this.guardado = false;
  }

  get puntosUsados(): number {
    const numeros = this.codigo.match(/,\s*(-?\d+)\s*,\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/);
    return numeros ? Number(numeros[1]) + Number(numeros[2]) + Number(numeros[3]) : 0;
  }

  cambiar(valor: string): void {
    this.codigo = valor;
    this.guardado = false;
    this.leerCodigo();
  }

  // Lee la línea  new Pokemon("nombre", "tipo", vida, ataque, defensa)  y crea el OBJETO
  leerCodigo(): void {
    this.pokemon = null;
    if (!/new\s+Pokemon\s*\(/.test(this.codigo)) {
      this.error = 'Falta crear el objeto con: new Pokemon( ... )';
      return;
    }
    const m = this.codigo.match(/new\s+Pokemon\s*\(\s*["'“”](.*?)["'“”]\s*,\s*["'“”](.*?)["'“”]\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)/);
    if (!m) {
      this.error = 'Revisa el formato: new Pokemon("nombre", "tipo", vida, ataque, defensa). Los textos van entre comillas y se separan con comas.';
      return;
    }
    try {
      // Aquí se ejecuta el CONSTRUCTOR de la clase, que valida los datos
      if (esNombreInapropiado(m[1])) throw new Error('Ese nombre no está permitido 🙅 Elige otro.');
      this.pokemon = new Pokemon(m[1].trim(), m[2].trim().toLowerCase(), Number(m[3]), Number(m[4]), Number(m[5]), this.maximo);
      this.error = '';
    } catch (e) {
      this.error = (e as Error).message;
    }
  }

  guardar(): void {
    if (!this.pokemon) return;
    const dto: PokemonJugadorDTO = {
      ...new PokemonJugadorDTO(),
      alumno: this.jS.getNombre(),
      nombre: this.pokemon.nombre,
      tipo: this.pokemon.tipo,
      vida: this.pokemon.vida,
      ataque: this.pokemon.ataque,
      defensa: this.pokemon.defensa,
      imagen: this.imagen,
      equipo: this.equipo,
    };
    this.guardando = true;
    this.pjS.guardar(dto).subscribe({
      next: () => {
        this.guardando = false;
        this.guardado = true;
        this.notificar(`¡${dto.nombre} está listo para pelear! ⚔️`, 'exito');
        this.cdr.detectChanges();
      },
      error: () => {
        this.guardando = false;
        this.notificar('No se pudo guardar. Revisa la conexión con Supabase.', 'error');
        this.cdr.detectChanges();
      },
    });
  }

  notificar(texto: string, tipo: 'exito' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
