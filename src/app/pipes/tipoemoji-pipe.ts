import { Pipe, PipeTransform } from '@angular/core';

// Pipe: convierte el tipo en un emoji →  {{ 'fuego' | tipoemoji }}  =  🔥 fuego
@Pipe({
  name: 'tipoemoji',
})
export class TipoemojiPipe implements PipeTransform {
  transform(tipo: string): string {
    const emojis: Record<string, string> = { fuego: '🔥', agua: '💧', planta: '🌿', 'eléctrico': '⚡', roca: '🪨', normal: '⭐' };
    return `${emojis[tipo] ?? '❔'} ${tipo}`;
  }
}
