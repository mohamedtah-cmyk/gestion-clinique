import { Routes } from '@angular/router';
import { Home } from './features/home/home';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { NotFound } from './shared/not-found/not-found';
import { AccesRefuse } from './shared/acces-refuse/acces-refuse';
import { authGuard } from './core/guards/auth-guard';
import { roleGuard } from './core/guards/role-guard';

export const routes: Routes = [
  // ===== Membre 1 : auth, médecins =====
  { path: '', pathMatch: 'full', component: Home },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'acces-refuse', component: AccesRefuse },
  {
    path: 'medecins',
    canActivate: [roleGuard],
    data: { roles: ['admin'] },
    loadComponent: () => import('./features/medecins/medecin-list/medecin-list').then(m => m.MedecinList),
  },
  {
    path: 'medecins/nouveau',
    canActivate: [roleGuard],
    data: { roles: ['admin'] },
    loadComponent: () => import('./features/medecins/medecin-form/medecin-form').then(m => m.MedecinForm),
  },
  {
    path: 'medecins/:id/modifier',
    canActivate: [roleGuard],
    data: { roles: ['admin'] },
    loadComponent: () => import('./features/medecins/medecin-form/medecin-form').then(m => m.MedecinForm),
  },

  // ===== Membre 2 : Patients et Rendez-vous =====
  {
    path: 'patients',
    canActivate: [roleGuard],
    data: { roles: ['admin', 'medecin'] },
    loadComponent: () => import('./features/patients/patient-list/patient-list').then(m => m.PatientList),
  },
  {
    path: 'patients/nouveau',
    canActivate: [roleGuard],
    data: { roles: ['admin', 'medecin'] },
    loadComponent: () => import('./features/patients/patient-form/patient-form').then(m => m.PatientForm),
  },
  {
    path: 'patients/:id',
    canActivate: [roleGuard],
    data: { roles: ['admin', 'medecin'] },
    loadComponent: () => import('./features/patients/patient-detail/patient-detail').then(m => m.PatientDetail),
  },
  {
    path: 'patients/:id/modifier',
    canActivate: [roleGuard],
    data: { roles: ['admin', 'medecin'] },
    loadComponent: () => import('./features/patients/patient-form/patient-form').then(m => m.PatientForm),
  },
  {
    path: 'rendez-vous',
    canActivate: [authGuard],
    loadComponent: () => import('./features/rendez-vous/rdv-list/rdv-list').then(m => m.RdvList),
  },
  {
    path: 'rendez-vous/nouveau',
    canActivate: [authGuard],
    loadComponent: () => import('./features/rendez-vous/rdv-form/rdv-form').then(m => m.RdvForm),
  },
  {
    path: 'rendez-vous/:id/modifier',
    canActivate: [authGuard],
    loadComponent: () => import('./features/rendez-vous/rdv-form/rdv-form').then(m => m.RdvForm),
  },

  // ===== Membre 3 : agenda, consultations, dashboard =====

  { path: '**', component: NotFound },
];
