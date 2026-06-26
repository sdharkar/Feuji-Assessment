import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  { 
    path: '', 
    loadComponent: () => import('./home/home.component').then(m => m.HomeComponent),
    pathMatch: 'full' 
  },

  // Auth routes (public)
  {
    path: 'auth',
    loadChildren: () => import('./auth/auth.routes').then(m => m.AUTH_ROUTES)
  },

  // Provider routes (role-protected)
  {
    path: 'provider',
    canActivate: [authGuard, roleGuard],
    data: { role: 'PROVIDER' },
    loadChildren: () => import('./provider/provider.routes').then(m => m.PROVIDER_ROUTES)
  },

  // Payer routes (role-protected)
  {
    path: 'payer',
    canActivate: [authGuard, roleGuard],
    data: { role: 'PAYER' },
    loadChildren: () => import('./payer/payer.routes').then(m => m.PAYER_ROUTES)
  },

  // Catch-all
  { path: '**', redirectTo: '/auth/login' }
];
