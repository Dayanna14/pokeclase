import { ChangeDetectorRef, Component, OnDestroy, OnInit } from '@angular/core';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { PuntajeDTOList } from '../../models/PuntajeDTOList';
import { PokemonJugadorDTO } from '../../models/PokemonJugadorDTO';
import { Puntajeservice } from '../../services/puntajeservice';
import { Pokemonjugadorservice } from '../../services/pokemonjugadorservice';
import { Avatarservice } from '../../services/avatarservice';
import { TipoemojiPipe } from '../../pipes/tipoemoji-pipe';

@Component({
  selector: 'app-rankingcomponent',
  imports: [MatTableModule, TipoemojiPipe],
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

  private reloj?: ReturnType<typeof setInterval>;

  constructor(
    private pS: Puntajeservice,
    private pjS: Pokemonjugadorservice,
    public aS: Avatarservice,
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
        this.cdr.detectChanges();
      },
    });
  }
}
