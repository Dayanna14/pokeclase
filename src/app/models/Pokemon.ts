/**
 * ⭐ LA CLASE POKEMON (Programación Orientada a Objetos)
 *
 * Una CLASE es un molde. Con ella creamos OBJETOS:
 *    const miPokemon = new Pokemon("Chispita", "fuego", 40, 35, 25);
 *
 * - ATRIBUTOS: los datos del objeto (nombre, tipo, vida, ataque, defensa).
 * - CONSTRUCTOR: se ejecuta al hacer "new" y valida que los datos sean correctos.
 * - MÉTODOS: lo que el objeto puede hacer (atacar, recibirDanio, estaVivo).
 */
export class Pokemon {
  static readonly PUNTOS_MAXIMOS = 100;
  static readonly TIPOS = ['fuego', 'agua', 'planta', 'eléctrico', 'roca', 'normal'];

  // Atributo que cambia durante la batalla
  vidaActual: number;

  constructor(
    public nombre: string,
    public tipo: string,
    public vida: number,
    public ataque: number,
    public defensa: number,
  ) {
    // El constructor valida los datos: así nadie hace trampa 😉
    if (!nombre || nombre.length > 14) throw new Error('El nombre debe tener entre 1 y 14 letras.');
    if (!Pokemon.TIPOS.includes(tipo)) throw new Error(`El tipo debe ser uno de estos: ${Pokemon.TIPOS.join(', ')}.`);
    for (const [atributo, valor] of [['vida', vida], ['ataque', ataque], ['defensa', defensa]] as const) {
      if (!Number.isInteger(valor) || valor < 1) throw new Error(`${atributo} debe ser un número entero mayor que 0.`);
    }
    const total = vida + ataque + defensa;
    if (total > Pokemon.PUNTOS_MAXIMOS) {
      throw new Error(`Usaste ${total} puntos y el máximo es ${Pokemon.PUNTOS_MAXIMOS}. Quítale ${total - Pokemon.PUNTOS_MAXIMOS}.`);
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
    rival.recibirDanio(danio);
    return danio;
  }

  /** MÉTODO: le baja la vida, sin pasar de 0. */
  recibirDanio(danio: number): void {
    this.vidaActual = Math.max(0, this.vidaActual - danio);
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
