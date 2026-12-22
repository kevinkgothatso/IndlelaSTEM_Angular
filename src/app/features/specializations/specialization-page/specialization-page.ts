import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/auth/auth.service';
import { SpecializationPage } from '../../../core/specializations/specializations.models';
import { SpecializationsService } from '../../../core/specializations/specializations.service';
import { fullRand, shortRand, withArticle } from '../../../shared/rand';

/**
 * Specialization page (FR-SPC): tabs for Information, Comprehension quiz and Videos.
 * Visitors can read the Information tab; the other two ask them to log in (FR-SPC-10).
 */
@Component({
  selector: 'app-specialization-page',
  imports: [
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatProgressSpinnerModule,
    MatTabsModule,
    NgTemplateOutlet,
    RouterLink,
  ],
  templateUrl: './specialization-page.html',
  styleUrl: './specialization-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpecializationPageComponent {
  private readonly specializationsService = inject(SpecializationsService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  protected readonly auth = inject(AuthService);

  /** From the :slug route parameter. */
  readonly slug = input.required<string>();

  protected readonly page = rxResource({
    params: () => this.slug(),
    stream: ({ params: slug }) => this.specializationsService.getSpecialization(slug),
  });

  private readonly value = computed(() => (this.page.hasValue() ? this.page.value() : undefined));

  /** Filter for the careers list. */
  protected readonly careerSearch = signal('');

  protected readonly filteredCareers = computed(() => {
    const careers = this.value()?.careers ?? [];
    const term = this.careerSearch().trim().toLowerCase();
    if (!term) {
      return careers;
    }
    return careers.filter(
      (c) =>
        c.title.toLowerCase().includes(term) ||
        c.description.toLowerCase().includes(term) ||
        c.positions.some((p) => p.toLowerCase().includes(term)),
    );
  });

  /** Where the login buttons on the Quiz and Videos tabs send the visitor back to. */
  protected readonly returnUrl = computed(() => `/specializations/${this.slug()}`);

  constructor() {
    effect(() => {
      const error = this.page.error();
      if (error instanceof HttpErrorResponse && error.status === 404) {
        this.router.navigateByUrl('/404', { skipLocationChange: true });
      }
      const value = this.value();
      if (value) {
        this.title.setTitle(`${value.name} | Indlela STEM`);
      }
    });
  }

  /** "software developer", or the specialization's name when no title is set. */
  protected practitioner(page: SpecializationPage): string {
    return page.practitionerTitle || page.name;
  }

  protected practitioners(page: SpecializationPage): string {
    return page.practitionerTitlePlural || `people in ${page.name}`;
  }

  protected whatIsHeading(page: SpecializationPage): string {
    return page.practitionerTitle ? `What is ${withArticle(page.practitionerTitle)}?` : `What is ${page.name}?`;
  }

  /** "R60k beginner to R1.5m most senior". */
  protected salaryShort(min: number | null, max: number | null): string {
    if (min !== null && max !== null) {
      return min === max ? shortRand(min) : `${shortRand(min)} to ${shortRand(max)}`;
    }
    return shortRand((min ?? max)!);
  }

  protected salaryFull(min: number | null, max: number | null): string {
    return [min, max]
      .filter((v): v is number => v !== null)
      .map(fullRand)
      .join(' to ');
  }

  protected clearSearch(): void {
    this.careerSearch.set('');
  }
}
