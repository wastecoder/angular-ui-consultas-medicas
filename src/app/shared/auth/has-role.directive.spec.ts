import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BehaviorSubject } from 'rxjs';
import { HasRoleDirective } from './has-role.directive';
import { Funcao } from './role.types';
import { AuthService } from '@services/apis/auth/auth.service';

// `HasRoleDirective` é uma diretiva estrutural (`*appHasRole`). Para testá-la
// precisamos de um componente "host" de mentira que a use no template — é assim
// que se testa qualquer diretiva: pelo efeito dela num componente real.
@Component({
  standalone: true,
  imports: [HasRoleDirective],
  template: `<div *appHasRole="papeis">conteudo-protegido</div>`,
})
class HostDeTesteComponent {
  papeis: Funcao[] = ['ADMIN'];
}

describe('HasRoleDirective', () => {
  let auth: { hasAnyRole: jest.Mock; currentUser$: BehaviorSubject<unknown> };
  let fixture: ComponentFixture<HostDeTesteComponent>;

  // Atalho: o texto protegido aparece no DOM? (a diretiva renderiza ou não o div)
  const conteudoVisivel = () =>
    fixture.nativeElement.textContent.includes('conteudo-protegido');

  beforeEach(() => {
    // A diretiva se inscreve em `currentUser$` no ngOnInit; por isso o mock
    // precisa ser um Observable de verdade (BehaviorSubject controlável).
    auth = {
      hasAnyRole: jest.fn(),
      currentUser$: new BehaviorSubject<unknown>(null),
    };

    TestBed.configureTestingModule({
      imports: [HostDeTesteComponent],
      providers: [{ provide: AuthService, useValue: auth }],
    });

    fixture = TestBed.createComponent(HostDeTesteComponent);
  });

  it('renderiza o conteúdo quando o usuário tem o papel exigido', () => {
    auth.hasAnyRole.mockReturnValue(true);

    fixture.detectChanges(); // dispara o ciclo de vida (ngOnInit + setter)

    expect(conteudoVisivel()).toBe(true);
  });

  it('não renderiza o conteúdo quando o usuário não tem o papel', () => {
    auth.hasAnyRole.mockReturnValue(false);

    fixture.detectChanges();

    expect(conteudoVisivel()).toBe(false);
  });

  it('reage à mudança de usuário, exibindo o conteúdo quando o papel passa a valer', () => {
    // Começa sem permissão...
    auth.hasAnyRole.mockReturnValue(false);
    fixture.detectChanges();
    expect(conteudoVisivel()).toBe(false);

    // ...o usuário muda (ex.: fez login) e agora tem o papel.
    auth.hasAnyRole.mockReturnValue(true);
    auth.currentUser$.next({ scope: 'ROLE_ADMIN' });
    fixture.detectChanges();

    expect(conteudoVisivel()).toBe(true);
  });

  it('remove o conteúdo quando o usuário perde a permissão', () => {
    // Começa com o conteúdo visível...
    auth.hasAnyRole.mockReturnValue(true);
    fixture.detectChanges();
    expect(conteudoVisivel()).toBe(true);

    // ...o usuário muda (ex.: logout) e perde o papel.
    auth.hasAnyRole.mockReturnValue(false);
    auth.currentUser$.next(null);
    fixture.detectChanges();

    expect(conteudoVisivel()).toBe(false);
  });
});
