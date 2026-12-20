import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Medecin } from '../models/models';
import { API_URL } from '../api.config';

@Injectable({ providedIn: 'root' })
export class MedecinService {
  private http = inject(HttpClient);
  private url = `${API_URL}/medecins`;

  getAll(): Observable<Medecin[]> {
    return this.http.get<Medecin[]>(this.url);
  }

  getById(id: number): Observable<Medecin> {
    return this.http.get<Medecin>(`${this.url}/${id}`);
  }

  create(medecin: Omit<Medecin, 'id'>): Observable<Medecin> {
    return this.http.post<Medecin>(this.url, medecin);
  }

  update(id: number, medecin: Partial<Medecin>): Observable<Medecin> {
    return this.http.put<Medecin>(`${this.url}/${id}`, medecin);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
