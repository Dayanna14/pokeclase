import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Jugadorservice } from '../../services/jugadorservice';

// Solo deja entrar a los juegos si el alumno ya escribió su nombre
export const jugadorGuard: CanActivateFn = () => {
  const jS = inject(Jugadorservice);
  const router = inject(Router);
  return jS.estaRegistrado() ? true : router.createUrlTree(['/inicio']);
};
