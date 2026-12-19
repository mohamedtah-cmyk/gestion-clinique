import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Medecin, Patient, RendezVous } from '../../../core/models/models';
import { RendezVousService } from '../rendez-vous-service';
import { PatientService } from '../../patients/patient-service';
import { STATUTS } from '../rdv-list/rdv-list';
import { dateLocale, heureLocale } from '../date-utils';

type StatutRdv = RendezVous['statut'];
type ValeursForm = Omit<RendezVous, 'id'>;

/** Créneau affiché dans le formulaire (type local à l'écran, pas un modèle partagé). */
interface Creneau {
  heure: string;
  etat: 'libre' | 'passe' | 'medecin' | 'patient';
}

const PAS_CRENEAU = 15; // minutes
const enMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const enHeure = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
import { BarreNav } from '../barre-nav/barre-nav';

@Component({
  selector: 'app-rdv-form',
  imports: [ReactiveFormsModule, RouterLink, BarreNav],
  templateUrl: './rdv-form.html',
})
export class RdvForm implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private rdvService = inject(RendezVousService);
  private patientService = inject(PatientService);

  readonly statuts = STATUTS;
  readonly listeStatuts = Object.keys(STATUTS) as StatutRdv[];
  readonly aujourdhui = dateLocale(new Date());

  rdvId: number | null = null;
  /** Date/heure d'origine en modification : on ne bloque que si on les déplace. */
  private dateHeureOrigine = '';
  patients = signal<Patient[]>([]);
  medecins = signal<Medecin[]>([]);
  private tousLesRdvs = signal<RendezVous[]>([]);
  envoi = signal(false);
  erreur = signal('');

  form = this.fb.nonNullable.group({
    patientId: [0, Validators.min(1)],
    medecinId: [0, Validators.min(1)],
    date: ['', Validators.required],
    heure: ['', Validators.required],
    motif: ['', [Validators.required, Validators.minLength(3)]],
    statut: ['en_attente' as StatutRdv],
  });

  /** Valeurs du formulaire sous forme de signal (pour recalculer les créneaux). */
  private valeurs = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });

  /**
   * Créneaux de 15 min dans les horaires du médecin choisi, pour la date choisie.
   * Vide si le médecin n'a pas d'horaires renseignés ou si la date n'est pas choisie.
   */
  creneaux = computed<Creneau[]>(() => {
    const v = this.valeurs();
    const m = this.medecins().find(x => x.id === Number(v.medecinId));
    if (!m?.horaireDebut || !m?.horaireFin || !v.date) return [];

    const actifsDuJour = this.tousLesRdvs().filter(
      r => r.id !== this.rdvId && r.statut !== 'annule' && r.date === v.date
    );
    const prisMedecin = new Set(actifsDuJour.filter(r => r.medecinId === m.id).map(r => r.heure));
    const prisPatient = new Set(actifsDuJour.filter(r => r.patientId === Number(v.patientId)).map(r => r.heure));
    const maintenant = new Date();
    const aujourdhui = dateLocale(maintenant);
    const heureActuelle = heureLocale(maintenant);

    const liste: Creneau[] = [];
    for (let min = enMinutes(m.horaireDebut); min < enMinutes(m.horaireFin); min += PAS_CRENEAU) {
      const heure = enHeure(min);
      const origine = `${v.date} ${heure}` === this.dateHeureOrigine;
      let etat: Creneau['etat'] = 'libre';
      if (!origine && (v.date < aujourdhui || (v.date === aujourdhui && heure <= heureActuelle))) etat = 'passe';
      else if (prisMedecin.has(heure)) etat = 'medecin';
      else if (prisPatient.has(heure)) etat = 'patient';
      liste.push({ heure, etat });
    }
    return liste;
  });

  nbCreneauxLibres = computed(() => this.creneaux().filter(c => c.etat === 'libre').length);

  /** Heure actuellement choisie dans le formulaire. */
  valeursHeure = computed(() => this.valeurs().heure);

  /** Créneaux répartis entre matin et après-midi (vides retirés). */
  demiJournees = computed(() =>
    [
      { libelle: 'Matin', creneaux: this.creneaux().filter(c => c.heure < '12:00') },
      { libelle: 'Après-midi', creneaux: this.creneaux().filter(c => c.heure >= '12:00') },
    ].filter(d => d.creneaux.length)
  );

  readonly infoCreneau: Record<Creneau['etat'], string> = {
    libre: 'Disponible',
    passe: 'Heure déjà passée',
    medecin: 'Le médecin a déjà un rendez-vous',
    patient: 'Le patient a déjà un rendez-vous à cette heure',
  };

  /** Classes Tailwind d'un créneau selon son état (et s'il est sélectionné). */
  classeCreneau(c: Creneau): string {
    if (c.etat === 'libre') {
      return this.valeurs().heure === c.heure
        ? 'bg-bleu text-white ring-bleu'
        : 'bg-white text-encre ring-trait hover:ring-bleu hover:text-bleu';
    }
    if (c.etat === 'passe') return 'cursor-not-allowed bg-papier text-slate-300 ring-transparent';
    return 'cursor-not-allowed bg-annule/5 text-annule/50 ring-transparent line-through';
  }

  choisirCreneau(c: Creneau): void {
    if (c.etat !== 'libre') return;
    this.form.controls.heure.setValue(c.heure);
    this.form.controls.heure.markAsDirty();
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    this.rdvId = id ? Number(id) : null;

    forkJoin({
      patients: this.patientService.getAll(),
      medecins: this.rdvService.getMedecins(),
      rdvs: this.rdvService.getAll(),
    }).subscribe({
      next: ({ patients, medecins, rdvs }) => {
        this.patients.set(patients);
        this.medecins.set(medecins);
        this.tousLesRdvs.set(rdvs);

        if (this.rdvId) {
          const rdv = rdvs.find(r => r.id === this.rdvId);
          if (rdv) {
            this.dateHeureOrigine = rdv.date + ' ' + rdv.heure;
            this.form.patchValue(rdv);
          } else {
            this.erreur.set('Rendez-vous introuvable.');
          }
        } else {
          // Pré-remplissage depuis la liste des patients (?patientId=...)
          const patientId = Number(this.route.snapshot.queryParamMap.get('patientId'));
          if (patientId) this.form.patchValue({ patientId });
        }
      },
      error: () => this.erreur.set('Impossible de contacter le serveur. Lancez "npm run api" dans un autre terminal.'),
    });
  }

  medecinSelectionne(): Medecin | undefined {
    const id = this.form.controls.medecinId.value;
    return this.medecins().find(m => m.id === id);
  }

  invalide(champ: 'patientId' | 'medecinId' | 'date' | 'heure' | 'motif'): boolean {
    const c = this.form.controls[champ];
    return c.invalid && (c.touched || c.dirty);
  }

  /** Règles métier : pas de date passée, dans les horaires du médecin, pas de doublon. */
  private verifier(v: ValeursForm): string | null {
    const maintenant = new Date();
    const deplace = v.date + ' ' + v.heure !== this.dateHeureOrigine;
    if (deplace && v.date < dateLocale(maintenant)) {
      return 'La date du rendez-vous ne peut pas être dans le passé.';
    }
    if (deplace && v.date === dateLocale(maintenant) && v.heure <= heureLocale(maintenant)) {
      return "L'heure du rendez-vous est déjà passée.";
    }
    const m = this.medecins().find(x => x.id === v.medecinId);
    if (m?.horaireDebut && v.heure < m.horaireDebut) {
      return `${m.nom} commence à ${m.horaireDebut}.`;
    }
    if (m?.horaireFin && v.heure >= m.horaireFin) {
      return `${m.nom} termine à ${m.horaireFin}.`;
    }
    const actif = (r: RendezVous) => r.id !== this.rdvId && r.statut !== 'annule' && r.date === v.date && r.heure === v.heure;
    if (this.tousLesRdvs().some(r => actif(r) && r.medecinId === v.medecinId)) {
      return 'Ce médecin a déjà un rendez-vous à cette date et cette heure.';
    }
    if (this.tousLesRdvs().some(r => actif(r) && r.patientId === v.patientId)) {
      return 'Ce patient a déjà un rendez-vous à cette date et cette heure.';
    }
    return null;
  }

  enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const probleme = this.verifier(v);
    if (probleme) {
      this.erreur.set(probleme);
      return;
    }

    const donnees: Omit<RendezVous, 'id'> = {
      patientId: Number(v.patientId),
      medecinId: Number(v.medecinId),
      date: v.date,
      heure: v.heure,
      motif: v.motif.trim(),
      statut: this.rdvId ? v.statut : 'en_attente',
    };

    this.envoi.set(true);
    this.erreur.set('');
    const requete = this.rdvId
      ? this.rdvService.update({ id: this.rdvId, ...donnees })
      : this.rdvService.add(donnees);

    requete.subscribe({
      next: () => this.router.navigate(['/rendez-vous']),
      error: () => {
        this.erreur.set("L'enregistrement a échoué. Vérifiez que json-server est lancé.");
        this.envoi.set(false);
      },
    });
  }
}
