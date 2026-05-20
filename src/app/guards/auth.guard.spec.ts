import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { authGuard } from './auth.guard';
import { AuthService } from '@services/apis/auth/auth.service';

// `describe` agrupa os testes de um mesmo alvo. O texto é só rótulo no relatório.
describe('authGuard', () => {
  // Dublês (mocks) que vão substituir os serviços reais. Só declaramos aqui;
  // são recriados a cada teste no `beforeEach` para um teste não contaminar o outro.
  let authService: {
    isAccessTokenValid: jest.Mock;
    getRefreshToken: jest.Mock;
    refresh: jest.Mock;
  };
  let router: { navigate: jest.Mock };

  // `beforeEach` roda antes de CADA `it`, garantindo estado limpo em todos.
  beforeEach(() => {
    // `jest.fn()` cria uma função falsa: ela grava como foi chamada e
    // permite definir o que ela deve retornar em cada teste.
    authService = {
      isAccessTokenValid: jest.fn(),
      getRefreshToken: jest.fn(),
      refresh: jest.fn(),
    };
    router = { navigate: jest.fn() };

    // O TestBed é o injetor de dependências de teste do Angular.
    // Aqui dizemos: "quando alguém pedir AuthService/Router, entregue o mock".
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: Router, useValue: router },
      ],
    });
  });

  // O `authGuard` usa `inject()` internamente, e `inject()` só funciona dentro
  // de um contexto de injeção. `runInInjectionContext` cria esse contexto.
  // Os dois argumentos do guard (route e state) não são usados por ele,
  // então passamos objetos vazios apenas para satisfazer a assinatura.
  const executarGuard = () =>
    TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );

  it('libera o acesso quando o access token ainda é válido', () => {
    // Arrange — preparamos o cenário: token válido.
    authService.isAccessTokenValid.mockReturnValue(true);

    // Act — executamos o guard.
    const resultado = executarGuard();

    // Assert — verificamos o resultado: libera (true) e não redireciona.
    expect(resultado).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('redireciona para /login quando não há access válido nem refresh token', () => {
    authService.isAccessTokenValid.mockReturnValue(false);
    authService.getRefreshToken.mockReturnValue(null);

    const resultado = executarGuard();

    expect(resultado).toBe(false);
    // `toHaveBeenCalledWith` confere que `navigate` recebeu exatamente esse argumento.
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });

  it('renova a sessão e libera o acesso quando o refresh dá certo', () => {
    authService.isAccessTokenValid.mockReturnValue(false);
    authService.getRefreshToken.mockReturnValue('refresh-valido');
    // Aqui o refresh retorna um Observable que emite sucesso (`of`).
    authService.refresh.mockReturnValue(of({}));

    // Neste caminho o guard devolve um Observable<boolean>, não um boolean direto.
    const resultado = executarGuard() as Observable<boolean>;

    // `of(...)` emite de forma síncrona, então o callback do subscribe roda
    // imediatamente e conseguimos capturar o valor numa variável.
    let liberado: boolean | undefined;
    resultado.subscribe((valor) => (liberado = valor));

    expect(liberado).toBe(true);
    expect(authService.refresh).toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('redireciona para /login quando o refresh falha', () => {
    authService.isAccessTokenValid.mockReturnValue(false);
    authService.getRefreshToken.mockReturnValue('refresh-invalido');
    // `throwError` simula uma falha na renovação do token.
    authService.refresh.mockReturnValue(throwError(() => new Error('falhou')));

    const resultado = executarGuard() as Observable<boolean>;

    let liberado: boolean | undefined;
    resultado.subscribe((valor) => (liberado = valor));

    expect(liberado).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/login']);
  });
});
