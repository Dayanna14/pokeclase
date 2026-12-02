import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { forkJoin } from 'rxjs';
import { Adminservice } from '../../services/adminservice';
import { Puntajeservice } from '../../services/puntajeservice';
import { Pokemonjugadorservice } from '../../services/pokemonjugadorservice';

interface Jugador { alumno: string; pokemon: string; }

/** Panel de los expositores (ruta /admin): borrar un nombre inapropiado o reiniciar todo. */
@Component({
  selector: 'app-admincomponent',
  imports: [ReactiveFormsModule, MatFormFieldModule, MatInputModule, MatIconModule, MatSnackBarModule],
  templateUrl: './admincomponent.html',
  styleUrl: './admincomponent.css',
})
export class Admincomponent implements OnInit {
  form: FormGroup;
  autorizado = false;
  jugadores: Jugador[] = [];
  confirmarBorrar = '';
  confirmarReinicio = false;

  constructor(
    private fb: FormBuilder,
    private adS: Adminservice,
    private pS: Puntajeservice,
    private pjS: Pokemonjugadorservice,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar,
  ) {
    this.form = this.fb.group({ pin: ['', Validators.required] });
  }

  ngOnInit(): void {
    if (this.adS.pin) this.entrar(this.adS.pin);
  }

  ingresar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.entrar(this.form.value.pin);
  }

  private entrar(pin: string): void {
    this.adS.verificar(pin).subscribe({
      next: ok => {
        this.autorizado = ok;
        if (ok) { this.adS.guardarPin(pin); this.listar(); }
        else { this.adS.salir(); this.notificar('PIN incorrecto', 'error'); }
        this.cdr.detectChanges();
      },
      error: () => this.notificar('No se pudo verificar. ¿Corriste el SQL de actualización en Supabase?', 'error'),
    });
  }

  listar(): void {
    forkJoin([this.pS.alumnos(), this.pjS.list()]).subscribe({
      next: ([conPuntaje, pokemones]) => {
        const nombres = [...new Set([...conPuntaje, ...pokemones.map(p => p.alumno)])].sort((a, b) => a.localeCompare(b));
        this.jugadores = nombres.map(a => ({ alumno: a, pokemon: pokemones.find(p => p.alumno === a)?.nombre ?? '—' }));
        this.cdr.detectChanges();
      },
    });
  }

  borrar(alumno: string): void {
    if (this.confirmarBorrar !== alumno) { this.confirmarBorrar = alumno; return; }
    this.confirmarBorrar = '';
    this.adS.borrarJugador(alumno).subscribe({
      next: () => { this.notificar(`Se borró a «${alumno}» del ranking`, 'exito'); this.listar(); },
      error: () => this.notificar('No se pudo borrar', 'error'),
    });
  }

  reiniciar(): void {
    if (!this.confirmarReinicio) { this.confirmarReinicio = true; return; }
    this.confirmarReinicio = false;
    this.adS.reiniciar().subscribe({
      next: () => { this.notificar('Todo quedó en cero. ¡Listo para la clase!', 'exito'); this.listar(); },
      error: () => this.notificar('No se pudo reiniciar', 'error'),
    });
  }

  salir(): void {
    this.adS.salir();
    this.autorizado = false;
    this.form.reset();
  }

  notificar(texto: string, tipo: 'exito' | 'error'): void {
    this.snackBar.open(texto, 'Cerrar', { duration: 4000, verticalPosition: 'top', panelClass: ['noti-' + tipo] });
  }
}
