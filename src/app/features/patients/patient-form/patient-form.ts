import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Patient } from '../../../core/models/models';
import { PatientService } from '../patient-service';
import { dateLocale } from '../../rendez-vous/date-utils';
import { BarreNav } from '../../rendez-vous/barre-nav/barre-nav';

@Component({
  selector: 'app-patient-form',
  imports: [ReactiveFormsModule, RouterLink, BarreNav],
  templateUrl: './patient-form.html',
})
export class PatientForm implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private patientService = inject(PatientService);

  readonly groupesSanguins = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
  readonly aujourdhui = dateLocale(new Date());

  patientId: number | null = null;
  private userId = 0; // 0 = pas encore de compte utilisateur lié
  envoi = signal(false);
  erreur = signal('');

  form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.minLength(3)]],
    dateNaissance: ['', Validators.required],
    telephone: ['', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
    groupeSanguin: [''],
    allergies: [''],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.patientId = Number(id);
      this.patientService.getById(this.patientId).subscribe({
        next: p => {
          this.userId = p.userId;
          this.form.patchValue({
            nom: p.nom,
            dateNaissance: p.dateNaissance,
            telephone: p.telephone,
            groupeSanguin: p.groupeSanguin ?? '',
            allergies: p.allergies ?? '',
          });
        },
        error: () => this.erreur.set('Patient introuvable.'),
      });
    }
  }

  invalide(champ: 'nom' | 'dateNaissance' | 'telephone'): boolean {
    const c = this.form.controls[champ];
    return c.invalid && (c.touched || c.dirty);
  }

  enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const donnees: Omit<Patient, 'id'> = {
      userId: this.userId,
      nom: v.nom.trim(),
      dateNaissance: v.dateNaissance,
      telephone: v.telephone,
      ...(v.groupeSanguin ? { groupeSanguin: v.groupeSanguin } : {}),
      ...(v.allergies.trim() ? { allergies: v.allergies.trim() } : {}),
    };

    this.envoi.set(true);
    const requete = this.patientId
      ? this.patientService.update({ id: this.patientId, ...donnees })
      : this.patientService.add(donnees);

    requete.subscribe({
      next: () => this.router.navigate(['/patients']),
      error: () => {
        this.erreur.set("L'enregistrement a échoué. Vérifiez que json-server est lancé.");
        this.envoi.set(false);
      },
    });
  }
}
