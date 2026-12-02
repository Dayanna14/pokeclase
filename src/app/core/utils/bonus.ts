/** Puntos extra para crear tu Pokémon: cada 10 puntos adivinando = +1, con un tope de +30. */
export const BONUS_MAXIMO = 30;

export function bonusPorPuntaje(puntaje: number): number {
  return Math.min(BONUS_MAXIMO, Math.floor(puntaje / 10));
}
