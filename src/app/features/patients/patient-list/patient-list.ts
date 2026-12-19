import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Patient } from '../../../core/models/models';
import { PatientService } from '../patient-service';
import { RendezVousService } from '../../rendez-vous/rendez-vous-service';
import { calculerAge } from '../../rendez-vous/date-utils';
import { BarreNav } from '../../rendez-vous/barre-nav/barre-nav';
import { aUneAllergie } from '../patient-utils';

type ColonneTri = 'nom' | 'age' | 'telephone' | 'rdv';

@Component({
  selector: 'app-patient-list',
  imports: [RouterLink, BarreNav],
  templateUrl: './patient-list.html',
})
export class PatientList implements OnInit {
  private patientService = inject(PatientService);
  private rdvService = inject(RendezVousService);
  private route = inject(ActivatedRoute);

  readonly aUneAllergie = aUneAllergie;

  patients = signal<Patient[]>([]);
  nbRdvParPatient = signal<Record<number, number>>({});
  recherche = signal('');
  chargement = signal(true);
  erreur = signal('');

  tri = signal<{ colonne: ColonneTri; sens: 1 | -1 }>({ colonne: 'nom', sens: 1 });

  patientsFiltres = computed(() => {
    const q = this.recherche().trim().toLowerCase();
    const liste = q
      ? this.patients().filter(p => p.nom.toLowerCase().includes(q) || p.telephone.includes(q))
      : [...this.patients()];
    const { colonne, sens } = this.tri();
    const nb = this.nbRdvParPatient();
    const comparer: Record<ColonneTri, (a: Patient, b: Patient) => number> = {
      nom: (a, b) => a.nom.localeCompare(b.nom, 'fr'),
      // Âge croissant = date de naissance décroissante
      age: (a, b) => b.dateNaissance.localeCompare(a.dateNaissance),
      telephone: (a, b) => a.telephone.localeCompare(b.telephone),
      rdv: (a, b) => (nb[a.id] ?? 0) - (nb[b.id] ?? 0),
    };
    return liste.sort((a, b) => sens * comparer[colonne](a, b) || a.nom.localeCompare(b.nom, 'fr'));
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

  ngOnInit(): void {
    // Recherche initiale depuis l'URL (?q=...), utilisée par la page d'accueil
    this.recherche.set(this.route.snapshot.queryParamMap.get('q') ?? '');
    this.charger();
  }

  charger(): void {
    this.chargement.set(true);
    forkJoin({
      patients: this.patientService.getAll(),
      rdvs: this.rdvService.getAll(),
    }).subscribe({
      next: ({ patients, rdvs }) => {
        const compte: Record<number, number> = {};
        for (const r of rdvs) compte[r.patientId] = (compte[r.patientId] ?? 0) + 1;
        this.patients.set(patients);
        this.nbRdvParPatient.set(compte);
        this.erreur.set('');
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Impossible de contacter le serveur. Lancez "npm run api" dans un autre terminal.');
        this.chargement.set(false);
      },
    });
  }

  readonly age = calculerAge;

  supprimer(p: Patient): void {
    // Vérification côté serveur au moment du clic (le compteur affiché peut être périmé).
    this.rdvService.getByPatient(p.id).subscribe({
      next: rdvs => {
        if (rdvs.length > 0) {
          alert(`Impossible de supprimer ${p.nom} : ce patient a ${rdvs.length} rendez-vous. Supprimez-les d'abord.`);
          this.charger();
          return;
        }
        if (!confirm(`Supprimer le patient ${p.nom} ?`)) return;
        this.patientService.delete(p.id).subscribe({
          next: () => this.charger(),
          error: () => this.erreur.set('La suppression a échoué.'),
        });
      },
      error: () => this.erreur.set('Impossible de vérifier les rendez-vous du patient.'),
    });
  }
}
