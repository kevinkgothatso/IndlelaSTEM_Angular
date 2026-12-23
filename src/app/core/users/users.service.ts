import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AdminUser, AdminUserPage, UserListQuery, UserRole, UserSummary } from './users.models';

/** Admin user management (FR-USR). */
@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/users`;

  getUsers(query: UserListQuery): Observable<AdminUserPage> {
    let params = new HttpParams()
      .set('page', query.page)
      .set('pageSize', query.pageSize)
      .set('sort', (query.descending ? '-' : '') + query.sort);
    if (query.search) params = params.set('search', query.search);
    if (query.role) params = params.set('role', query.role);
    if (query.isActive !== null) params = params.set('isActive', query.isActive);

    return this.http.get<AdminUserPage>(this.baseUrl, { params });
  }

  getSummary(): Observable<UserSummary> {
    return this.http.get<UserSummary>(`${environment.apiUrl}/admin/user-summary`);
  }

  setRole(id: string, role: UserRole): Observable<AdminUser> {
    return this.http.post<AdminUser>(`${this.baseUrl}/${id}/role`, { role });
  }

  setActive(id: string, isActive: boolean): Observable<AdminUser> {
    return this.http.post<AdminUser>(
      `${this.baseUrl}/${id}/${isActive ? 'activate' : 'deactivate'}`,
      {},
    );
  }
}
