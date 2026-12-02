import { buscarEspecie, especieParecida, imagenEspecie, nombreBonito } from './Pokedex';

/**
 * ⭐ LA CLASE POKEMON (Programación Orientada a Objetos)
 *
 * Una CLASE es un molde. Con ella creamos OBJETOS:
 *    const miPokemon = new Pokemon("Chispita", "pikachu", 40, 35, 25);
 *                                  apodo     especie   vida ataque defensa
 *
 * - ATRIBUTOS: los datos del objeto (nombre, especie, tipo, imagen, vida, ataque, defensa).
 * - CONSTRUCTOR: se ejecuta al hacer "new", busca la especie en la Pokédex y valida que los datos sean correctos.
 * - MÉTODOS: lo que el objeto puede hacer (atacar, ataqueEspecial, defender, curarse, recibirDanio, estaVivo).
 */
export class Pokemon {
  static readonly PUNTOS_MAXIMOS = 100;
  static readonly TIPOS = ['fuego', 'agua', 'planta', 'eléctrico', 'roca', 'normal'];

  get nombreEspecie(): string {
    return nombreBonito(this.especie);
  }

  // Atributos que salen de la Pokédex (datos de la PokéAPI)
  tipo: string;
  imagen: string;
  numero: number;

  // Atributos que cambian durante la batalla
  vidaActual: number;
  defendiendo = false;
  curasRestantes = 2;

  constructor(
    public nombre: string,
    public especie: string,
    public vida: number,
    public ataque: number,
    public defensa: number,
    puntosMaximos: number = Pokemon.PUNTOS_MAXIMOS, // 100 + los puntos extra que ganó adivinando
  ) {
    // El constructor valida los datos: así nadie hace trampa 😉
    if (!nombre || nombre.length > 14) throw new Error('El nombre debe tener entre 1 y 14 letras.');
    const entrada = buscarEspecie(especie);
    if (!entrada) {
      const parecida = especieParecida(especie);
      throw new Error(`No existe el Pokémon «${especie}».` + (parecida ? ` ¿Quisiste escribir «${parecida.especie}»?` : ' Usa uno de los 151 de la primera generación.'));
    }
    this.especie = entrada.especie;
    this.tipo = entrada.tipo;
    this.numero = entrada.id;
    this.imagen = imagenEspecie(entrada.id);
    for (const [atributo, valor] of [['vida', vida], ['ataque', ataque], ['defensa', defensa]] as const) {
      if (!Number.isInteger(valor) || valor < 1) throw new Error(`${atributo} debe ser un número entero mayor que 0.`);
    }
    const total = vida + ataque + defensa;
    if (total > puntosMaximos) {
      throw new Error(`Usaste ${total} puntos y tu máximo es ${puntosMaximos}. Quítale ${total - puntosMaximos}.`);
    }
    this.vidaActual = this.vidaMaxima;
  }

  // La vida se multiplica por 3 para que las batallas duren varios turnos
  get vidaMaxima(): number {
    return this.vida * 3;
  }

  /** MÉTODO: ataca a otro objeto Pokemon y devuelve el daño que le hizo. */
  atacar(rival: Pokemon): number {
    const ventaja = Pokemon.ventaja(this.tipo, rival.tipo);
    const suerte = 0.85 + Math.random() * 0.3;
    const danio = Math.max(2, Math.round(this.ataque * ventaja * suerte * (30 / (30 + rival.defensa))));
    return rival.recibirDanio(danio);
  }

  /** MÉTODO: ataque especial. Pega casi el doble, pero falla la mitad de las veces. */
  ataqueEspecial(rival: Pokemon): number {
    if (Math.random() < 0.5) return 0; // ¡falló!
    const ventaja = Pokemon.ventaja(this.tipo, rival.tipo);
    const danio = Math.max(4, Math.round(this.ataque * 1.8 * ventaja * (30 / (30 + rival.defensa))));
    return rival.recibirDanio(danio);
  }

  /** MÉTODO: se protege. El próximo golpe que reciba le hace la mitad. */
  defender(): void {
    this.defendiendo = true;
  }

  /** MÉTODO: recupera el 30% de su vida máxima (solo 2 veces por batalla). Devuelve cuánto se curó. */
  curarse(): number {
    if (this.curasRestantes <= 0) return 0;
    this.curasRestantes--;
    const antes = this.vidaActual;
    this.vidaActual = Math.min(this.vidaMaxima, this.vidaActual + Math.round(this.vidaMaxima * 0.3));
    return this.vidaActual - antes;
  }

  /** MÉTODO: le baja la vida, sin pasar de 0. Si se estaba defendiendo, recibe la mitad. */
  recibirDanio(danio: number): number {
    if (this.defendiendo) {
      danio = Math.ceil(danio / 2);
      this.defendiendo = false;
    }
    this.vidaActual = Math.max(0, this.vidaActual - danio);
    return danio;
  }

  /** MÉTODO: ¿todavía puede pelear? */
  estaVivo(): boolean {
    return this.vidaActual > 0;
  }

  /** Tabla de tipos: 1.5 = súper efectivo, 0.75 = poco efectivo. */
  static ventaja(atacante: string, defensor: string): number {
    const ganaA: Record<string, string[]> = {
      fuego: ['planta'], agua: ['fuego', 'roca'], planta: ['agua', 'roca'],
      'eléctrico': ['agua'], roca: ['fuego', 'eléctrico'], normal: [],
    };
    if (ganaA[atacante]?.includes(defensor)) return 1.5;
    if (ganaA[defensor]?.includes(atacante)) return 0.75;
    return 1;
  }
}
