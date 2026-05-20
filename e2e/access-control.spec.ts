import { test, expect } from '@playwright/test';
import { autenticar } from './support/auth';
import { mockApiBaseline } from './support/mocks';

// Testes E2E de controle de acesso: proteção de rota (authGuard) e RBAC
// (roleGuard + diretiva *appHasRole na navbar).
test.describe('Controle de acesso', () => {
  // A Home dispara chamadas de dashboard; o guarda-chuva evita que o back
  // real responda 401 e derrube o teste para /login.
  test.beforeEach(async ({ page }) => {
    await mockApiBaseline(page);
  });

  test('rota protegida sem login redireciona para /login', async ({ page }) => {
    // Sem chamar `autenticar` — não há sessão. O authGuard deve barrar.
    await page.goto('/doctors');
    await expect(page).toHaveURL(/\/login/);
  });

  test('a navbar mostra todos os dropdowns para o perfil ADMIN', async ({ page }) => {
    await autenticar(page, 'ADMIN');
    await page.goto('/');

    for (const item of ['Médico', 'Paciente', 'Consulta', 'Usuário', 'Relatório']) {
      await expect(page.getByRole('button', { name: item })).toBeVisible();
    }
  });

  test('a navbar esconde os dropdowns restritos para o perfil MEDICO', async ({ page }) => {
    await autenticar(page, 'MEDICO');
    await page.goto('/');

    // MEDICO não enxerga o dropdown "Médico", mas enxerga "Consulta".
    await expect(page.getByRole('button', { name: 'Médico' })).toBeHidden();
    await expect(page.getByRole('button', { name: 'Consulta' })).toBeVisible();
  });

  test('o roleGuard bloqueia um perfil sem permissão e volta para a Home', async ({ page }) => {
    await autenticar(page, 'MEDICO');
    // MEDICO tenta acessar a lista de médicos (restrita a ADMIN/RECEPCIONISTA).
    await page.goto('/doctors');
    await expect(page).toHaveURL('http://localhost:4200/');
  });
});
