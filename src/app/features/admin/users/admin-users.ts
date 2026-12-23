import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatMenuModule } from '@angular/material/menu';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatSortModule, Sort } from '@angular/material/sort';
import { MatTableModule } from '@angular/material/table';
import {
  EMPTY,
  Observable,
  Subject,
  catchError,
  debounceTime,
  distinctUntilChanged,
  filter,
  map,
  switchMap,
} from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import {
  AdminUser,
  UserListQuery,
  UserRole,
  UserSortColumn,
  UserSummary,
} from '../../../core/users/users.models';
import { UsersService } from '../../../core/users/users.service';
import { readApiError } from '../../../shared/api-errors';
import { ConfirmDialog, ConfirmDialogData } from '../../../shared/confirm-dialog/confirm-dialog';

/** Admin user list: search, sort, filter, promote/demote, deactivate/reactivate (FR-USR). */
@Component({
  selector: 'app-admin-users',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatIconModule,
    MatInputModule,
    MatMenuModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatProgressSpinnerModule,
    MatSelectModule,
    MatSortModule,
    MatTableModule,
  ],
  templateUrl: './admin-users.html',
  styleUrl: './admin-users.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AdminUsers {
  private readonly usersService = inject(UsersService);
  private readonly auth = inject(AuthService);
  private readonly dialog = inject(MatDialog);
  private readonly snackBar = inject(MatSnackBar);

  protected readonly columns = [
    'name',
    'email',
    'role',
    'status',
    'created',
    'lastLogin',
    'actions',
  ];
  protected readonly search = new FormControl('', { nonNullable: true });

  protected readonly query = signal<UserListQuery>({
    page: 1,
    pageSize: 25,
    search: '',
    sort: 'name',
    descending: false,
    role: null,
    isActive: null,
  });
  protected readonly users = signal<AdminUser[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly summary = signal<UserSummary | null>(null);
  protected readonly loaded = signal(false);
  protected readonly loading = signal(false);
  protected readonly loadError = signal(false);
  /** The user whose change is being saved. */
  protected readonly savingId = signal<string | null>(null);

  protected readonly ownId = computed(() => this.auth.user()?.id);

  private readonly loadRequests = new Subject<void>();

  constructor() {
    // switchMap drops the answer to an older search when a newer one has started.
    this.loadRequests
      .pipe(
        switchMap(() =>
          this.usersService.getUsers(this.query()).pipe(
            catchError(() => {
              this.loading.set(false);
              this.loadError.set(true);
              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ items, totalCount }) => {
        const { page, pageSize } = this.query();
        const lastPage = Math.max(1, Math.ceil(totalCount / pageSize));
        if (page > lastPage) {
          // The last row of the last page no longer matches the filter, so go back a page.
          this.change({ page: lastPage });
          return;
        }
        this.users.set(items);
        this.totalCount.set(totalCount);
        this.loading.set(false);
        this.loaded.set(true);
      });

    this.search.valueChanges
      .pipe(
        debounceTime(300),
        map((value) => value.trim()),
        distinctUntilChanged(),
        takeUntilDestroyed(),
      )
      .subscribe((search) => this.change({ search, page: 1 }));

    this.load();
  }

  protected load(): void {
    this.loadUsers();
    this.usersService
      .getSummary()
      .pipe(catchError(() => EMPTY)) // the list below shows its own error
      .subscribe((summary) => this.summary.set(summary));
  }

  protected filterRole(role: UserRole | null): void {
    this.change({ role, page: 1 });
  }

  protected filterActive(isActive: boolean | null): void {
    this.change({ isActive, page: 1 });
  }

  protected sortBy(sort: Sort): void {
    this.change({
      sort: sort.active as UserSortColumn,
      descending: sort.direction === 'desc',
      page: 1,
    });
  }

  protected goToPage(event: PageEvent): void {
    this.change({ page: event.pageIndex + 1, pageSize: event.pageSize });
  }

  protected confirmRole(user: AdminUser, role: UserRole): void {
    const name = fullName(user);
    this.confirm(
      role === 'Admin'
        ? {
            title: `Make ${name} an admin?`,
            message: `${name} will be able to manage content, see statistics and manage all users, including you.`,
            confirmLabel: 'Make admin',
          }
        : {
            title: `Remove ${name} as admin?`,
            message: `${name} keeps their account and results, but can no longer open the admin pages.`,
            confirmLabel: 'Remove admin',
            destructive: true,
          },
      user,
      () => this.usersService.setRole(user.id, role),
      role === 'Admin' ? `${name} is now an admin.` : `${name} is no longer an admin.`,
    );
  }

  protected confirmDeactivate(user: AdminUser): void {
    const name = fullName(user);
    this.confirm(
      {
        title: `Deactivate ${name}?`,
        message: `${name} is logged out within a minute and cannot log in until you reactivate the account. Their results are kept.`,
        confirmLabel: 'Deactivate',
        destructive: true,
      },
      user,
      () => this.usersService.setActive(user.id, false),
      `${name} is deactivated.`,
    );
  }

  protected reactivate(user: AdminUser): void {
    this.save(
      user,
      this.usersService.setActive(user.id, true),
      `${fullName(user)} can log in again.`,
    );
  }

  private confirm(
    data: ConfirmDialogData,
    user: AdminUser,
    request: () => Observable<AdminUser>,
    done: string,
  ): void {
    this.dialog
      .open(ConfirmDialog, { data, maxWidth: 440 })
      .afterClosed()
      .pipe(filter((confirmed) => confirmed === true))
      .subscribe(() => this.save(user, request(), done));
  }

  private save(user: AdminUser, request: Observable<AdminUser>, done: string): void {
    this.savingId.set(user.id);
    request.subscribe({
      next: () => {
        this.savingId.set(null);
        this.notify(done);
        this.load(); // the row may no longer match the filters, and the counts change
      },
      error: (err: unknown) => {
        this.savingId.set(null);
        this.notify(readApiError(err).message);
        this.load(); // someone else may have changed this user
      },
    });
  }

  private change(changes: Partial<UserListQuery>): void {
    this.query.update((query) => ({ ...query, ...changes }));
    this.loadUsers();
  }

  private loadUsers(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.loadRequests.next();
  }

  private notify(message: string): void {
    this.snackBar.open(message, 'Close', { duration: 5000 });
  }
}

function fullName(user: AdminUser): string {
  return `${user.firstName} ${user.lastName}`;
}
