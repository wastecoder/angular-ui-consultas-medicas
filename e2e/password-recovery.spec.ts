import { test, expect } from '@playwright/test';

// Testes E2E da recuperação de senha (rotas públicas, sem login).
test.describe('Recuperação de senha', () => {
  test('forgot-password: enviar o e-mail mostra a tela de confirmação', async ({ page }) => {
    await page.route('**/auth/forgot-password', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    );

    await page.goto('/forgot-password');
    await page.getByLabel('E-mail').fill('alguem@email.com');
    await page.getByRole('button', { name: 'Enviar link' }).click();

    await expect(page.getByText(/enviamos as instruções/i)).toBeVisible();
  });

  test('reset-password sem token mostra aviso de link inválido', async ({ page }) => {
    await page.goto('/reset-password');
    await expect(page.getByText(/Link inválido ou ausente/i)).toBeVisible();
  });

  test('reset-password: senhas diferentes mostram erro de confirmação', async ({ page }) => {
    await page.goto('/reset-password?token=token-e2e');
    await page.getByLabel('Nova senha', { exact: true }).fill('senha12345');
    await page.getByLabel('Confirmar senha', { exact: true }).fill('senha99999');
    await page.getByRole('button', { name: 'Redefinir senha' }).click();

    await expect(page.getByText(/As senhas não conferem/i)).toBeVisible();
  });

  test('reset-password: redefinir com sucesso leva para o login', async ({ page }) => {
    await page.route('**/auth/reset-password', (route) =>
      route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
    );

    await page.goto('/reset-password?token=token-e2e');
    await page.getByLabel('Nova senha', { exact: true }).fill('senha12345');
    await page.getByLabel('Confirmar senha', { exact: true }).fill('senha12345');
    await page.getByRole('button', { name: 'Redefinir senha' }).click();

    await expect(page).toHaveURL(/\/login/);
  });
});
