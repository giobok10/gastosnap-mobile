import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    loadComponent: () => import('./pages/register/register.page').then((m) => m.RegisterPage),
  },
  {
    path: 'gastos',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/gastos/gastos.page').then((m) => m.GastosPage),
  },
  {
    path: 'nuevo-gasto',
    canActivate: [authGuard],
    loadComponent: () => import('./pages/nuevo-gasto/nuevo-gasto.page').then((m) => m.NuevoGastoPage),
  },
  {
    path: 'gastos',
    loadComponent: () => import('./pages/gastos/gastos.page').then((m) => m.GastosPage),
  },
  {
    path: 'nuevo-gasto',
    loadComponent: () => import('./pages/nuevo-gasto/nuevo-gasto.page').then((m) => m.NuevoGastoPage),
  },
];
