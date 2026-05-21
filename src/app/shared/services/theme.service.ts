import { Injectable, computed, signal } from '@angular/core';

export type Theme = 'dark' | 'light';

/** Cores resolvidas para uso em bibliotecas que não leem CSS (ex.: Chart.js). */
export interface ChartColors {
  /** Cor de texto (legendas, ticks dos eixos). */
  text: string;
  /** Cor das linhas de grade dos eixos. */
  grid: string;
}

/** Chave usada no localStorage para lembrar a preferência entre visitas. */
const STORAGE_KEY = 'theme';

/**
 * Controla o tema da aplicação (escuro/claro).
 *
 * O tema é aplicado via atributo `data-theme` no elemento <html>; o CSS
 * (src/styles.css) faz o resto trocando os valores dos tokens. O serviço
 * só liga/desliga esse atributo e persiste a escolha no localStorage.
 *
 * Para evitar "flash" do tema errado no carregamento, o atributo também é
 * aplicado por um script inline no index.html antes do Angular subir —
 * aqui apenas mantemos o estado em sincronia.
 */
@Injectable({
  providedIn: 'root',
})
export class ThemeService {
  private readonly _theme = signal<Theme>(this.readStoredTheme());

  /** Tema atual — signal somente-leitura para os componentes reagirem. */
  readonly theme = this._theme.asReadonly();

  /**
   * Cores de gráfico derivadas do tema atual. O Chart.js não lê variáveis
   * CSS, então lemos os tokens computados do <html> a cada troca de tema.
   * Dashboards bindam as opções do gráfico a um computed que usa isto, para
   * os gráficos se redesenharem ao alternar o tema.
   */
  readonly chartColors = computed<ChartColors>(() => {
    this._theme(); // dependência: recalcula ao trocar de tema
    const styles = getComputedStyle(document.documentElement);
    return {
      text: styles.getPropertyValue('--text-primary').trim() || '#FFF',
      grid: styles.getPropertyValue('--border-default').trim() || '#333',
    };
  });

  constructor() {
    this.apply(this._theme());
  }

  /** Alterna entre escuro e claro. */
  toggle(): void {
    this.setTheme(this._theme() === 'dark' ? 'light' : 'dark');
  }

  /** Define um tema específico, persiste e aplica no DOM. */
  setTheme(theme: Theme): void {
    this._theme.set(theme);
    localStorage.setItem(STORAGE_KEY, theme);
    this.apply(theme);
  }

  private apply(theme: Theme): void {
    const root = document.documentElement;
    if (theme === 'light') {
      root.setAttribute('data-theme', 'light');
    } else {
      root.removeAttribute('data-theme');
    }
  }

  private readStoredTheme(): Theme {
    return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark';
  }
}
