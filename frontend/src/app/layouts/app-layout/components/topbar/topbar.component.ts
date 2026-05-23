import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Output,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Router } from '@angular/router';
import {
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  of,
  startWith,
  switchMap,
} from 'rxjs';

import { AuthService } from '../../../../core/auth/auth.service';
import { ThemeService } from '../../../../core/services/theme.service';
import {
  ACTIVITY_VISUALS,
  ActivityEvent,
} from '../../../../features/dashboard/models/activity.model';
import { ActivityService } from '../../../../features/dashboard/services/activity.service';
import { RecordsService } from '../../../../features/dashboard/services/records.service';
import { UsersService } from '../../../../features/users/services/users.service';
import { InitialsPipe } from '../../../../shared/pipes/initials.pipe';
import { TimeAgoPipe } from '../../../../shared/pipes/time-ago.pipe';

interface RecordResult {
  kind: 'record';
  id: string;
  title: string;
  category: string;
  status: string;
  ownerName: string;
}

interface UserResult {
  kind: 'user';
  id: string;
  fullName: string;
  userId: string;
  email: string;
  role: string;
}

type SearchResult = RecordResult | UserResult;

@Component({
  selector: 'vf-topbar',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatDividerModule,
    MatBadgeModule,
    MatTooltipModule,
    MatProgressSpinnerModule,
    InitialsPipe,
    TimeAgoPipe,
  ],
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.scss'],
})
export class TopbarComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly theme = inject(ThemeService);
  private readonly activity = inject(ActivityService);
  private readonly recordsApi = inject(RecordsService);
  private readonly usersApi = inject(UsersService);

  @Output() menuToggle = new EventEmitter<void>();
  @Output() search = new EventEmitter<string>();

  @ViewChild('searchInput') searchInput?: ElementRef<HTMLInputElement>;

  readonly user = this.auth.user;
  readonly isLight = this.theme.isLight;
  readonly searchControl = new FormControl<string>('', { nonNullable: true });

  // ─── Search ───────────────────────────────────────────────────────────
  readonly searchOpen = signal(false);
  readonly searchLoading = signal(false);

  private readonly query$ = this.searchControl.valueChanges.pipe(
    startWith(this.searchControl.value),
    map((v) => v.trim()),
    debounceTime(220),
    distinctUntilChanged(),
  );

  /** Hot search stream — combines records + (admin-only) users. */
  private readonly results$ = this.query$.pipe(
    switchMap((q) => {
      const role = this.auth.role();
      if (!q || q.length < 2) {
        this.searchLoading.set(false);
        return of<SearchResult[]>([]);
      }
      this.searchLoading.set(true);

      const records$ = this.recordsApi
        .list({ search: q, page: 1, limit: 5 })
        .pipe(
          map((page) =>
            page.items.map<RecordResult>((r) => ({
              kind: 'record',
              id: r.id,
              title: r.title,
              category: r.category,
              status: r.status,
              ownerName: r.ownerName,
            })),
          ),
        );

      if (role === 'ADMIN') {
        const users$ = this.usersApi
          .list({ search: q, page: 1, limit: 5 })
          .pipe(
            map((page) =>
              page.items.map<UserResult>((u) => ({
                kind: 'user',
                id: u.id,
                fullName: u.fullName,
                userId: u.userId,
                email: u.email,
                role: u.role,
              })),
            ),
          );

        return combineLatest([records$, users$]).pipe(
          map(([r, u]) => [...r, ...u]),
        );
      }

      return records$;
    }),
  );

  readonly results = toSignal(
    this.results$.pipe(
      // Whenever we get a fresh result, loading is done.
      map((r) => {
        this.searchLoading.set(false);
        return r;
      }),
    ),
    { initialValue: [] as SearchResult[] },
  );

  readonly recordResults = computed(() =>
    this.results().filter((r): r is RecordResult => r.kind === 'record'),
  );
  readonly userResults = computed(() =>
    this.results().filter((r): r is UserResult => r.kind === 'user'),
  );

  readonly hasQuery = computed(() => this.searchControl.value.trim().length >= 2);
  readonly hasResults = computed(() => this.results().length > 0);

  // ─── Notifications (unchanged) ────────────────────────────────────────
  private readonly events = toSignal(this.activity.events$, { initialValue: null });
  private readonly seenAt = signal<number>(this.readSeenAt());

  readonly notifications = computed<ActivityEvent[]>(() => (this.events() ?? []).slice(0, 8));
  readonly notifLoading = computed(() => this.events() === null);
  readonly unreadCount = computed(() => {
    const seen = this.seenAt();
    const newer = (this.events() ?? []).filter(
      (e) => new Date(e.createdAt).getTime() > seen,
    ).length;
    return Math.min(newer, 99);
  });

  // ─── Search interactions ──────────────────────────────────────────────
  onSearchFocus(): void {
    this.searchOpen.set(true);
  }

  onSearchBlur(): void {
    // Small delay so a click on a result fires before the dropdown closes.
    setTimeout(() => this.searchOpen.set(false), 160);
  }

  onSearchEnter(): void {
    const q = this.searchControl.value.trim();
    if (!q) return;
    this.search.emit(q);
    this.gotoRecords(q);
  }

  clearSearch(event?: MouseEvent): void {
    event?.stopPropagation();
    this.searchControl.setValue('');
    this.searchInput?.nativeElement.focus();
  }

  selectResult(item: SearchResult): void {
    if (item.kind === 'record') {
      this.router.navigate(['/app/records'], { queryParams: { search: item.title } });
    } else {
      this.router.navigate(['/app/users'], { queryParams: { search: item.fullName } });
    }
    this.searchControl.setValue('');
    this.searchOpen.set(false);
  }

  gotoRecords(q?: string): void {
    const query = (q ?? this.searchControl.value).trim();
    this.router.navigate(['/app/records'], query ? { queryParams: { search: query } } : {});
    this.searchOpen.set(false);
  }

  gotoUsers(): void {
    const q = this.searchControl.value.trim();
    this.router.navigate(['/app/users'], q ? { queryParams: { search: q } } : {});
    this.searchOpen.set(false);
  }

  recordStatusTone(status: string): 'success' | 'warn' | 'danger' {
    if (status === 'VERIFIED') return 'success';
    if (status === 'PENDING') return 'warn';
    return 'danger';
  }

  trackResult(_i: number, r: SearchResult): string {
    return `${r.kind}-${r.id}`;
  }

  // ─── Cmd/Ctrl+K keyboard shortcut ─────────────────────────────────────
  @HostListener('window:keydown', ['$event'])
  onWindowKeydown(event: KeyboardEvent): void {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      this.searchInput?.nativeElement.focus();
      this.searchInput?.nativeElement.select();
      this.searchOpen.set(true);
    }
    // Escape closes the dropdown.
    if (event.key === 'Escape' && this.searchOpen()) {
      this.searchOpen.set(false);
      this.searchInput?.nativeElement.blur();
    }
  }

  // ─── Theme / notifications / user menu (unchanged behavior) ───────────
  toggleTheme(): void {
    this.theme.toggle();
  }

  markAllRead(): void {
    const now = Date.now();
    this.seenAt.set(now);
    try {
      localStorage.setItem('vf.notifications.seenAt', String(now));
    } catch {
      /* ignore */
    }
  }

  onNotificationOpen(): void {
    this.markAllRead();
  }

  goToActivity(): void {
    this.router.navigate(['/app/dashboard']);
  }

  iconFor(event: ActivityEvent): string {
    return ACTIVITY_VISUALS[event.kind]?.icon ?? 'notifications';
  }
  toneFor(event: ActivityEvent): string {
    return ACTIVITY_VISUALS[event.kind]?.severity ?? 'info';
  }
  trackById(_i: number, e: ActivityEvent): string {
    return e.id;
  }

  logout(): void {
    this.auth.logout().subscribe({
      next: () => this.router.navigate(['/auth/login']),
      error: () => this.router.navigate(['/auth/login']),
    });
  }

  goToProfile(): void {
    this.router.navigate(['/app/profile']);
  }

  goToSettings(): void {
    this.router.navigate(['/app/settings']);
  }

  private readSeenAt(): number {
    try {
      const raw = localStorage.getItem('vf.notifications.seenAt');
      return raw ? Number(raw) || 0 : 0;
    } catch {
      return 0;
    }
  }
}
