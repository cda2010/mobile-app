import { Routes } from '@angular/router';
import { authGuard, enrolledGuard, notEnrolledGuard } from './core/auth/auth.guard';

/**
 * Routes shell uniquement — chrome + capabilities partagées.
 * Les features (cheque, qr, card, history, …) viennent de `plugin.routes()`
 * et sont fusionnées au boot via `mergePluginRoutes`.
 */
export const routes: Routes = [
  {
    path: 'login',
    canActivate: [enrolledGuard],
    loadComponent: () => import('./shell/home/login.page').then((m) => m.LoginPage)
  },
  {
    path: 'enroll',
    canActivate: [notEnrolledGuard],
    loadComponent: () => import('./shell/home/enroll.page').then((m) => m.EnrollPage)
  },
  {
    path: 'success',
    loadComponent: () => import('./shell/confirm/confirm.page').then((m) => m.ConfirmPage)
  },
  {
    path: 'confirm',
    loadComponent: () => import('./shell/confirm/confirm.page').then((m) => m.ConfirmPage)
  },
  {
    path: 'list',
    canActivate: [authGuard],
    loadComponent: () => import('./shell/list/list.page').then((m) => m.ListPage)
  },
  {
    path: 'flow',
    canActivate: [authGuard],
    loadComponent: () => import('./shell/flow/flow.page').then((m) => m.FlowPage)
  },
  {
    path: 'pin-confirm',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shell/flow/pin-confirm.page').then((m) => m.PinConfirmPage)
  },
  {
    path: 'tabs',
    canActivate: [authGuard],
    loadComponent: () => import('./shell/tabs/tabs.page').then((m) => m.TabsPage),
    children: [
      {
        path: 'home',
        loadComponent: () => import('./shell/home/home.page').then((m) => m.HomePage)
      },
      {
        path: 'services',
        loadComponent: () => import('./shell/home/services.page').then((m) => m.ServicesPage)
      },
      {
        path: 'profile',
        loadComponent: () => import('./shell/profile/profile.page').then((m) => m.ProfilePage)
      },
      { path: '', redirectTo: 'home', pathMatch: 'full' }
    ]
  },
  { path: '', redirectTo: 'tabs/home', pathMatch: 'full' },
  { path: '**', redirectTo: 'tabs/home' }
];
