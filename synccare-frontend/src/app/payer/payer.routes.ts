import { Routes } from '@angular/router';

export const PAYER_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./shell/payer-shell.component').then(m => m.PayerShellComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./dashboard/payer-dashboard.component').then(m => m.PayerDashboardComponent)
      },
      {
        path: 'requests',
        loadComponent: () => import('./requests/payer-request-list.component').then(m => m.PayerRequestListComponent)
      },
      {
        path: 'requests/:id',
        loadComponent: () => import('./requests/review/payer-request-review.component').then(m => m.PayerRequestReviewComponent)
      }
    ]
  }
];
