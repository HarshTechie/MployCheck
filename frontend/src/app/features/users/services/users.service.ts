import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response.model';
import { AuthUser, Role } from '../../../core/models/user.model';

export type UserStatus = 'ACTIVE' | 'INACTIVE';

export interface AdminUser extends AuthUser {
  status: UserStatus;
  createdAt: string;
}

export interface ListUsersQuery {
  search?: string;
  role?: Role;
  status?: UserStatus;
  page: number;
  limit: number;
  sort?: string;
}

export interface PagedUsers {
  items: AdminUser[];
  total: number;
  page: number;
  limit: number;
}

export interface CreateUserPayload {
  userId: string;
  email: string;
  password: string;
  fullName: string;
  role: Role;
  status?: UserStatus;
}

export type UpdateUserPayload = Partial<Omit<CreateUserPayload, 'userId' | 'password'>>;

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/users`;

  list(query: ListUsersQuery): Observable<PagedUsers> {
    let params = new HttpParams()
      .set('page', String(query.page))
      .set('limit', String(query.limit));
    if (query.search) params = params.set('search', query.search);
    if (query.role) params = params.set('role', query.role);
    if (query.status) params = params.set('status', query.status);
    if (query.sort) params = params.set('sort', query.sort);

    return this.http.get<ApiResponse<AdminUser[]>>(this.base, { params }).pipe(
      map((res) => ({
        items: res.data,
        total: res.meta?.total ?? res.data.length,
        page: res.meta?.page ?? query.page,
        limit: res.meta?.limit ?? query.limit,
      })),
    );
  }

  create(payload: CreateUserPayload): Observable<AdminUser> {
    return this.http
      .post<ApiResponse<AdminUser>>(this.base, payload)
      .pipe(map((res) => res.data));
  }

  update(id: string, payload: UpdateUserPayload): Observable<AdminUser> {
    return this.http
      .patch<ApiResponse<AdminUser>>(`${this.base}/${id}`, payload)
      .pipe(map((res) => res.data));
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`).pipe(map(() => void 0));
  }
}
