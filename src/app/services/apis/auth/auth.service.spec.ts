import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { environment } from '@env/environment';
import { AuthService } from './auth.service';
import { LoginResponse, SignupRequest } from './auth.models';

// O AuthService faz chamadas HTTP, decodifica JWT e persiste em storage.
// Aqui ele é testado de verdade (instância real); só o `Router` é mockado.
// O `HttpTestingController` simula o back-end; o `localStorage`/`sessionStorage`
// são os do jsdom (ambiente de testes do Jest), limpos antes de cada teste.
describe('AuthService', () => {
  let router: { navigate: jest.Mock };
  let httpMock: HttpTestingController;

  // Monta um JWT real (header.payload.assinatura). O `jwt-decode` só lê o
  // payload e não valida a assinatura, então uma assinatura falsa basta.
  // `base64url` é o encoding usado em JWT.
  function criarJwt(payload: Record<string, unknown>): string {
    const paraBase64Url = (obj: object) =>
      Buffer.from(JSON.stringify(obj)).toString('base64url');
    const header = paraBase64Url({ alg: 'HS256', typ: 'JWT' });
    return `${header}.${paraBase64Url(payload)}.assinatura-falsa`;
  }

  // `exp` no JWT é em segundos. Estes helpers geram tokens válido/expirado.
  const agoraEmSegundos = () => Math.floor(Date.now() / 1000);
  const tokenValido = criarJwt({ exp: agoraEmSegundos() + 3600, scope: 'ROLE_ADMIN' });
  const tokenExpirado = criarJwt({ exp: agoraEmSegundos() - 3600 });

  const respostaLogin: LoginResponse = {
    accessToken: tokenValido,
    refreshToken: 'refresh-xyz',
    expiresIn: 3600,
    tokenType: 'Bearer',
  };

  // Atalho: o service só é criado DEPOIS de preparar o storage, porque o
  // construtor lê o storage uma vez (para inicializar o `currentUser$`).
  const criarService = () => TestBed.inject(AuthService);

  beforeEach(() => {
    router = { navigate: jest.fn() };
    localStorage.clear();
    sessionStorage.clear();

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
      ],
    });

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify(); // garante que nenhuma requisição ficou sem resposta
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('login', () => {
    it('envia POST para auth/login e salva os tokens no sessionStorage por padrão', () => {
      const service = criarService();

      service.login({ username: 'admin', senha: '123' }).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}auth/login`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ username: 'admin', senha: '123' });
      req.flush(respostaLogin);

      // rememberMe = false (padrão) → sessionStorage, não localStorage.
      expect(sessionStorage.getItem('jwt_token')).toBe(tokenValido);
      expect(sessionStorage.getItem('refresh_token')).toBe('refresh-xyz');
      expect(localStorage.getItem('jwt_token')).toBeNull();
    });

    it('salva os tokens no localStorage quando rememberMe é true', () => {
      const service = criarService();

      service.login({ username: 'admin', senha: '123' }, true).subscribe();
      httpMock.expectOne(`${environment.apiUrl}auth/login`).flush(respostaLogin);

      expect(localStorage.getItem('jwt_token')).toBe(tokenValido);
      expect(localStorage.getItem('refresh_token')).toBe('refresh-xyz');
    });

    it('emite o usuário em currentUser$ após o login', () => {
      const service = criarService();

      let usuario: unknown;
      service.currentUser$.subscribe((u) => (usuario = u));

      service.login({ username: 'admin', senha: '123' }).subscribe();
      httpMock.expectOne(`${environment.apiUrl}auth/login`).flush(respostaLogin);

      expect(usuario).toMatchObject({ scope: 'ROLE_ADMIN' });
    });
  });

  describe('signup', () => {
    it('envia POST para auth/signup e salva os tokens no localStorage por padrão', () => {
      const service = criarService();
      const payload: SignupRequest = {
        nome: 'Fulano',
        cpf: '12345678900',
        sexo: 'M',
        dataNascimento: '2000-01-01',
        telefone: '11999999999',
        username: 'fulano',
        email: 'fulano@email.com',
        senha: 'senha123',
      };

      service.signup(payload).subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}auth/signup`);
      expect(req.request.body).toEqual(payload);
      req.flush(respostaLogin);

      // signup tem rememberMe = true por padrão → localStorage.
      expect(localStorage.getItem('jwt_token')).toBe(tokenValido);
    });
  });

  describe('forgotPassword', () => {
    it('envia POST para auth/forgot-password com o email', () => {
      const service = criarService();

      service.forgotPassword('alguem@email.com').subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}auth/forgot-password`);
      expect(req.request.method).toBe('POST');
      expect(req.request.body).toEqual({ email: 'alguem@email.com' });
      req.flush(null);
    });
  });

  describe('resetPassword', () => {
    it('envia POST para auth/reset-password com o token e a nova senha', () => {
      const service = criarService();

      service.resetPassword('token-reset', 'novaSenha123').subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}auth/reset-password`);
      expect(req.request.body).toEqual({
        token: 'token-reset',
        novaSenha: 'novaSenha123',
      });
      req.flush(null);
    });
  });

  describe('refresh', () => {
    it('falha sem fazer requisição HTTP quando não há refresh token', () => {
      const service = criarService();

      let erro: Error | undefined;
      service.refresh().subscribe({ error: (e) => (erro = e) });

      expect(erro?.message).toBe('Sem refresh token');
      httpMock.expectNone(`${environment.apiUrl}auth/refresh`);
    });

    it('envia POST para auth/refresh e salva os novos tokens', () => {
      sessionStorage.setItem('refresh_token', 'refresh-antigo');
      const service = criarService();

      service.refresh().subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}auth/refresh`);
      expect(req.request.body).toEqual({ refreshToken: 'refresh-antigo' });
      req.flush(respostaLogin);

      expect(sessionStorage.getItem('jwt_token')).toBe(tokenValido);
      expect(sessionStorage.getItem('refresh_token')).toBe('refresh-xyz');
    });

    it('salva os novos tokens no localStorage quando o refresh estava no localStorage', () => {
      // Sessão "lembrar-me": o refresh token mora no localStorage, então os
      // tokens renovados também devem ir para o localStorage (getActiveStorage).
      localStorage.setItem('refresh_token', 'refresh-antigo');
      const service = criarService();

      service.refresh().subscribe();
      httpMock.expectOne(`${environment.apiUrl}auth/refresh`).flush(respostaLogin);

      expect(localStorage.getItem('jwt_token')).toBe(tokenValido);
      expect(localStorage.getItem('refresh_token')).toBe('refresh-xyz');
      expect(sessionStorage.getItem('jwt_token')).toBeNull();
    });

    it('limpa a sessão e propaga o erro quando o refresh falha', () => {
      localStorage.setItem('refresh_token', 'refresh-antigo');
      localStorage.setItem('jwt_token', 'token-qualquer');
      const service = criarService();

      let erro: unknown;
      service.refresh().subscribe({ error: (e) => (erro = e) });

      httpMock
        .expectOne(`${environment.apiUrl}auth/refresh`)
        .flush('erro', { status: 401, statusText: 'Unauthorized' });

      expect(erro).toBeDefined();
      expect(localStorage.getItem('jwt_token')).toBeNull();
      expect(localStorage.getItem('refresh_token')).toBeNull();
    });
  });

  describe('logoutRemote', () => {
    it('sem refresh token, limpa a sessão e redireciona sem chamar o back', () => {
      const service = criarService();

      let completou = false;
      service.logoutRemote().subscribe({ complete: () => (completou = true) });

      expect(completou).toBe(true);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
      httpMock.expectNone(`${environment.apiUrl}auth/logout`);
    });

    it('com refresh token, envia POST e ao final limpa a sessão e redireciona', () => {
      sessionStorage.setItem('refresh_token', 'refresh-abc');
      sessionStorage.setItem('jwt_token', 'token-abc');
      const service = criarService();

      service.logoutRemote().subscribe();

      const req = httpMock.expectOne(`${environment.apiUrl}auth/logout`);
      expect(req.request.body).toEqual({ refreshToken: 'refresh-abc' });
      req.flush(null);

      expect(sessionStorage.getItem('jwt_token')).toBeNull();
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });

    it('mesmo se a requisição de logout falhar, limpa a sessão e redireciona', () => {
      sessionStorage.setItem('refresh_token', 'refresh-abc');
      const service = criarService();

      let completou = false;
      service.logoutRemote().subscribe({ complete: () => (completou = true) });

      httpMock
        .expectOne(`${environment.apiUrl}auth/logout`)
        .flush('erro', { status: 500, statusText: 'Server Error' });

      expect(completou).toBe(true);
      expect(router.navigate).toHaveBeenCalledWith(['/login']);
    });
  });

  describe('getToken', () => {
    it('retorna o token do localStorage quando presente', () => {
      localStorage.setItem('jwt_token', 'token-local');
      expect(criarService().getToken()).toBe('token-local');
    });

    it('usa o sessionStorage como fallback', () => {
      sessionStorage.setItem('jwt_token', 'token-session');
      expect(criarService().getToken()).toBe('token-session');
    });

    it('retorna null quando não há token em lugar nenhum', () => {
      expect(criarService().getToken()).toBeNull();
    });
  });

  describe('getRefreshToken', () => {
    it('retorna o refresh token do localStorage quando presente', () => {
      localStorage.setItem('refresh_token', 'refresh-local');
      expect(criarService().getRefreshToken()).toBe('refresh-local');
    });

    it('usa o sessionStorage como fallback', () => {
      sessionStorage.setItem('refresh_token', 'refresh-session');
      expect(criarService().getRefreshToken()).toBe('refresh-session');
    });

    it('retorna null quando não há refresh token', () => {
      expect(criarService().getRefreshToken()).toBeNull();
    });
  });

  describe('isAccessTokenValid', () => {
    it('retorna false quando não há token', () => {
      expect(criarService().isAccessTokenValid()).toBe(false);
    });

    it('retorna true quando o token tem exp no futuro', () => {
      sessionStorage.setItem('jwt_token', tokenValido);
      expect(criarService().isAccessTokenValid()).toBe(true);
    });

    it('retorna false quando o token está expirado', () => {
      sessionStorage.setItem('jwt_token', tokenExpirado);
      expect(criarService().isAccessTokenValid()).toBe(false);
    });

    it('retorna false quando o token é malformado (não é um JWT)', () => {
      sessionStorage.setItem('jwt_token', 'isso-nao-e-um-jwt');
      expect(criarService().isAccessTokenValid()).toBe(false);
    });
  });

  describe('isLoggedIn', () => {
    it('retorna true quando o access token é válido', () => {
      sessionStorage.setItem('jwt_token', tokenValido);
      expect(criarService().isLoggedIn()).toBe(true);
    });

    it('retorna true quando o access expirou mas há refresh token', () => {
      sessionStorage.setItem('jwt_token', tokenExpirado);
      sessionStorage.setItem('refresh_token', 'refresh-abc');
      expect(criarService().isLoggedIn()).toBe(true);
    });

    it('retorna false quando não há sessão alguma', () => {
      expect(criarService().isLoggedIn()).toBe(false);
    });
  });

  describe('clearSession e removeTokens', () => {
    it('removeTokens limpa as chaves dos dois storages', () => {
      for (const storage of [localStorage, sessionStorage]) {
        storage.setItem('jwt_token', 'a');
        storage.setItem('refresh_token', 'b');
        storage.setItem('user_data', '{}');
      }

      criarService().removeTokens();

      expect(localStorage.length).toBe(0);
      expect(sessionStorage.length).toBe(0);
    });

    it('clearSession emite null em currentUser$', () => {
      sessionStorage.setItem('user_data', JSON.stringify({ scope: 'ROLE_ADMIN' }));
      const service = criarService();

      let usuario: unknown = 'valor-inicial';
      service.currentUser$.subscribe((u) => (usuario = u));

      service.clearSession();

      expect(usuario).toBeNull();
    });
  });

  describe('getUserData', () => {
    it('retorna o objeto parseado de user_data', () => {
      sessionStorage.setItem('user_data', JSON.stringify({ scope: 'ROLE_MEDICO' }));
      expect(criarService().getUserData()).toEqual({ scope: 'ROLE_MEDICO' });
    });

    it('retorna null quando não há user_data', () => {
      expect(criarService().getUserData()).toBeNull();
    });
  });

  describe('getRoles, hasRole e hasAnyRole', () => {
    it('getRoles retorna [] quando não há usuário', () => {
      expect(criarService().getRoles()).toEqual([]);
    });

    it('getRoles interpreta scope como string separada por espaços', () => {
      sessionStorage.setItem(
        'user_data',
        JSON.stringify({ scope: 'ROLE_ADMIN ROLE_MEDICO' })
      );
      expect(criarService().getRoles()).toEqual(['ADMIN', 'MEDICO']);
    });

    it('getRoles interpreta scope como array', () => {
      sessionStorage.setItem(
        'user_data',
        JSON.stringify({ scope: ['ROLE_RECEPCIONISTA'] })
      );
      expect(criarService().getRoles()).toEqual(['RECEPCIONISTA']);
    });

    it('getRoles descarta valores que não são uma Funcao válida', () => {
      sessionStorage.setItem(
        'user_data',
        JSON.stringify({ scope: 'ROLE_ADMIN ROLE_INVALIDO' })
      );
      expect(criarService().getRoles()).toEqual(['ADMIN']);
    });

    it('hasRole confere uma função específica', () => {
      sessionStorage.setItem('user_data', JSON.stringify({ scope: 'ROLE_ADMIN' }));
      const service = criarService();
      expect(service.hasRole('ADMIN')).toBe(true);
      expect(service.hasRole('MEDICO')).toBe(false);
    });

    it('hasAnyRole retorna true se o usuário tiver ao menos uma das funções', () => {
      sessionStorage.setItem('user_data', JSON.stringify({ scope: 'ROLE_MEDICO' }));
      const service = criarService();
      expect(service.hasAnyRole(['ADMIN', 'MEDICO'])).toBe(true);
      expect(service.hasAnyRole(['ADMIN', 'PACIENTE'])).toBe(false);
    });
  });

  describe('currentUser$ (inicialização)', () => {
    it('inicializa com o usuário do storage quando já há sessão', () => {
      sessionStorage.setItem('user_data', JSON.stringify({ scope: 'ROLE_ADMIN' }));
      const service = criarService();

      let usuario: unknown;
      service.currentUser$.subscribe((u) => (usuario = u));

      expect(usuario).toEqual({ scope: 'ROLE_ADMIN' });
    });

    it('inicializa com null quando não há sessão', () => {
      const service = criarService();

      let usuario: unknown = 'valor-inicial';
      service.currentUser$.subscribe((u) => (usuario = u));

      expect(usuario).toBeNull();
    });
  });
});
