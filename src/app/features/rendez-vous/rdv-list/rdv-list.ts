import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Medecin, Patient, RendezVous } from '../../../core/models/models';
import { RendezVousService } from '../rendez-vous-service';
import { PatientService } from '../../patients/patient-service';
import { dateCourte, maintenantCle } from '../date-utils';
import { BarreNav } from '../barre-nav/barre-nav';

type StatutRdv = RendezVous['statut'];
type ColonneTri = 'date' | 'patient' | 'medecin' | 'statut';

/** Libellé et couleurs de chaque statut (texte + pastille). */
export const STATUTS: Record<StatutRdv, { libelle: string; classe: string; point: string }> = {
  en_attente: { libelle: 'En attente', classe: 'text-attente', point: 'bg-attente' },
  confirme: { libelle: 'Confirmé', classe: 'text-bleu-fonce', point: 'bg-bleu' },
  annule: { libelle: 'Annulé', classe: 'text-annule', point: 'bg-annule' },
  termine: { libelle: 'Terminé', classe: 'text-slate-500', point: 'bg-slate-400' },
};

@Component({
  selector: 'app-rdv-list',
  imports: [RouterLink, BarreNav],
  templateUrl: './rdv-list.html',
})
export class RdvList implements OnInit {
  private rdvService = inject(RendezVousService);
  private patientService = inject(PatientService);
  private route = inject(ActivatedRoute);

  readonly dateCourte = dateCourte;

  readonly statuts = STATUTS;
  readonly listeStatuts = Object.keys(STATUTS) as StatutRdv[];

  rdvs = signal<RendezVous[]>([]);
  patients = signal<Map<number, Patient>>(new Map());
  medecins = signal<Map<number, Medecin>>(new Map());
  filtreStatut = signal<StatutRdv | ''>('');
  filtreDate = signal('');
  chargement = signal(true);
  erreur = signal('');

  tri = signal<{ colonne: ColonneTri; sens: 1 | -1 }>({ colonne: 'date', sens: 1 });

  rdvsFiltres = computed(() => {
    const statut = this.filtreStatut();
    const date = this.filtreDate();
    const { colonne, sens } = this.tri();
    const parDate = (a: RendezVous, b: RendezVous) => (a.date + a.heure).localeCompare(b.date + b.heure);
    const comparer: Record<ColonneTri, (a: RendezVous, b: RendezVous) => number> = {
      date: parDate,
      patient: (a, b) => this.nomPatient(a.patientId).localeCompare(this.nomPatient(b.patientId), 'fr'),
      medecin: (a, b) => this.nomMedecin(a.medecinId).localeCompare(this.nomMedecin(b.medecinId), 'fr'),
      // Ordre du cycle de vie : en attente, confirmé, annulé, terminé
      statut: (a, b) => this.listeStatuts.indexOf(a.statut) - this.listeStatuts.indexOf(b.statut),
    };
    return this.rdvs()
      .filter(r => (!statut || r.statut === statut) && (!date || r.date === date))
      // À égalité, on garde l'ordre chronologique
      .sort((a, b) => sens * comparer[colonne](a, b) || parDate(a, b));
  });

  /** Clic sur un en-tête : trie par cette colonne, ou inverse le sens si elle est déjà active. */
  trier(colonne: ColonneTri): void {
    this.tri.update(t => ({ colonne, sens: t.colonne === colonne ? (-t.sens as 1 | -1) : 1 }));
  }

  fleche(colonne: ColonneTri): string {
    const t = this.tri();
    return t.colonne !== colonne ? '↕' : t.sens === 1 ? '▲' : '▼';
  }

  ariaSort(colonne: ColonneTri): 'ascending' | 'descending' | 'none' {
    const t = this.tri();
    return t.colonne !== colonne ? 'none' : t.sens === 1 ? 'ascending' : 'descending';
  }

  private nomMedecin(id: number): string {
    return this.medecins().get(id)?.nom ?? `Médecin #${id}`;
  }

  compteurs = computed(() => {
    const c: Record<StatutRdv, number> = { en_attente: 0, confirme: 0, annule: 0, termine: 0 };
    for (const r of this.rdvs()) c[r.statut]++;
    return c;
  });

  ngOnInit(): void {
    // Filtre initial depuis l'URL (?statut=en_attente), utilisé par la page d'accueil
    const statut = this.route.snapshot.queryParamMap.get('statut');
    if (statut && statut in STATUTS) this.filtreStatut.set(statut as StatutRdv);
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    forkJoin({
      rdvs: this.rdvService.getAll(),
      patients: this.patientService.getAll(),
      medecins: this.rdvService.getMedecins(),
    }).subscribe({
      next: ({ rdvs, patients, medecins }) => {
        this.rdvs.set(rdvs);
        this.patients.set(new Map(patients.map(p => [p.id, p])));
        this.medecins.set(new Map(medecins.map(m => [m.id, m])));
        this.erreur.set('');
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de contacter le serveur. Lancez "npm run api" dans un autre terminal.');
        this.chargement.set(false);
      },
    });
  }

  nomPatient(id: number): string {
    return this.patients().get(id)?.nom ?? `Patient #${id}`;
  }

  medecin(id: number): Medecin | undefined {
    return this.medecins().get(id);
  }

  /** Un rendez-vous ne peut être terminé que s'il est confirmé et que son heure est arrivée. */
  peutTerminer(r: RendezVous): boolean {
    return r.statut === 'confirme' && `${r.date} ${r.heure}` <= maintenantCle();
  }

  setFiltreStatut(valeur: string): void {
    this.filtreStatut.set(valeur as StatutRdv | '');
  }

  changerStatut(rdv: RendezVous, statut: StatutRdv): void {
    if (statut === 'annule' && !confirm('Annuler ce rendez-vous ?')) return;
    this.rdvService.changerStatut(rdv.id, statut).subscribe({
      next: maj => this.rdvs.update(liste => liste.map(r => (r.id === rdv.id ? { ...r, statut: maj.statut } : r))),
      error: () => this.erreur.set('La mise à jour du statut a échoué.'),
    });
  }

  supprimer(rdv: RendezVous): void {
    if (!confirm('Supprimer définitivement ce rendez-vous ?')) return;
    this.rdvService.delete(rdv.id).subscribe({
      next: () => this.rdvs.update(liste => liste.filter(r => r.id !== rdv.id)),
      error: () => this.erreur.set('La suppression a échoué.'),
    });
  }

  reinitialiserFiltres(): void {
    this.filtreStatut.set('');
    this.filtreDate.set('');
  }
}
