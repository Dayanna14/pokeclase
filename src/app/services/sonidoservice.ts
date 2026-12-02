import { Injectable } from '@angular/core';

/**
 * Efectos de sonido generados con la Web Audio API del navegador (no usa archivos de audio).
 * Se puede silenciar con el botón 🔊 del menú.
 */
@Injectable({
  providedIn: 'root',
})
export class Sonidoservice {
  private ctx: AudioContext | null = null;
  private readonly CLAVE = 'pokeclase-silencio';
  silenciado = this.leer();

  alternar(): void {
    this.silenciado = !this.silenciado;
    try { localStorage.setItem(this.CLAVE, this.silenciado ? '1' : '0'); } catch { /* sin almacenamiento */ }
  }

  acierto(): void { this.notas([660, 880], 0.09, 'square'); }
  error(): void { this.notas([220, 160], 0.14, 'sawtooth'); }
  golpe(): void { this.ruido(0.18); }
  defensa(): void { this.notas([300, 450], 0.08, 'triangle'); }
  curar(): void { this.notas([523, 659, 784], 0.09, 'sine'); }
  victoria(): void { this.notas([523, 659, 784, 1046], 0.13, 'square'); }
  derrota(): void { this.notas([392, 330, 262], 0.18, 'triangle'); }
  lider(): void { this.notas([784, 988, 1175, 1568], 0.1, 'square'); }

  ataque(tipo: string): void {
    const sonidos: Record<string, () => void> = {
      fuego: () => this.ruido(0.35, 900),
      agua: () => this.barrido(900, 250, 0.3, 'sine'),
      'eléctrico': () => this.barrido(1600, 200, 0.25, 'sawtooth'),
      planta: () => this.barrido(400, 900, 0.25, 'triangle'),
      roca: () => this.ruido(0.25, 300),
      normal: () => this.barrido(500, 800, 0.15, 'square'),
    };
    (sonidos[tipo] ?? sonidos['normal'])();
  }

  private audio(): AudioContext | null {
    if (this.silenciado) return null;
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    } catch { return null; }
  }

  private notas(frecuencias: number[], duracion: number, forma: OscillatorType): void {
    const c = this.audio(); if (!c) return;
    frecuencias.forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * duracion;
      o.type = forma; o.frequency.value = f;
      g.gain.setValueAtTime(0.08, t); g.gain.exponentialRampToValueAtTime(0.001, t + duracion * 0.95);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + duracion);
    });
  }

  private barrido(desde: number, hasta: number, duracion: number, forma: OscillatorType): void {
    const c = this.audio(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = forma; o.frequency.setValueAtTime(desde, t); o.frequency.exponentialRampToValueAtTime(hasta, t + duracion);
    g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.001, t + duracion);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + duracion);
  }

  private ruido(duracion: number, filtro = 1200): void {
    const c = this.audio(); if (!c) return;
    const buffer = c.createBuffer(1, c.sampleRate * duracion, c.sampleRate);
    const datos = buffer.getChannelData(0);
    for (let i = 0; i < datos.length; i++) datos[i] = (Math.random() * 2 - 1) * (1 - i / datos.length);
    const fuente = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    fuente.buffer = buffer; f.type = 'lowpass'; f.frequency.value = filtro; g.gain.value = 0.25;
    fuente.connect(f).connect(g).connect(c.destination); fuente.start();
  }

  private leer(): boolean {
    try { return localStorage.getItem(this.CLAVE) === '1'; } catch { return false; }
  }
}
