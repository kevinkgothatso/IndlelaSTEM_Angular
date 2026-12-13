import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, effect, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { FieldsService } from '../../../core/fields/fields.service';

/** STEM field page: description and specialization cards (FR-FLD-02 to FR-FLD-04, FR-FLD-06, FR-FLD-07). */
@Component({
  selector: 'app-field-page',
  imports: [MatButtonModule, MatIconModule, MatProgressSpinnerModule, RouterLink],
  templateUrl: './field-page.html',
  styleUrl: './field-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FieldPageComponent {
  private readonly fieldsService = inject(FieldsService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);

  /** From the :slug route parameter. */
  readonly slug = input.required<string>();

  protected readonly field = rxResource({
    params: () => this.slug(),
    stream: ({ params: slug }) => this.fieldsService.getFieldPage(slug),
  });

  constructor() {
    effect(() => {
      const error = this.field.error();
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this.router.navigateByUrl('/404', { skipLocationChange: true });
      }
      const value = this.field.hasValue() ? this.field.value() : undefined;
      if (value) {
        this.title.setTitle(`${value.name} | Indlela STEM`);
      }
    });
  }
}
