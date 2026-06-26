import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const roleGuard: CanActivateFn = (route, state) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  const requiredRole = route.data?.['role'] as string;
  const user = authService.currentUser();

  if (!user) {
    router.navigate(['/auth/login']);
    return false;
  }

  if (!requiredRole || user.role === requiredRole || user.role === 'ADMIN') {
    return true;
  }

  // Redirect to their own dashboard
  router.navigate([authService.getDashboardRoute()]);
  return false;
};
