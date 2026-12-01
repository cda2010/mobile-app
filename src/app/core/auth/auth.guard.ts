import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../auth/auth.service';

export const authGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (auth.isAuthenticated()) {
    return true;
  }
  return router.createUrlTree(['/login']);
};

/** Écran PIN : seulement si un compte est enrôlé sur l'appareil. */
export const enrolledGuard: CanActivateFn = () =>
  inject(AuthService).enrolled() ? true : inject(Router).createUrlTree(['/enroll']);

/** Enrôlement : seulement si aucun compte n'est enrôlé (sinon passer par « Code oublié »). */
export const notEnrolledGuard: CanActivateFn = () =>
  inject(AuthService).enrolled() ? inject(Router).createUrlTree(['/login']) : true;
