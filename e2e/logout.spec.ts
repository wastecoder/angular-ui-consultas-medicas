import { test, expect } from '@playwright/test';
import { autenticar } from './support/auth';
import { mockApiBaseline } from './support/mocks';

test.describe('Logout', () => {
  test.beforeEach(async ({ page }) => {
    await mockApiBaseline(page);
  });

  test('clicar em Sair encerra a sessão e volta para o login', async ({ page }) => {
    await autenticar(page, 'ADMIN');
    // Mock da chamada de logout no back.
    await page.route('**/auth/logout', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    );

    await page.goto('/logout');
    await page.getByRole('button', { name: 'Sair' }).click();

    await expect(page).toHaveURL(/\/login/);
    // A sessão foi limpa do storage (a navegação interna não recria a semente).
    const token = await page.evaluate(() => localStorage.getItem('jwt_token'));
    expect(token).toBeNull();
  });

  test('clicar em Cancelar volta para a Home sem encerrar a sessão', async ({ page }) => {
    await autenticar(page, 'ADMIN');
    await page.goto('/logout');
    await page.getByRole('button', { name: 'Cancelar' }).click();
    await expect(page).toHaveURL('http://localhost:4200/');
  });
});
