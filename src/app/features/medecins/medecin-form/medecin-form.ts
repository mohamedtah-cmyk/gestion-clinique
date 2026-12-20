import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MedecinService } from '../../../core/services/medecin';

@Component({
  selector: 'app-medecin-form',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './medecin-form.html',
  styleUrl: './medecin-form.scss',
})
export class MedecinForm implements OnInit {
  private fb = inject(FormBuilder);
  private service = inject(MedecinService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  id: number | null = null;
  erreur = signal('');

  form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.minLength(3)]],
    specialite: ['', Validators.required],
    telephone: ['', [Validators.required, Validators.pattern(/^[0-9]{8}$/)]],
    horaireDebut: ['09:00', Validators.required],
    horaireFin: ['17:00', Validators.required],
  });

  ngOnInit(): void {
    const param = this.route.snapshot.paramMap.get('id');
    if (param) {
      this.id = Number(param);
      this.service.getById(this.id).subscribe((m) =>
        this.form.patchValue({
          nom: m.nom,
          specialite: m.specialite,
          telephone: m.telephone,
          horaireDebut: m.horaireDebut ?? '09:00',
          horaireFin: m.horaireFin ?? '17:00',
        })
      );
    }
  }

  onSubmit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    if (v.horaireDebut >= v.horaireFin) {
      this.erreur.set("L'heure de début doit être avant l'heure de fin");
      return;
    }
    const retour = () => this.router.navigate(['/medecins']);
    const echec = () => this.erreur.set("Erreur lors de l'enregistrement");

    if (this.id) {
      this.service.update(this.id, v).subscribe({ next: retour, error: echec });
    } else {
      this.service.create({ ...v, userId: 0 }).subscribe({ next: retour, error: echec });
    }
  }
}