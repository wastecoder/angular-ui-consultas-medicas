import { defineConfig, devices } from '@playwright/test';

// Configuração dos testes E2E (end-to-end) com Playwright.
// Estes testes sobem a aplicação de verdade no navegador e simulam um usuário.
// As respostas do back-end são mockadas dentro de cada teste (page.route),
// então NÃO é preciso ter o Spring rodando.
export default defineConfig({
  // Pasta onde ficam os testes E2E (separada do src/, que é do Jest).
  testDir: './e2e',

  // Roda os arquivos de teste em paralelo (grátis no Playwright).
  fullyParallel: true,

  // Em CI, falha se alguém esqueceu um `.only`; localmente, tudo bem.
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,

  // Relatório HTML navegável (gerado em playwright-report/).
  reporter: 'html',

  use: {
    // URL base — `page.goto('/login')` vira `http://localhost:4200/login`.
    baseURL: 'http://localhost:4200',
    // Guarda um "trace" (linha do tempo) quando um teste falha numa re-tentativa.
    trace: 'on-first-retry',
  },

  // Por enquanto só Chromium; dá para adicionar Firefox/WebKit depois.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],

  // Antes de rodar os testes, o Playwright sobe o `ng serve` sozinho e espera
  // a aplicação responder em :4200. Reaproveita um server já aberto, se houver.
  webServer: {
    command: 'npm start',
    url: 'http://localhost:4200',
    reuseExistingServer: !process.env['CI'],
    timeout: 120_000,
  },
});
