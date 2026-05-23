import { HttpClient, HttpParams } from '@angular/common/http';
import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  BehaviorSubject,
  Observable,
  Subject,
  catchError,
  distinctUntilChanged,
  map,
  merge,
  of,
  shareReplay,
  switchMap,
  timer,
} from 'rxjs';

import { environment } from '../../../../environments/environment';
import { ApiResponse } from '../../../core/models/api-response.model';
import { ActivityEvent } from '../models/activity.model';

interface FetchOptions {
  limit: number;
  since?: string;
}

const POLL_INTERVAL_MS = 15_000;

/**
 * Streams recent workspace activity. Combines a manual `refresh()` trigger
 * with a fixed-interval poll, dedups via `distinctUntilChanged` on the head id,
 * and shares a single in-flight request among subscribers.
 */
@Injectable({ providedIn: 'root' })
export class ActivityService {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  private readonly base = `${environment.apiBaseUrl}/activity`;

  private readonly limit$ = new BehaviorSubject<number>(20);
  private readonly refreshTrigger$ = new Subject<void>();
  private readonly poll$ = timer(0, POLL_INTERVAL_MS);

  /**
   * Hot observable of the latest activity slice. The first emission may take
   * one tick — bind via `async` pipe or `toSignal({ initialValue: null })`.
   */
  readonly events$: Observable<ActivityEvent[]> = merge(this.poll$, this.refreshTrigger$).pipe(
    takeUntilDestroyed(this.destroyRef),
    switchMap(() => this.fetch({ limit: this.limit$.value })),
    distinctUntilChanged((a, b) => a[0]?.id === b[0]?.id && a.length === b.length),
    shareReplay({ bufferSize: 1, refCount: true }),
  );

  refresh(): void {
    this.refreshTrigger$.next();
  }

  setLimit(n: number): void {
    this.limit$.next(Math.max(5, Math.min(100, n)));
    this.refresh();
  }

  private fetch(opts: FetchOptions): Observable<ActivityEvent[]> {
    let params = new HttpParams().set('limit', String(opts.limit));
    if (opts.since) params = params.set('since', opts.since);

    return this.http.get<ApiResponse<ActivityEvent[]>>(this.base, { params }).pipe(
      map((res) => res.data ?? []),
      catchError(() => of<ActivityEvent[]>([])),
    );
  }
}
