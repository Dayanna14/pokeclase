import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { Jugadorservice } from '../../services/jugadorservice';
import { Avatarservice } from '../../services/avatarservice';
import { nombreApropiadoValidator } from '../../core/utils/filtro-nombres';

@Component({
  selector: 'app-homecomponent',
  imports: [ReactiveFormsModule, RouterLink, MatFormFieldModule, MatInputModule, MatIconModule],
  templateUrl: './homecomponent.html',
  styleUrl: './homecomponent.css',
})
export class Homecomponent {
  form: FormGroup;
  nombreActual = '';
  mostrarQR = false;
  readonly link = window.location.origin;

  // API de QR: convierte el link de la página en un código QR para escanear con el celular
  get qr(): string {
    return `https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=10&data=${encodeURIComponent(this.link)}`;
  }

  constructor(
    private fb: FormBuilder,
    private jS: Jugadorservice,
    public aS: Avatarservice,
    private router: Router,
  ) {
    this.nombreActual = this.jS.getNombre();
    this.form = this.fb.group({
      nombre: [this.nombreActual, [Validators.required, Validators.minLength(2), Validators.maxLength(20), nombreApropiadoValidator]],
    });
  }

  // Avatar en vivo mientras escribe
  get vistaPrevia(): string {
    const nombre = (this.form.value.nombre ?? '').trim();
    return this.aS.deJugador(nombre || 'PokéClase');
  }

  entrar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.jS.registrar(this.form.value.nombre);
    this.router.navigate(['/quien-es']);
  }

  cambiarJugador(): void {
    this.jS.salir();
    this.nombreActual = '';
    this.form.reset({ nombre: '' });
  }
}
