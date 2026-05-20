import { Page } from '@playwright/test';

// Helpers de autenticação compartilhados pelos testes E2E.

export type Funcao = 'ADMIN' | 'RECEPCIONISTA' | 'MEDICO' | 'PACIENTE';

/**
 * Monta um JWT real (header.payload.assinatura-falsa). O front decodifica o
 * payload para ler o perfil do usuário; a assinatura não é validada.
 */
export function criarJwt(payload: Record<string, unknown>): string {
  const base64url = (obj: object) =>
    Buffer.from(JSON.stringify(obj)).toString('base64url');
  const header = base64url({ alg: 'HS256', typ: 'JWT' });
  return `${header}.${base64url(payload)}.assinatura-falsa`;
}

/** Payload de um token válido (exp 1h no futuro) para o perfil informado. */
function payloadDe(funcao: Funcao) {
  return { exp: Math.floor(Date.now() / 1000) + 3600, scope: `ROLE_${funcao}` };
}

/** Resposta de um login bem-sucedido (formato LoginResponse do back). */
export function respostaLogin(funcao: Funcao = 'ADMIN') {
  return {
    accessToken: criarJwt(payloadDe(funcao)),
    refreshToken: 'refresh-token-e2e',
    expiresIn: 3600,
    tokenType: 'Bearer',
  };
}

/**
 * Semeia o localStorage para a aplicação considerar o usuário já logado, sem
 * passar pela tela de login. `addInitScript` roda ANTES do app Angular iniciar
 * (em cada carregamento de página) — então o authGuard e o roleGuard já
 * encontram a sessão pronta.
 */
export async function autenticar(page: Page, funcao: Funcao = 'ADMIN'): Promise<void> {
  const payload = payloadDe(funcao);
  await page.addInitScript(
    (dados) => {
      localStorage.setItem('jwt_token', dados.token);
      localStorage.setItem('refresh_token', 'refresh-token-e2e');
      localStorage.setItem('user_data', dados.userData);
    },
    { token: criarJwt(payload), userData: JSON.stringify(payload) }
  );
}
