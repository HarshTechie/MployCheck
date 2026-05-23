import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response.model';
import { Page, RecordStatus, RecordsQuery, VerificationRecord } from '../models/record.model';

export interface CreateRecordPayload {
  title: string;
  description?: string;
  category: string;
}

export interface UpdateRecordPayload {
  title?: string;
  description?: string;
  category?: string;
  status?: RecordStatus;
}

@Injectable({ providedIn: 'root' })
export class RecordsService {
  private readonly http = inject(HttpClient);
  private readonly base = `${environment.apiBaseUrl}/records`;

  list(query: RecordsQuery): Observable<Page<VerificationRecord>> {
    let params = new HttpParams()
      .set('page', String(query.page))
      .set('limit', String(query.limit));

    if (query.search) params = params.set('search', query.search);
    if (query.status && query.status !== 'ALL') params = params.set('status', query.status);
    if (query.sort) params = params.set('sort', query.sort);

    return this.http
      .get<ApiResponse<VerificationRecord[]>>(this.base, { params })
      .pipe(
        map((res) => ({
          items: res.data,
          total: res.meta?.total ?? res.data.length,
          page: res.meta?.page ?? query.page,
          limit: res.meta?.limit ?? query.limit,
        })),
      );
  }

  getById(id: string): Observable<VerificationRecord> {
    return this.http
      .get<ApiResponse<VerificationRecord>>(`${this.base}/${id}`)
      .pipe(map((res) => res.data));
  }

  create(payload: CreateRecordPayload): Observable<VerificationRecord> {
    return this.http
      .post<ApiResponse<VerificationRecord>>(this.base, payload)
      .pipe(map((res) => res.data));
  }

  update(id: string, payload: UpdateRecordPayload): Observable<VerificationRecord> {
    return this.http
      .patch<ApiResponse<VerificationRecord>>(`${this.base}/${id}`, payload)
      .pipe(map((res) => res.data));
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`).pipe(map(() => void 0));
  }
}
