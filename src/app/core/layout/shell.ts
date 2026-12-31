import { BreakpointObserver } from '@angular/cdk/layout';
import { Location } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CanLeave, LEAVE_CONFIRMED } from '../../shared/leave-guard';
import { AuthService } from '../auth/auth.service';

export interface NavLink {
  label: string;
  path: string;
  icon: string;
}

/** Application shell (SRS 5.3): nav bar, account menu, side drawer on small screens, footer. */
@Component({
  selector: 'app-shell',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatDividerModule,
    MatIconModule,
    MatListModule,
    MatMenuModule,
    MatSidenavModule,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Shell {
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  protected readonly isSmall = toSignal(
    inject(BreakpointObserver)
      .observe('(max-width: 800px)')
      .pipe(map((state) => state.matches)),
    { initialValue: false },
  );
  protected readonly drawerOpen = signal(false);
  protected readonly year = new Date().getFullYear();

  protected readonly contactEmail = environment.contactEmail;

  /** The address of the open page, also after a change of tab, which the router does not see. */
  private readonly location = inject(Location);
  private readonly url = signal(this.location.path());

  /** Login and Register bring the visitor back to this page (FR-REG-08, FR-AUTH-09). */
  protected readonly returnParams = computed(() =>
    /^\/(home|403|404)?$/.test(this.url()) ? {} : { returnUrl: this.url() },
  );

  private readonly outlet = viewChild.required(RouterOutlet);

  /** The scrolling content area between the nav bar and the footer. */
  private readonly scrollArea = viewChild.required<ElementRef<HTMLElement>>('scrollArea');

  constructor() {
    inject(DestroyRef).onDestroy(
      this.location.onUrlChange(() => this.url.set(this.location.path())),
    );

    // The window no longer scrolls, so start each new page at the top of the content area.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.scrollArea().nativeElement.scrollTo({ top: 0 }));
  }

  /** Account menu for every logged-in user (FR-AUTH-10). */
  protected readonly userLinks: NavLink[] = [
    { label: 'Home', path: '/home', icon: 'home' },
    { label: 'Grading', path: '/grading', icon: 'grading' },
    { label: 'Account', path: '/account', icon: 'person' },
  ];

  /** Extra account menu items for admins (FR-AUTH-10). */
  protected readonly adminLinks: NavLink[] = [
    { label: 'Stats', path: '/admin/stats', icon: 'insights' },
    { label: 'Specializations', path: '/admin/specializations', icon: 'edit_note' },
    { label: 'STEM fields', path: '/admin/reference/fields', icon: 'category' },
    { label: 'Career paths', path: '/admin/reference/careers', icon: 'work' },
    { label: 'School subjects', path: '/admin/reference/subjects', icon: 'school' },
    {
      label: 'Tertiary institutions',
      path: '/admin/reference/institutions',
      icon: 'account_balance',
    },
    { label: 'Technologies and tools', path: '/admin/reference/tools', icon: 'build' },
    { label: 'Companies', path: '/admin/reference/companies', icon: 'business' },
    { label: 'Users', path: '/admin/users', icon: 'group' },
  ];

  protected logout(): void {
    this.drawerOpen.set(false);
    // Ask before the session ends: afterwards the page can no longer save or submit anything.
    const page = this.outlet().component as Partial<CanLeave>;
    const canLeave = page.canLeave?.() ?? true;
    (typeof canLeave === 'boolean' ? of(canLeave) : canLeave)
      .pipe(filter((confirmed) => confirmed))
      .subscribe(() => this.endSession());
  }

  /** FR-AUTH-06: the cookie is removed and the user returns to the home page. */
  private endSession(): void {
    const goHome = () => this.router.navigateByUrl('/', { info: LEAVE_CONFIRMED });
    this.auth.logout().subscribe({
      next: goHome,
      error: () => {
        this.auth.clearUser();
        goHome();
      },
    });
  }
}
