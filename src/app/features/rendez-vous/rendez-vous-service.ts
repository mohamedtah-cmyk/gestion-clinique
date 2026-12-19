import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Medecin, RendezVous } from '../../core/models/models';

type StatutRdv = RendezVous['statut'];

/**
 * Accès aux rendez-vous via json-server (npm run api -> http://localhost:3000).
 */
@Injectable({ providedIn: 'root' })
export class RendezVousService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/rendezvous';
  private medecinsUrl = 'http://localhost:3000/medecins';

  getAll(): Observable<RendezVous[]> {
    return this.http.get<RendezVous[]>(this.apiUrl);
  }

  getById(id: number): Observable<RendezVous> {
    return this.http.get<RendezVous>(`${this.apiUrl}/${id}`);
  }

  getByPatient(patientId: number): Observable<RendezVous[]> {
    return this.http.get<RendezVous[]>(`${this.apiUrl}?patientId=${patientId}`);
  }

  add(rdv: Omit<RendezVous, 'id'>): Observable<RendezVous> {
    return this.http.post<RendezVous>(this.apiUrl, rdv);
  }

  update(rdv: RendezVous): Observable<RendezVous> {
    return this.http.put<RendezVous>(`${this.apiUrl}/${rdv.id}`, rdv);
  }

  changerStatut(id: number, statut: StatutRdv): Observable<RendezVous> {
    return this.http.patch<RendezVous>(`${this.apiUrl}/${id}`, { statut });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  /** Lecture seule des médecins (gérés par le Membre 3), pour les listes déroulantes. */
  getMedecins(): Observable<Medecin[]> {
    return this.http.get<Medecin[]>(this.medecinsUrl);
  }
}
