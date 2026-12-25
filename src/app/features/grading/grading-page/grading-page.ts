import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { SpecializationGrades, attemptLabel } from '../../../core/grades/grades.models';
import { GradesService } from '../../../core/grades/grades.service';
import { PassBadge } from '../../../shared/questions/pass-badge';

type Sort = 'name' | 'latest' | 'best';

const comparers: Record<Sort, (a: SpecializationGrades, b: SpecializationGrades) => number> = {
  name: (a, b) => a.name.localeCompare(b.name),
  latest: (a, b) => Date.parse(b.latestAttemptAtUtc) - Date.parse(a.latestAttemptAtUtc),
  best: (a, b) => b.bestScorePercent - a.bestScorePercent,
};

/** The Grading page: the user's scores for every specialization they have written (FR-GRD). */
@Component({
  selector: 'app-grading-page',
  imports: [
    DatePipe,
    MatButtonModule,
    MatExpansionModule,
    MatFormFieldModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    PassBadge,
    RouterLink,
  ],
  templateUrl: './grading-page.html',
  styleUrl: './grading-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GradingPage {
  private readonly router = inject(Router);
  private readonly gradesService = inject(GradesService);

  /** From the address (?sort= and ?field=), so the choice is still there after opening an attempt. */
  readonly sort = input<string>();
  readonly field = input<string>();
  /** ?open= is the specialization of the attempt the user has just looked at. */
  readonly open = input<string>();

  protected readonly grades = rxResource({ stream: () => this.gradesService.getGrades() });
  private readonly all = computed(() => (this.grades.hasValue() ? this.grades.value() : []));

  /** The STEM fields the user has grades in. */
  protected readonly fields = computed(() =>
    [...new Map(this.all().map((g) => [g.fieldSlug, g.fieldName]))]
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  );

  protected readonly currentSort = computed<Sort>(() => {
    const sort = this.sort();
    return sort === 'name' || sort === 'best' ? sort : 'latest';
  });
  protected readonly currentField = computed(
    () => this.fields().find((f) => f.slug === this.field())?.slug ?? null,
  );

  /** FR-GRD-04. Equal scores or dates are listed by name. */
  protected readonly visible = computed(() => {
    const field = this.currentField();
    const compare = comparers[this.currentSort()];
    return this.all()
      .filter((g) => field === null || g.fieldSlug === field)
      .sort((a, b) => compare(a, b) || comparers.name(a, b));
  });

  /** The panel that starts open: the one the user came back to, otherwise the first. */
  protected readonly openSlug = computed(() => {
    const visible = this.visible();
    return (visible.find((g) => g.slug === this.open()) ?? visible[0])?.slug;
  });

  protected readonly attemptLabel = attemptLabel;

  protected setQuery(queryParams: { sort?: Sort; field?: string | null }): void {
    this.router.navigate([], { queryParams, queryParamsHandling: 'merge', replaceUrl: true });
  }
}
