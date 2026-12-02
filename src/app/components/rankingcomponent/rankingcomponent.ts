import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { PuntajeDTOList } from '../../models/PuntajeDTOList';
import { PokemonJugadorDTO } from '../../models/PokemonJugadorDTO';
import { Puntajeservice } from '../../services/puntajeservice';
import { Pokemonjugadorservice } from '../../services/pokemonjugadorservice';
import { Avatarservice } from '../../services/avatarservice';
import { TipoemojiPipe } from '../../pipes/tipoemoji-pipe';
import { RouterLink } from '@angular/router';
import { Insigniaservice } from '../../services/insigniaservice';
import { Sonidoservice } from '../../services/sonidoservice';
import { lanzarConfeti } from '../../core/utils/confeti';

@Component({
  selector: 'app-rankingcomponent',
  imports: [MatTableModule, TipoemojiPipe, RouterLink],
  templateUrl: './rankingcomponent.html',
  styleUrl: './rankingcomponent.css',
})
export class Rankingcomponent implements OnInit, OnDestroy {
  columnasPuntajes: string[] = ['c1', 'c2', 'c3'];
  columnasCampeones: string[] = ['c1', 'c2', 'c3', 'c4'];
  dataPuntajes = new MatTableDataSource<PuntajeDTOList>();
  dataCampeones = new MatTableDataSource<PokemonJugadorDTO>();
  medallas = ['🥇', '🥈', '🥉'];
  errorConexion = false;
  avisoLider = '';
  private liderPuntajes: string | null = null;
  private liderBatallas: string | null = null;

  private reloj?: ReturnType<typeof setInterval>;

  constructor(
    private pS: Puntajeservice,
    private pjS: Pokemonjugadorservice,
    public aS: Avatarservice,
    public iS: Insigniaservice,
    private sS: Sonidoservice,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.listar();
    // Se actualiza solo cada 5 segundos (ideal para el proyector)
    this.reloj = setInterval(() => this.listar(), 5000);
  }

  ngOnDestroy(): void {
    clearInterval(this.reloj);
  }

  listar(): void {
    this.pS.ranking().subscribe({
      next: data => {
        this.dataPuntajes.data = data;
        this.errorConexion = false;
        this.liderPuntajes = this.revisarLider(this.liderPuntajes, data[0]?.alumno, '⚡ ¿Quién es ese Pokémon?');
        this.cdr.detectChanges();
      },
      error: () => {
        this.errorConexion = true;
        this.cdr.detectChanges();
      },
    });
    this.pjS.list().subscribe({
      next: data => {
        this.dataCampeones.data = data.filter(p => p.victorias + p.derrotas > 0).slice(0, 10);
        const top = this.dataCampeones.data[0];
        this.liderBatallas = this.revisarLider(this.liderBatallas, top && top.victorias > 0 ? top.alumno : undefined, '⚔️ Batallas');
        this.cdr.detectChanges();
      },
    });
  }

  // Si cambia el primer puesto, mostramos un aviso grande con confeti (la primera carga no cuenta)
  private revisarLider(anterior: string | null, actual: string | undefined, juego: string): string | null {
    if (!actual) return anterior;
    if (anterior !== null && anterior !== actual) {
      this.avisoLider = `👑 ¡${actual} toma el liderazgo en ${juego}!`;
      this.sS.lider();
      lanzarConfeti();
      setTimeout(() => { this.avisoLider = ''; this.cdr.detectChanges(); }, 4500);
    }
    return actual;
  }
}
