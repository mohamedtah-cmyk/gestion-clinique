import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MedecinService } from '../../../core/services/medecin';
import { Medecin } from '../../../core/models/models';

@Component({
  selector: 'app-medecin-list',
  imports: [RouterLink],
  templateUrl: './medecin-list.html',
  styleUrl: './medecin-list.scss',
})
export class MedecinList implements OnInit {
  private service = inject(MedecinService);

  medecins = signal<Medecin[]>([]);
  recherche = signal('');
  specialite = signal('');

  specialites = computed(() =>
    [...new Set(this.medecins().map((m) => m.specialite))].sort()
  );

  filtres = computed(() => {
    const terme = this.recherche().toLowerCase().trim();
    const spec = this.specialite();
    return this.medecins().filter(
      (m) =>
        m.nom.toLowerCase().includes(terme) && (!spec || m.specialite === spec)
    );
  });

  ngOnInit(): void {
    this.charger();
  }

  charger(): void {
    this.service.getAll().subscribe((data) => this.medecins.set(data));
  }

  supprimer(m: Medecin): void {
    if (confirm(`Supprimer ${m.nom} ?`)) {
      this.service.delete(m.id).subscribe(() => this.charger());
    }
  }
}
