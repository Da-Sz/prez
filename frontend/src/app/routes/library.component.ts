import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-library',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="max-w-2xl rounded-m3 border border-outline-variant bg-surface-container-low p-6 text-on-surface"
    >
      <h1 class="mb-2 text-2xl">Deck library</h1>
      <p class="text-on-surface-variant">Route stub — the private deck library arrives in I-09.</p>
    </section>
  `,
})
export class LibraryComponent {}
