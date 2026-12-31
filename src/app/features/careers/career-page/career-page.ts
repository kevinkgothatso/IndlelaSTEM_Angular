import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { CareersService } from '../../../core/careers/careers.service';

/** Career path page (FR-SPC-12): what the role does, its positions and the specializations that lead to it. */
@Component({
  selector: 'app-career-page',
  imports: [MatButtonModule, MatProgressSpinnerModule, RouterLink],
  templateUrl: './career-page.html',
  styleUrl: './career-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CareerPageComponent {
  private readonly careersService = inject(CareersService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);

  /** From the :slug route parameter. */
  readonly slug = input.required<string>();

  protected readonly career = rxResource({
    params: () => this.slug(),
    stream: ({ params: slug }) => this.careersService.getCareer(slug),
  });

  constructor() {
    effect(() => {
      const error = this.career.error();
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this.router.navigateByUrl('/404', { skipLocationChange: true });
      }
      if (this.career.hasValue()) {
        this.title.setTitle(`${this.career.value().title} | Indlela STEM`);
      }
    });
  }
}
