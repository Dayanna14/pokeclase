/**
 * Pokédex de la 1.ª generación (151 Pokémon), con el tipo principal de cada uno según la PokéAPI.
 * Nuestro juego usa 6 tipos, así que algunos se agrupan (bicho → planta, tierra → roca, hielo → agua…).
 */
const DATOS = `bulbasaur:g ivysaur:g venusaur:g charmander:f charmeleon:f charizard:f squirtle:w wartortle:w blastoise:w
caterpie:b metapod:b butterfree:b weedle:b kakuna:b beedrill:b pidgey:n pidgeotto:n pidgeot:n rattata:n raticate:n
spearow:n fearow:n ekans:n arbok:n pikachu:e raichu:e sandshrew:r sandslash:r nidoran-f:n nidorina:n nidoqueen:n
nidoran-m:n nidorino:n nidoking:n clefairy:n clefable:n vulpix:f ninetales:f jigglypuff:n wigglytuff:n zubat:n golbat:n
oddish:g gloom:g vileplume:g paras:b parasect:b venonat:b venomoth:b diglett:r dugtrio:r meowth:n persian:n psyduck:w
golduck:w mankey:n primeape:n growlithe:f arcanine:f poliwag:w poliwhirl:w poliwrath:w abra:n kadabra:n alakazam:n
machop:n machoke:n machamp:n bellsprout:g weepinbell:g victreebel:g tentacool:w tentacruel:w geodude:r graveler:r
golem:r ponyta:f rapidash:f slowpoke:w slowbro:w magnemite:e magneton:e farfetchd:n doduo:n dodrio:n seel:w dewgong:w
grimer:n muk:n shellder:w cloyster:w gastly:n haunter:n gengar:n onix:r drowzee:n hypno:n krabby:w kingler:w voltorb:e
electrode:e exeggcute:g exeggutor:g cubone:r marowak:r hitmonlee:n hitmonchan:n lickitung:n koffing:n weezing:n
rhyhorn:r rhydon:r chansey:n tangela:g kangaskhan:n horsea:w seadra:w goldeen:w seaking:w staryu:w starmie:w mr-mime:n
scyther:b jynx:w electabuzz:e magmar:f pinsir:b tauros:n magikarp:w gyarados:w lapras:w ditto:n eevee:n vaporeon:w
jolteon:e flareon:f porygon:n omanyte:r omastar:r kabuto:r kabutops:r aerodactyl:r snorlax:n articuno:w zapdos:e
moltres:f dratini:n dragonair:n dragonite:n mewtwo:n mew:n`;

const TIPO: Record<string, string> = { g: 'planta', b: 'planta', f: 'fuego', w: 'agua', e: 'eléctrico', r: 'roca', n: 'normal' };

export interface EntradaPokedex { id: number; especie: string; tipo: string; }

/** Para comparar sin importar mayúsculas, espacios ni guiones: "Mr. Mime" = "mr-mime" = "mrmime". */
export const claveEspecie = (texto: string) => texto.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '');

export const POKEDEX: EntradaPokedex[] = DATOS.split(/\s+/).map((par, i) => {
  const [especie, t] = par.split(':');
  return { id: i + 1, especie, tipo: TIPO[t] };
});

const POR_CLAVE = new Map(POKEDEX.map(e => [claveEspecie(e.especie), e]));

export function buscarEspecie(texto: string): EntradaPokedex | undefined {
  return POR_CLAVE.get(claveEspecie(texto));
}

/** La especie más parecida (para sugerir cuando la escriben mal). */
export function especieParecida(texto: string): EntradaPokedex | undefined {
  const t = claveEspecie(texto);
  let mejor: EntradaPokedex | undefined, menor = 3;
  for (const e of POKEDEX) {
    const k = claveEspecie(e.especie);
    const d = distancia(t, k);
    if (d < menor) { menor = d; mejor = e; }
  }
  return mejor;
}

function distancia(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

export const INICIALES = ['bulbasaur', 'charmander', 'squirtle', 'pikachu'];

export const imagenEspecie = (id: number) =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;

export const nombreBonito = (especie: string) => especie.charAt(0).toUpperCase() + especie.slice(1);

/** Especie de un Pokémon guardado. Los antiguos (sin especie) usan una según su tipo. */
export function especieDe(p: { especie?: string; tipo: string }): string {
  if (p.especie) return p.especie;
  const porTipo: Record<string, string> = { fuego: 'charmander', agua: 'squirtle', planta: 'bulbasaur', 'eléctrico': 'pikachu', roca: 'onix', normal: 'eevee' };
  return porTipo[p.tipo] ?? 'eevee';
}
