import { Routes } from '@angular/router';

export const DASHBOARD_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./pages/overview/dashboard-overview.component').then(
        (m) => m.DashboardOverviewComponent,
      ),
    title: 'Dashboard · VerifyFlow',
  },
  {
    path: 'records',
    loadComponent: () =>
      import('../records/pages/records-list/records-list.component').then(
        (m) => m.RecordsListComponent,
      ),
    title: 'Records · VerifyFlow',
  },
  {
    path: 'users',
    loadChildren: () => import('../users/users.routes').then((m) => m.USERS_ROUTES),
  },
  {
    path: 'profile',
    loadComponent: () =>
      import('../profile/profile.component').then((m) => m.ProfileComponent),
    title: 'Profile · VerifyFlow',
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('../settings/settings.component').then((m) => m.SettingsComponent),
    title: 'Settings · VerifyFlow',
  },
];
