import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-library',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="route-stub">
      <h1>Deck library</h1>
      <p>Route stub — the private deck library arrives in I-09.</p>
    </section>
  `,
})
export class LibraryComponent {}
