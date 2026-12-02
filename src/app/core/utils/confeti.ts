/** Lanza confeti por toda la pantalla (sin librerías: solo elementos con animación CSS). */
export function lanzarConfeti(cantidad = 120): void {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colores = ['#fde047', '#ff3e8a', '#22d3ee', '#2ee59d', '#a78bfa', '#ff8c1a'];
  const capa = document.createElement('div');
  capa.className = 'confeti-capa';
  for (let i = 0; i < cantidad; i++) {
    const p = document.createElement('i');
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colores[i % colores.length];
    p.style.animationDelay = Math.random() * 0.6 + 's';
    p.style.animationDuration = 2 + Math.random() * 1.8 + 's';
    p.style.setProperty('--giro', (Math.random() * 720 - 360) + 'deg');
    p.style.setProperty('--x', (Math.random() * 200 - 100) + 'px');
    capa.appendChild(p);
  }
  document.body.appendChild(capa);
  setTimeout(() => capa.remove(), 4500);
}
