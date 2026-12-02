import { Pokemon } from '../../models/Pokemon';
import { Accion } from './ia-batalla';

/** Una orden del programa: sujeto.metodo(objetivo) */
export interface Paso { linea: number; sujeto: string; accion: Accion; objetivo: string | null; texto: string; }

export interface Programa {
  objetos: Map<string, Pokemon>;  // variables creadas con new Pokemon(...)
  orden: string[];                 // en el orden en que se crearon
  pasos: Paso[];
  error: { linea: number; mensaje: string } | null;
}

const METODOS: Record<string, { accion: Accion; conRival: boolean }> = {
  atacar: { accion: 'atacar', conRival: true },
  ataqueEspecial: { accion: 'especial', conRival: true },
  defender: { accion: 'defender', conRival: false },
  curarse: { accion: 'curarse', conRival: false },
};

function parecido(a: string, b: string): boolean {
  const x = a.toLowerCase(), y = b.toLowerCase();
  if (x === y) return true;
  let dif = Math.abs(x.length - y.length);
  for (let i = 0; i < Math.min(x.length, y.length); i++) if (x[i] !== y[i]) dif++;
  return dif <= 2;
}

/**
 * Lee el programa del alumno línea por línea.
 *  - const nombre = new Pokemon("Chispita", "pikachu", 40, 35, 25);   → crea un OBJETO (corre el constructor)
 *  - nombre.atacar(otro);  nombre.ataqueEspecial(otro);  nombre.defender();  nombre.curarse();   → llama a un MÉTODO
 */
export function interpretar(codigo: string, puntosMaximos: number, permitidas?: Set<string>): Programa {
  const p: Programa = { objetos: new Map(), orden: [], pasos: [], error: null };
  const lineas = codigo.split('\n');
  for (let i = 0; i < lineas.length; i++) {
    const n = i + 1;
    const texto = lineas[i].replace(/\/\/.*$/, '').trim().replace(/[“”]/g, '"');
    if (!texto) continue;

    // 1) Crear un objeto
    const crear = texto.match(/^(?:const|let|var)\s+([A-Za-z_]\w*)\s*=\s*new\s+(\w+)\s*\((.*)\)\s*;?$/);
    if (crear) {
      const [, variable, clase, args] = crear;
      if (clase !== 'Pokemon') { p.error = { linea: n, mensaje: `La clase se llama «Pokemon» (con P mayúscula), no «${clase}».` }; return p; }
      if (p.objetos.has(variable)) { p.error = { linea: n, mensaje: `Ya existe una variable llamada «${variable}». Usa otro nombre.` }; return p; }
      if (p.orden.length >= 2) { p.error = { linea: n, mensaje: 'En este programa usa solo 2 Pokémon: el tuyo y un rival.' }; return p; }
      const m = args.match(/^\s*"(.*?)"\s*,\s*"(.*?)"\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*$/);
      if (!m) { p.error = { linea: n, mensaje: 'Revisa el formato: new Pokemon("apodo", "especie", vida, ataque, defensa). Los textos van entre comillas y todo separado por comas.' }; return p; }
      try {
        // ⭐ Aquí corre el CONSTRUCTOR de la clase, que valida los datos
        const obj = new Pokemon(m[1].trim(), m[2].trim(), Number(m[3]), Number(m[4]), Number(m[5]), puntosMaximos);
        // Tu Pokémon tiene que ser uno inicial o uno que atrapaste (el rival puede ser cualquiera)
        const esElMio = variable === 'miPokemon' || (!p.orden.length && !/miPokemon/.test(codigo));
        if (esElMio && permitidas && !permitidas.has(obj.especie)) {
          p.error = { linea: n, mensaje: `Todavía no atrapaste a ${obj.nombreEspecie}. Puedes usar los iniciales (pikachu, charmander, squirtle, bulbasaur) o los que atrapes en «¿Quién es?».` };
          return p;
        }
        p.objetos.set(variable, obj);
        p.orden.push(variable);
      } catch (e) {
        p.error = { linea: n, mensaje: (e as Error).message }; return p;
      }
      continue;
    }

    // 2) Llamar a un método
    const llamar = texto.match(/^([A-Za-z_]\w*)\s*\.\s*([A-Za-z_]\w*)\s*\((.*)\)\s*;?$/);
    if (llamar) {
      const [, sujeto, metodo, arg] = llamar;
      if (!p.objetos.has(sujeto)) {
        const quiso = p.orden.find(v => parecido(v, sujeto));
        p.error = { linea: n, mensaje: `No existe «${sujeto}».` + (quiso ? ` ¿Quisiste escribir «${quiso}»?` : ' Primero créalo con new Pokemon(...).') }; return p;
      }
      const info = METODOS[metodo];
      if (!info) {
        const quiso = Object.keys(METODOS).find(k => parecido(k, metodo));
        p.error = { linea: n, mensaje: `Los Pokémon no saben «${metodo}».` + (quiso ? ` ¿Quisiste escribir «${quiso}»?` : ' Sus métodos son: atacar, ataqueEspecial, defender y curarse.') }; return p;
      }
      const objetivo = arg.trim();
      if (info.conRival) {
        if (!objetivo) { p.error = { linea: n, mensaje: `${metodo}() necesita saber a quién: ${sujeto}.${metodo}(rival)` }; return p; }
        if (!p.objetos.has(objetivo)) { p.error = { linea: n, mensaje: `No existe «${objetivo}». ¿Lo creaste con new Pokemon(...)?` }; return p; }
        if (objetivo === sujeto) { p.error = { linea: n, mensaje: '¡Un Pokémon no puede atacarse a sí mismo! 😅' }; return p; }
      } else if (objetivo) {
        p.error = { linea: n, mensaje: `${metodo}() va con los paréntesis vacíos: ${sujeto}.${metodo}()` }; return p;
      }
      p.pasos.push({ linea: n, sujeto, accion: info.accion, objetivo: info.conRival ? objetivo : null, texto });
      continue;
    }

    p.error = { linea: n, mensaje: 'No entiendo esta línea. Debe crear un Pokémon (const x = new Pokemon(...)) o darle una orden (x.atacar(y)).' };
    return p;
  }
  if (!p.orden.length) p.error = { linea: 1, mensaje: 'Crea tu Pokémon con: const miPokemon = new Pokemon("apodo", "especie", vida, ataque, defensa);' };
  return p;
}
