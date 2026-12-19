import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth';

export const roleGuard: CanActivateFn = (route) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const roles = (route.data?.['roles'] as string[]) ?? [];
  if (!auth.isLoggedIn()) return router.createUrlTree(['/login']);
  return auth.hasRole(...roles) ? true : router.createUrlTree(['/acces-refuse']);
};