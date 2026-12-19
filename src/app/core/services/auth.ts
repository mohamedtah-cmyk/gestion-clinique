import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, map, switchMap, throwError } from 'rxjs';
import { Utilisateur } from '../models/models';
import { API_URL } from '../api.config';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  currentUser = signal<Utilisateur | null>(this.loadUser());

  private loadUser(): Utilisateur | null {
    try {
      const data = localStorage.getItem('user');
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  login(email: string, password: string): Observable<Utilisateur> {
    return this.http
      .get<Utilisateur[]>(`${API_URL}/utilisateurs?email=${encodeURIComponent(email)}`)
      .pipe(
        map((users) => {
          const user = users.find((u) => u.password === password);
          if (!user) throw new Error('Email ou mot de passe incorrect');
          localStorage.setItem('user', JSON.stringify(user));
          localStorage.setItem('token', 'fake-token-' + user.id);
          this.currentUser.set(user);
          return user;
        })
      );
  }

  register(nom: string, email: string, password: string): Observable<Utilisateur> {
    return this.http
      .get<Utilisateur[]>(`${API_URL}/utilisateurs?email=${encodeURIComponent(email)}`)
      .pipe(
        switchMap((existing) => {
          if (existing.length > 0) {
            return throwError(() => new Error('Cet email est déjà utilisé'));
          }
          return this.http.post<Utilisateur>(`${API_URL}/utilisateurs`, {
            nom,
            email,
            password,
            role: 'patient',
          });
        })
      );
  }

  logout(): void {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    this.currentUser.set(null);
    this.router.navigate(['/login']);
  }

  isLoggedIn(): boolean {
    return this.currentUser() !== null;
  }

  hasRole(...roles: string[]): boolean {
    const user = this.currentUser();
    return !!user && roles.includes(user.role);
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }
}