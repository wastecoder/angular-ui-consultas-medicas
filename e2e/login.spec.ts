import { test, expect } from '@playwright/test';
import { criarJwt } from './support/auth';
import { mockApiBaseline } from './support/mocks';

// Testes E2E do fluxo de login. Diferente dos testes unitários (Jest), aqui a
// aplicação roda de verdade no navegador. As chamadas ao back-end são
// interceptadas com `page.route` e respondidas com dados fixos (mock), então
// não é preciso ter o Spring no ar.

// Resposta de um login bem-sucedido (formato LoginResponse do back).
const respostaLoginOk = {
  accessToken: criarJwt({
    exp: Math.floor(Date.now() / 1000) + 3600,
    scope: 'ROLE_ADMIN',
  }),
  refreshToken: 'refresh-token-e2e',
  expiresIn: 3600,
  tokenType: 'Bearer',
};

test.describe('Login', () => {
  // Guarda-chuva: qualquer chamada à API não-mockada responde 200 vazio.
  test.beforeEach(async ({ page }) => {
    await mockApiBaseline(page);
  });

  test('o botão Entrar fica desabilitado até o formulário ser válido', async ({ page }) => {
    await page.goto('/login');

    const botaoEntrar = page.getByRole('button', { name: 'Entrar' });
    // Formulário vazio → botão desabilitado.
    await expect(botaoEntrar).toBeDisabled();

    // Preenchendo usuário e senha válidos, o botão é liberado.
    await page.getByLabel('Usuário', { exact: true }).fill('admin');
    await page.getByLabel('Senha', { exact: true }).fill('senha123');

    await expect(botaoEntrar).toBeEnabled();
  });

  test('login com sucesso leva o usuário para a Home', async ({ page }) => {
    // Mock: a chamada de login responde 200 com tokens válidos.
    await page.route('**/auth/login', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(respostaLoginOk),
      });
    });

    await page.goto('/login');
    await page.getByLabel('Usuário', { exact: true }).fill('admin');
    await page.getByLabel('Senha', { exact: true }).fill('senha123');
    await page.getByRole('button', { name: 'Entrar' }).click();

    // Após o login, a aplicação navega para a Home (/).
    await expect(page).toHaveURL('http://localhost:4200/');
  });

  test('login com credenciais inválidas mostra mensagem de erro', async ({ page }) => {
    // Mock: a chamada de login responde 401 (não autorizado).
    await page.route('**/auth/login', async (route) => {
      await route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Usuário ou senha inválidos.' }),
      });
    });

    await page.goto('/login');
    await page.getByLabel('Usuário', { exact: true }).fill('admin');
    await page.getByLabel('Senha', { exact: true }).fill('senhaerrada');
    await page.getByRole('button', { name: 'Entrar' }).click();

    // A mensagem de erro aparece e o usuário continua na tela de login.
    await expect(page.getByText(/inválidos/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });
});
