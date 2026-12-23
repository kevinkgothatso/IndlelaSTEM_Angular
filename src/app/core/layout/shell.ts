import { BreakpointObserver } from '@angular/cdk/layout';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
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
import { filter, map } from 'rxjs';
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

  /** The scrolling content area between the nav bar and the footer. */
  private readonly scrollArea = viewChild.required<ElementRef<HTMLElement>>('scrollArea');

  constructor() {
    // The window no longer scrolls, so start each new page at the top of the content area.
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.scrollArea().nativeElement.scrollTo({ top: 0 }));
  }

  /** Main links (SRS 5.3). */
  protected readonly mainLinks: NavLink[] = [
    { label: 'Home', path: '/home', icon: 'home' },
    { label: 'Test yourself', path: '/tests', icon: 'quiz' },
    { label: 'Institutions', path: '/institutions', icon: 'account_balance' },
  ];

  /** Account menu for every logged-in user (FR-AUTH-10). */
  protected readonly userLinks: NavLink[] = [
    { label: 'Grading', path: '/grading', icon: 'grading' },
    { label: 'Account', path: '/account', icon: 'person' },
  ];

  /** Extra account menu items for admins (FR-AUTH-10). */
  protected readonly adminLinks: NavLink[] = [
    { label: 'Stats', path: '/admin/stats', icon: 'insights' },
    { label: 'Q and A', path: '/admin/qa', icon: 'edit_note' },
    { label: 'STEM fields', path: '/admin/reference/fields', icon: 'category' },
    { label: 'Users', path: '/admin/users', icon: 'group' },
  ];

  protected logout(): void {
    this.drawerOpen.set(false);
    // FR-AUTH-06: the cookie is removed and the user returns to the home page.
    this.auth.logout().subscribe({
      next: () => this.router.navigateByUrl('/'),
      error: () => {
        this.auth.clearUser();
        this.router.navigateByUrl('/');
      },
    });
  }
}
