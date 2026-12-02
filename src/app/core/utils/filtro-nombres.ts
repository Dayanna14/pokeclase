import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

// Palabras que no queremos ver en el proyector (se comparan sin tildes, sin mayúsculas y quitando números/símbolos)
const PROHIBIDAS = [
  'puta', 'puto', 'mierda', 'mrd', 'csm', 'ctm', 'conchatumadre', 'huevon', 'webon', 'cojudo', 'cojuda',
  'pendejo', 'pendeja', 'carajo', 'cabron', 'maricon', 'marica', 'cachero', 'pinga', 'pija', 'verga', 'chucha',
  'perra', 'zorra', 'idiota', 'imbecil', 'estupido', 'estupida', 'tarado', 'retrasado', 'sexo',
  'porno', 'culo', 'teta', 'nazi', 'hitler', 'fuck', 'shit', 'bitch', 'dick', 'nigga', 'nigger',
];

function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/@/g, 'a')
    .replace(/[^a-zñ]+/g, ' ').trim();
}

/** ¿El texto tiene alguna palabra prohibida? Revisa palabra por palabra (así "computadora" no se bloquea). */
export function esNombreInapropiado(texto: string): boolean {
  const palabras = normalizar(texto).split(' ');
  const todoJunto = palabras.join('');
  return PROHIBIDAS.some(p => todoJunto === p || palabras.some(w => w === p || (p.length >= 4 && w.startsWith(p))));
}

/** Validador para formularios reactivos: { inapropiado: true } si el nombre no está permitido. */
export const nombreApropiadoValidator: ValidatorFn = (control: AbstractControl): ValidationErrors | null =>
  control.value && esNombreInapropiado(String(control.value)) ? { inapropiado: true } : null;
