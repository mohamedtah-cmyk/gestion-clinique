import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

/** Barre de navigation commune aux pages Patients et Rendez-vous. */
@Component({
  selector: 'app-barre-nav',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="sticky top-0 z-20 border-b border-trait bg-white/90 backdrop-blur">
      <div class="mx-auto flex h-16 max-w-6xl items-center gap-2 px-3 sm:gap-8 sm:px-4">
        <a routerLink="/" class="flex shrink-0 items-center gap-2.5 font-display text-lg font-semibold tracking-tight">
          <svg aria-hidden="true" viewBox="0 0 24 24" class="size-7 rounded-md bg-bleu p-1.5 text-white">
            <path fill="currentColor" d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" />
          </svg>
          <span class="hidden sm:inline">Clinique</span>
        </a>

        <nav class="flex gap-0.5 overflow-x-auto text-sm [scrollbar-width:none] sm:gap-1 sm:text-[15px]" aria-label="Navigation principale">
          @for (l of liens; track l.chemin) {
            <a [routerLink]="l.chemin" routerLinkActive="bg-bleu-pale text-bleu-fonce font-bold"
               [routerLinkActiveOptions]="{ exact: l.exact }" ariaCurrentWhenActive="page"
               class="rounded-md px-2 py-1.5 whitespace-nowrap sm:px-3 text-slate-600 hover:text-encre">{{ l.libelle }}</a>
          }
        </nav>

        <a routerLink="/rendez-vous/nouveau"
           class="ml-auto shrink-0 rounded-lg bg-bleu px-2.5 py-2 sm:px-3.5 text-sm font-bold text-white hover:bg-bleu-fonce">
          <span class="sm:hidden">+ RDV</span>
          <span class="hidden sm:inline">Nouveau rendez-vous</span>
        </a>
      </div>
    </header>
  `,
})
export class BarreNav {
  readonly liens = [
    { chemin: '/', libelle: 'Aujourd’hui', exact: true },
    { chemin: '/patients', libelle: 'Patients', exact: false },
    { chemin: '/rendez-vous', libelle: 'Rendez-vous', exact: false },
  ];
}
