import { HttpInterceptorFn, HttpStatusCode } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { MatSnackBar } from '@angular/material/snack-bar';

/**
 * Handles HTTP errors globally:
 * - 401: attempt token refresh, then logout if refresh fails
 * - 403: show "Access Denied" message
 * - 5xx: show generic error message
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const snackBar = inject(MatSnackBar);

  return next(req).pipe(
    catchError(error => {
      if (error.status === HttpStatusCode.Unauthorized && !req.url.includes('/auth/')) {
        // Try to refresh token
        return authService.refreshToken().pipe(
          switchMap(response => {
            const retryReq = req.clone({
              headers: req.headers.set('Authorization', `Bearer ${response.data.accessToken}`)
            });
            return next(retryReq);
          }),
          catchError(() => {
            authService.logout();
            return throwError(() => error);
          })
        );
      }

      if (error.status === HttpStatusCode.Forbidden) {
        snackBar.open('Access denied. You don\'t have permission for this action.', 'Close');
      } else if (error.status >= 500) {
        snackBar.open('Server error. Please try again later.', 'Close');
      }

      return throwError(() => error);
    })
  );
};
