import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Medecin, Patient, RendezVous } from '../../../core/models/models';
import { PatientService } from '../patient-service';
import { RendezVousService } from '../../rendez-vous/rendez-vous-service';
import { STATUTS } from '../../rendez-vous/rdv-list/rdv-list';
import { calculerAge, dateCourte, dateNaissance, maintenantCle } from '../../rendez-vous/date-utils';
import { BarreNav } from '../../rendez-vous/barre-nav/barre-nav';
import { aUneAllergie } from '../patient-utils';

@Component({
  selector: 'app-patient-detail',
  imports: [RouterLink, BarreNav],
  templateUrl: './patient-detail.html',
})
export class PatientDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private patientService = inject(PatientService);
  private rdvService = inject(RendezVousService);

  readonly statuts = STATUTS;
  readonly age = calculerAge;
  readonly dateCourte = dateCourte;
  readonly dateNaissance = dateNaissance;
  readonly aUneAllergie = aUneAllergie;

  patient = signal<Patient | null>(null);
  rdvs = signal<RendezVous[]>([]);
  medecins = signal<Map<number, Medecin>>(new Map());
  chargement = signal(true);
  erreur = signal('');

  /** À venir : date future et rendez-vous encore actif (en attente ou confirmé), du plus proche au plus lointain. */
  aVenir = computed(() => {
    const now = maintenantCle();
    return this.rdvs()
      .filter(r => this.cle(r) >= now && (r.statut === 'en_attente' || r.statut === 'confirme'))
      .sort((a, b) => this.cle(a).localeCompare(this.cle(b)));
  });

  /** Historique : tout le reste (passés, annulés, terminés), du plus récent au plus ancien. */
  historique = computed(() => {
    const futurs = new Set(this.aVenir().map(r => r.id));
    return this.rdvs()
      .filter(r => !futurs.has(r.id))
      .sort((a, b) => this.cle(b).localeCompare(this.cle(a)));
  });

  compteurs = computed(() => {
    const liste = this.rdvs();
    return {
      total: liste.length,
      aVenir: this.aVenir().length,
      termines: liste.filter(r => r.statut === 'termine').length,
      annules: liste.filter(r => r.statut === 'annule').length,
    };
  });

  /** Bilan des rendez-vous en une phrase. */
  resume = computed(() => {
    const c = this.compteurs();
    if (c.total === 0) return 'Aucun rendez-vous pour ce patient.';
    const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? 's' : ''}`;
    const now = maintenantCle();
    const aCloturer = this.rdvs().filter(r => r.statut === 'confirme' && `${r.date} ${r.heure}` < now).length;
    const details = [
      c.aVenir ? `${c.aVenir} à venir` : '',
      aCloturer ? `${aCloturer} à clôturer` : '',
      c.termines ? pluriel(c.termines, 'terminé') : '',
      c.annules ? pluriel(c.annules, 'annulé') : '',
    ].filter(Boolean);
    return `${c.total} rendez-vous au total${details.length ? ' : ' + details.join(', ') : ''}.`;
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    forkJoin({
      patient: this.patientService.getById(id),
      rdvs: this.rdvService.getByPatient(id),
      medecins: this.rdvService.getMedecins(),
    }).subscribe({
      next: ({ patient, rdvs, medecins }) => {
        this.patient.set(patient);
        this.rdvs.set(rdvs);
        this.medecins.set(new Map(medecins.map(m => [m.id, m])));
        this.chargement.set(false);
      },
      error: err => {
        this.erreur.set(
          err?.status === 404
            ? 'Patient introuvable.'
            : 'Impossible de contacter le serveur. Lancez "npm run api" dans un autre terminal.'
        );
        this.chargement.set(false);
      },
    });
  }

  medecin(id: number): Medecin | undefined {
    return this.medecins().get(id);
  }

  private cle(r: RendezVous): string {
    return `${r.date} ${r.heure}`;
  }
}
