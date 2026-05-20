import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot } from '@angular/router';
import { roleGuard } from './role.guard';
import { AuthService } from '@services/apis/auth/auth.service';
import { SnackbarService } from '@shared/services/snackbar.service';

// `roleGuard` é uma *factory*: `roleGuard(['ADMIN'])` devolve um CanActivateFn.
// O guard usa `inject()`, então é executado dentro de `runInInjectionContext`
// (mesmo padrão do auth.guard.spec.ts).
describe('roleGuard', () => {
  let auth: { hasAnyRole: jest.Mock };
  let router: { navigate: jest.Mock };
  let snackbar: { show: jest.Mock };

  beforeEach(() => {
    auth = { hasAnyRole: jest.fn() };
    router = { navigate: jest.fn() };
    snackbar = { show: jest.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: auth },
        { provide: Router, useValue: router },
        { provide: SnackbarService, useValue: snackbar },
      ],
    });
  });

  // Cria o guard para os papéis dados e o executa no contexto de injeção.
  const executarGuard = (roles: Parameters<typeof roleGuard>[0]) =>
    TestBed.runInInjectionContext(() =>
      roleGuard(roles)({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
    );

  it('libera o acesso quando o usuário tem uma das funções permitidas', () => {
    auth.hasAnyRole.mockReturnValue(true);

    const resultado = executarGuard(['ADMIN']);

    expect(resultado).toBe(true);
    expect(auth.hasAnyRole).toHaveBeenCalledWith(['ADMIN']);
    expect(router.navigate).not.toHaveBeenCalled();
    expect(snackbar.show).not.toHaveBeenCalled();
  });

  it('bloqueia o acesso, avisa e redireciona para a Home quando não tem permissão', () => {
    auth.hasAnyRole.mockReturnValue(false);

    const resultado = executarGuard(['ADMIN', 'RECEPCIONISTA']);

    expect(resultado).toBe(false);
    expect(snackbar.show).toHaveBeenCalledWith(
      expect.stringContaining('permissão'),
      'warning'
    );
    expect(router.navigate).toHaveBeenCalledWith(['/']);
  });
});
