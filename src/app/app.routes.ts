import { Routes } from '@angular/router';
import { Home } from './features/home/home';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { NotFound } from './shared/not-found/not-found';
import { AccesRefuse } from './shared/acces-refuse/acces-refuse';

export const routes: Routes = [
  // Membre 1 : auth, médecins
  { path: '', component: Home },
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'acces-refuse', component: AccesRefuse },

  // Membre 2 : patients, rendez-vous

  // Membre 3 : agenda, consultations, dashboard

  { path: '**', component: NotFound },
];