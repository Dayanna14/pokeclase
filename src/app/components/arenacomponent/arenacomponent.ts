import { ChangeDetectorRef, Component, Input } from '@angular/core';
import { Pokemon } from '../../models/Pokemon';
import { TipoemojiPipe } from '../../pipes/tipoemoji-pipe';

/** Lo que la arena necesita saber de cada luchador. */
export interface LuchadorArena {
  objeto: Pokemon;
  imagen: string;
  subtitulo: string;
}

type Lado = 'izq' | 'der';
interface Proyectil { id: number; emoji: string; hacia: Lado; especial: boolean; falla: boolean; }
interface Flotante { id: number; lado: Lado; texto: string; clase: string; }

const PROYECTILES: Record<string, string> = { agua: '💧', fuego: '🔥', 'eléctrico': '⚡', planta: '🍃', roca: '🪨', normal: '⭐' };

/**
 * Arena de batalla reutilizable (la usan Batallas y el Gran Torneo).
 * El componente padre le pasa los luchadores con @Input y llama a sus métodos para animar.
 */
@Component({
  selector: 'app-arenacomponent',
  imports: [TipoemojiPipe],
  templateUrl: './arenacomponent.html',
  styleUrl: './arenacomponent.css',
})
export class Arenacomponent {
  @Input() izq: LuchadorArena | null = null;   // abajo a la izquierda (tú)
  @Input() der: LuchadorArena | null = null;   // arriba a la derecha (rival)
  @Input() ganador: Lado | null = null;

  estado: Record<string, string> = { izq: '', der: '' };
  proyectiles: Proyectil[] = [];
  flotantes: Flotante[] = [];
  private contador = 0;

  constructor(private cdr: ChangeDetectorRef) {}

  porcentaje(l: LuchadorArena): number {
    return (l.objeto.vidaActual / l.objeto.vidaMaxima) * 100;
  }

  /** El atacante salta hacia adelante y lanza su proyectil según su tipo. */
  ataque(atacante: Lado, tipo: string, especial: boolean, danio: number): void {
    const objetivo: Lado = atacante === 'izq' ? 'der' : 'izq';
    const falla = especial && danio === 0;
    this.momentaneo(atacante, 'atacando', 450);
    const p: Proyectil = { id: ++this.contador, emoji: PROYECTILES[tipo] ?? '⭐', hacia: objetivo, especial, falla };
    this.proyectiles.push(p);
    setTimeout(() => {
      this.proyectiles = this.proyectiles.filter(x => x.id !== p.id);
      if (falla) {
        this.momentaneo(objetivo, 'esquiva', 500);
        this.flotar(objetivo, '¡Falló!', 'falla');
      } else {
        this.momentaneo(objetivo, 'golpeado', 500);
        this.flotar(objetivo, `-${danio}`, especial ? 'danio grande' : 'danio');
      }
      this.cdr.detectChanges();
    }, 550);
    this.cdr.detectChanges();
  }

  /** Un Pokémon entra a la batalla (al empezar o al cambiar). */
  entrada(lado: Lado): void {
    this.momentaneo(lado, 'entrando', 600);
    this.cdr.detectChanges();
  }

  defensa(lado: Lado): void {
    this.flotar(lado, '🛡️', 'icono');
    this.cdr.detectChanges();
  }

  cura(lado: Lado, valor: number): void {
    this.momentaneo(lado, 'curando', 900);
    this.flotar(lado, `+${valor}`, 'cura');
    ['❤️', '💚', '❤️'].forEach((c, i) => setTimeout(() => { this.flotar(lado, c, 'corazon'); this.cdr.detectChanges(); }, i * 150));
    this.cdr.detectChanges();
  }

  private momentaneo(lado: Lado, clase: string, ms: number): void {
    this.estado[lado] = clase;
    setTimeout(() => { if (this.estado[lado] === clase) { this.estado[lado] = ''; this.cdr.detectChanges(); } }, ms);
  }

  private flotar(lado: Lado, texto: string, clase: string): void {
    const f: Flotante = { id: ++this.contador, lado, texto, clase };
    this.flotantes.push(f);
    setTimeout(() => { this.flotantes = this.flotantes.filter(x => x.id !== f.id); this.cdr.detectChanges(); }, 1100);
  }
}
