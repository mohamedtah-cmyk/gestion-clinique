import { Routes } from '@angular/router';

export const routes: Routes = [
  // ===== Membre 2 : Patients et Rendez-vous =====
  // Chargement différé (lazy loading) : allège le bundle initial.
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./features/rendez-vous/accueil/accueil').then(m => m.Accueil),
  },
  {
    path: 'patients',
    loadComponent: () => import('./features/patients/patient-list/patient-list').then(m => m.PatientList),
  },
  {
    path: 'patients/nouveau',
    loadComponent: () => import('./features/patients/patient-form/patient-form').then(m => m.PatientForm),
  },
  {
    path: 'patients/:id',
    loadComponent: () => import('./features/patients/patient-detail/patient-detail').then(m => m.PatientDetail),
  },
  {
    path: 'patients/:id/modifier',
    loadComponent: () => import('./features/patients/patient-form/patient-form').then(m => m.PatientForm),
  },
  {
    path: 'rendez-vous',
    loadComponent: () => import('./features/rendez-vous/rdv-list/rdv-list').then(m => m.RdvList),
  },
  {
    path: 'rendez-vous/nouveau',
    loadComponent: () => import('./features/rendez-vous/rdv-form/rdv-form').then(m => m.RdvForm),
  },
  {
    path: 'rendez-vous/:id/modifier',
    loadComponent: () => import('./features/rendez-vous/rdv-form/rdv-form').then(m => m.RdvForm),
  },
];
