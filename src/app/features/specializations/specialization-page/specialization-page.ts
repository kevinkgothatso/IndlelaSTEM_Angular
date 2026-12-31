import { Location, NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, computed, effect, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTabsModule } from '@angular/material/tabs';
import { Title } from '@angular/platform-browser';
import { NavigationCancel, Router, RouterLink } from '@angular/router';
import { Observable, filter } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { QuizzesService } from '../../../core/quizzes/quizzes.service';
import { SpecializationPage } from '../../../core/specializations/specializations.models';
import { SpecializationsService } from '../../../core/specializations/specializations.service';
import { readApiError } from '../../../shared/api-errors';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/confirm-dialog/confirm-dialog';
import { CanLeave } from '../../../shared/leave-guard';
import { fullRand, shortRand, withArticle } from '../../../shared/rand';
import { QuizTab } from '../quiz-tab/quiz-tab';
import { VideosTab } from '../videos-tab/videos-tab';

/** The "tab" of the route data and the end of the address, in the order of the tabs. */
const TABS = ['', 'quiz', 'videos'];
const VIDEOS_TAB = 2;

/**
 * Specialization page (FR-SPC): tabs for Information, Comprehension quiz and Videos.
 * Visitors can read the Information tab; the other two ask them to log in (FR-SPC-10) and
 * then to enrol (FR-ENR-03).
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
    QuizTab,
    RouterLink,
    VideosTab,
  ],
  templateUrl: './specialization-page.html',
  styleUrl: './specialization-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpecializationPageComponent implements CanLeave {
  private readonly specializationsService = inject(SpecializationsService);
  private readonly router = inject(Router);
  private readonly title = inject(Title);
  private readonly location = inject(Location);
  private readonly dialog = inject(MatDialog);
  private readonly quizzesService = inject(QuizzesService);
  protected readonly auth = inject(AuthService);

  /** From the :slug route parameter. */
  readonly slug = input.required<string>();

  /** From the route data: "quiz" or "videos" opens that tab. */
  readonly tab = input<string>();

  protected readonly selectedTab = linkedSignal<number>(() =>
    Math.max(0, TABS.indexOf(this.tab() ?? '')),
  );
  protected readonly videosOpen = computed(() => this.selectedTab() === VIDEOS_TAB);

  protected readonly page = rxResource({
    params: () => this.slug(),
    stream: ({ params: slug }) => this.specializationsService.getSpecialization(slug),
  });

  /** Only asked for when logged in (FR-ENR-01). */
  protected readonly enrolment = rxResource({
    params: () => (this.auth.isAuthenticated() ? this.slug() : undefined),
    stream: ({ params: slug }) => this.quizzesService.getEnrolment(slug),
  });

  protected readonly isEnrolled = computed(
    () => this.enrolment.hasValue() && this.enrolment.value().isEnrolled,
  );
  protected readonly enrolBusy = signal(false);
  protected readonly enrolError = signal('');

  private readonly value = computed(() => (this.page.hasValue() ? this.page.value() : undefined));

  private readonly quizTab = viewChild(QuizTab);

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
  protected readonly returnUrl = computed(() => this.tabUrl(this.selectedTab()));

  constructor() {
    // When the user stays, the router puts back the address that the page was opened with. Show the
    // address of the open tab again.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationCancel),
        takeUntilDestroyed(),
      )
      .subscribe(() => queueMicrotask(() => this.location.replaceState(this.returnUrl())));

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

  /** FR-QUIZ-18: asks first when a quiz has answers that are not submitted, on whichever tab the user is. */
  canLeave(): boolean | Observable<boolean> {
    // After the session ended, the quiz cannot be submitted any more.
    return !this.auth.isAuthenticated() || (this.quizTab()?.canLeave() ?? true);
  }

  /** Keeps the address in step with the tab, so it can be shared or refreshed. */
  protected onTabChange(index: number): void {
    this.selectedTab.set(index);
    this.location.replaceState(this.tabUrl(index));
  }

  protected enrol(): void {
    this.saveEnrolment(true);
  }

  protected confirmUnenrol(name: string): void {
    const data: ConfirmDialogData = {
      title: `Unenrol from ${name}?`,
      message:
        'Your quiz scores are kept. You can enrol again at any time.' +
        (this.quizTab()?.hasUnsentAnswers()
          ? ' The answers of the quiz you are busy with have not been submitted and will be lost.'
          : ''),
      confirmLabel: 'Unenrol',
    };
    this.dialog
      .open(ConfirmDialog, { data, maxWidth: 420 })
      .afterClosed()
      .subscribe((confirmed) => {
        if (confirmed) {
          this.saveEnrolment(false);
        }
      });
  }

  private saveEnrolment(enrol: boolean): void {
    if (this.enrolBusy()) {
      return;
    }
    this.enrolBusy.set(true);
    this.enrolError.set('');
    const request = enrol
      ? this.quizzesService.enrol(this.slug())
      : this.quizzesService.unenrol(this.slug());
    request.subscribe({
      next: (status) => {
        this.enrolment.set(status);
        this.enrolBusy.set(false);
      },
      error: (error: unknown) => {
        this.enrolError.set(readApiError(error).message);
        this.enrolBusy.set(false);
      },
    });
  }

  private tabUrl(index: number): string {
    return `/specializations/${this.slug()}${index > 0 ? `/${TABS[index]}` : ''}`;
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
