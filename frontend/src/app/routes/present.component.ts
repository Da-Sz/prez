import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-present',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="max-w-2xl rounded-m3 border border-outline-variant bg-surface-container-low p-6 text-on-surface"
    >
      <h1 class="mb-2 text-2xl">Presenter stage</h1>
      <p class="text-on-surface-variant">
        Route stub — the fullscreen presenter stage arrives in I-17.
      </p>
    </section>
  `,
})
export class PresentComponent {}
