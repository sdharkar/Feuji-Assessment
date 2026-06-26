import { Routes } from '@angular/router';

export const PROVIDER_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () => import('./shell/provider-shell.component').then(m => m.ProviderShellComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./dashboard/provider-dashboard.component').then(m => m.ProviderDashboardComponent)
      },
      {
        path: 'patients',
        loadComponent: () => import('./patients/patient-list.component').then(m => m.PatientListComponent)
      },
      {
        path: 'requests',
        loadComponent: () => import('./requests/request-list.component').then(m => m.RequestListComponent)
      },
      {
        path: 'requests/new',
        loadComponent: () => import('./requests/new-request/new-request.component').then(m => m.NewRequestComponent)
      },
      {
        path: 'requests/:id',
        loadComponent: () => import('./requests/request-detail/request-detail.component').then(m => m.RequestDetailComponent)
      }
    ]
  }
];
