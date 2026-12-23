export type UserRole = 'User' | 'Admin';

/** One row of the admin user list (FR-USR-01). */
export interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAtUtc: string;
  lastLoginAtUtc: string | null;
}

export interface AdminUserPage {
  items: AdminUser[];
  /** Users that match the search and filters, on all pages together. */
  totalCount: number;
}

export type UserSortColumn = 'name' | 'email' | 'created' | 'lastLogin';

export interface UserListQuery {
  /** Starts at 1. */
  page: number;
  pageSize: number;
  search: string;
  sort: UserSortColumn;
  descending: boolean;
  /** null shows both. */
  role: UserRole | null;
  /** null shows both. */
  isActive: boolean | null;
}

/** Counts at the top of the Users page (FR-USR-02). */
export interface UserSummary {
  activeUsers: number;
  inactiveUsers: number;
  admins: number;
}
