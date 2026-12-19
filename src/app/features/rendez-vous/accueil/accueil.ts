import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Medecin, Patient, RendezVous } from '../../../core/models/models';
import { RendezVousService } from '../rendez-vous-service';
import { PatientService } from '../../patients/patient-service';
import { STATUTS } from '../rdv-list/rdv-list';
import { BarreNav } from '../barre-nav/barre-nav';
import { dateCourte, dateLocale, dateLongue, heureLocale, maintenantCle } from '../date-utils';

/** Ligne de l'agenda du jour : un rendez-vous, ou le repère « maintenant ». */
type LigneAgenda = { type: 'rdv'; rdv: RendezVous; passe: boolean } | { type: 'maintenant'; heure: string };

/** Page d'accueil : l'agenda du jour, ce qui reste à traiter et les prochains jours. */
@Component({
  selector: 'app-accueil',
  imports: [RouterLink, BarreNav],
  templateUrl: './accueil.html',
})
export class Accueil implements OnInit {
  private patientService = inject(PatientService);
  private rdvService = inject(RendezVousService);
  private router = inject(Router);

  readonly statuts = STATUTS;
  readonly dateCourte = dateCourte;
  readonly aujourdhui = dateLocale(new Date());
  readonly titreDuJour = dateLongue(this.aujourdhui);

  patients = signal<Map<number, Patient>>(new Map());
  medecins = signal<Map<number, Medecin>>(new Map());
  rdvs = signal<RendezVous[]>([]);
  chargement = signal(true);
  erreur = signal('');

  private duJour = computed(() =>
    this.rdvs()
      .filter(r => r.date === this.aujourdhui)
      .sort((a, b) => a.heure.localeCompare(b.heure))
  );

  /** Agenda du jour avec le repère « maintenant » inséré à sa place. */
  agenda = computed<LigneAgenda[]>(() => {
    const heure = heureLocale(new Date());
    const lignes: LigneAgenda[] = [];
    let repereAjoute = false;
    for (const r of this.duJour()) {
      if (!repereAjoute && r.heure > heure) {
        lignes.push({ type: 'maintenant', heure });
        repereAjoute = true;
      }
      lignes.push({ type: 'rdv', rdv: r, passe: r.heure <= heure });
    }
    if (!repereAjoute && lignes.length) lignes.push({ type: 'maintenant', heure });
    return lignes;
  });

  /** Résumé de la journée en une phrase. */
  resume = computed(() => {
    const actifs = this.duJour().filter(r => r.statut !== 'annule');
    const n = actifs.length;
    if (n === 0) return 'Aucun rendez-vous prévu aujourd’hui.';
    const aConfirmer = actifs.filter(r => r.statut === 'en_attente').length;
    const base = `${n} rendez-vous prévu${n > 1 ? 's' : ''} aujourd’hui`;
    return aConfirmer ? `${base}, dont ${aConfirmer} à confirmer.` : `${base}.`;
  });

  /** Ce qui demande une action de l'accueil. */
  aTraiter = computed(() => {
    const now = maintenantCle();
    return {
      aConfirmer: this.rdvs().filter(r => r.statut === 'en_attente' && `${r.date} ${r.heure}` >= now).length,
      aCloturer: this.rdvs().filter(r => r.statut === 'confirme' && `${r.date} ${r.heure}` <= now).length,
    };
  });

  /** Prochains rendez-vous actifs après aujourd'hui, groupés par jour (5 au maximum). */
  prochainsJours = computed(() => {
    const prochains = this.rdvs()
      .filter(r => r.date > this.aujourdhui && (r.statut === 'en_attente' || r.statut === 'confirme'))
      .sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure))
      .slice(0, 5);
    const jours: { date: string; rdvs: RendezVous[] }[] = [];
    for (const r of prochains) {
      const dernier = jours.at(-1);
      if (dernier?.date === r.date) dernier.rdvs.push(r);
      else jours.push({ date: r.date, rdvs: [r] });
    }
    return jours;
  });

  ngOnInit(): void {
    forkJoin({
      patients: this.patientService.getAll(),
      rdvs: this.rdvService.getAll(),
      medecins: this.rdvService.getMedecins(),
    }).subscribe({
      next: ({ patients, rdvs, medecins }) => {
        this.patients.set(new Map(patients.map(p => [p.id, p])));
        this.medecins.set(new Map(medecins.map(m => [m.id, m])));
        this.rdvs.set(rdvs);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Le serveur ne répond pas. Lancez « npm run api » dans un terminal, puis rechargez la page.');
        this.chargement.set(false);
      },
    });
  }

  rechercher(q: string): void {
    this.router.navigate(['/patients'], { queryParams: q.trim() ? { q: q.trim() } : {} });
  }

  nomPatient(id: number): string {
    return this.patients().get(id)?.nom ?? `Patient n° ${id}`;
  }

  nomMedecin(id: number): string {
    return this.medecins().get(id)?.nom ?? `Médecin n° ${id}`;
  }
}
