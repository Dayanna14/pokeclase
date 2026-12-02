import { Pokemon } from '../../models/Pokemon';

export type Accion = 'atacar' | 'especial' | 'defender' | 'curarse';

/** La "inteligencia" de la computadora: elige qué hace el Pokémon rival en su turno. */
export function elegirAccion(p: Pokemon): Accion {
  const azar = Math.random();
  if (p.vidaActual < p.vidaMaxima * 0.35 && p.curasRestantes > 0 && azar < 0.6) return 'curarse';
  if (azar < 0.25) return 'especial';
  if (azar < 0.4) return 'defender';
  return 'atacar';
}

/** Ejecuta una acción llamando al MÉTODO del objeto. Devuelve el daño o la curación. */
export function ejecutarAccion(a: Pokemon, d: Pokemon, accion: Accion): { valor: number; texto: string } {
  const v = Pokemon.ventaja(a.tipo, d.tipo);
  const extra = v > 1 ? ' ¡Súper efectivo!' : v < 1 ? ' Poco efectivo…' : '';
  if (accion === 'atacar') {
    const danio = a.atacar(d);
    return { valor: danio, texto: `${a.nombre}.atacar(${d.nombre}) → ${danio} de daño.${extra}` };
  }
  if (accion === 'especial') {
    const danio = a.ataqueEspecial(d);
    return danio > 0
      ? { valor: danio, texto: `${a.nombre}.ataqueEspecial(${d.nombre}) → ¡${danio} de daño! 💥${extra}` }
      : { valor: 0, texto: `${a.nombre}.ataqueEspecial(${d.nombre}) → ¡Falló! 😅` };
  }
  if (accion === 'defender') {
    a.defender();
    return { valor: 0, texto: `${a.nombre}.defender() → el próximo golpe le hará la mitad. 🛡️` };
  }
  const cura = a.curarse();
  return { valor: cura, texto: `${a.nombre}.curarse() → recupera ${cura} de vida. ❤️ (le quedan ${a.curasRestantes})` };
}
