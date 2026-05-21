import { Component, inject } from '@angular/core';

import { ThemeService } from '@shared/services/theme.service';

@Component({
  selector: 'app-footer',
  imports: [],
  templateUrl: './footer.component.html',
  styleUrl: './footer.component.css'
})
export class FooterComponent {
  protected readonly theme = inject(ThemeService);
}
