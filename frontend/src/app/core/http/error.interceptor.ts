import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

import { TokenService } from '../auth/token.service';
import { NotificationService } from '../services/notification.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const tokens = inject(TokenService);
  const notify = inject(NotificationService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      const message = err.error?.error?.message ?? err.message ?? 'Something went wrong';

      if (err.status === 401 && !req.url.endsWith('/auth/login')) {
        tokens.clear();
        router.navigate(['/auth/login']);
      } else if (err.status === 403) {
        router.navigate(['/app/forbidden']);
      } else if (err.status >= 500) {
        notify.error('Server error — please try again shortly.');
      }

      return throwError(() => ({ status: err.status, message }));
    }),
  );
};
