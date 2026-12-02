import { Routes } from '@angular/router';
import { Homecomponent } from './components/homecomponent/homecomponent';
import { Quienescomponent } from './components/quienescomponent/quienescomponent';
import { Creapokemoncomponent } from './components/creapokemoncomponent/creapokemoncomponent';
import { Batallacomponent } from './components/batallacomponent/batallacomponent';
import { Rankingcomponent } from './components/rankingcomponent/rankingcomponent';
import { Cierrecomponent } from './components/cierrecomponent/cierrecomponent';
import { jugadorGuard } from './core/guards/jugador-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'inicio', pathMatch: 'full' },
  { path: 'inicio', component: Homecomponent },
  { path: 'quien-es', component: Quienescomponent, canActivate: [jugadorGuard] },
  { path: 'crea-tu-pokemon', component: Creapokemoncomponent, canActivate: [jugadorGuard] },
  { path: 'batalla', component: Batallacomponent, canActivate: [jugadorGuard] },
  { path: 'ranking', component: Rankingcomponent },
  { path: 'cierre', component: Cierrecomponent },
  { path: '**', redirectTo: 'inicio' },
];
