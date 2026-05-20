import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { ActivatedRoute, NavigationEnd, Router, RouterModule } from '@angular/router';
import { filter, map } from 'rxjs';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterModule],
  templateUrl: './app.component.html',
})
export class AppComponent {
  private static readonly APP_NAME = 'Consultas Médicas';

  private readonly router = inject(Router);
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly title = inject(Title);

  constructor() {
    // Mantém o título da aba sincronizado com o `data.title` da rota ativa,
    // para que leitores de tela e o histórico do navegador identifiquem a página.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        map(() => this.deepestRouteTitle()),
        takeUntilDestroyed(),
      )
      .subscribe((pageTitle) => {
        this.title.setTitle(
          pageTitle
            ? `${pageTitle} | ${AppComponent.APP_NAME}`
            : AppComponent.APP_NAME,
        );
      });
  }

  /** Desce até a rota ativa mais profunda e devolve o `data.title` declarado. */
  private deepestRouteTitle(): string | undefined {
    let route = this.activatedRoute;
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route.snapshot.data['title'] as string | undefined;
  }
}
