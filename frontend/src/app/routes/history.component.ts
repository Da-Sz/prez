import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="max-w-2xl rounded-m3 border border-outline-variant bg-surface-container-low p-6 text-on-surface"
    >
      <h1 class="mb-2 text-2xl">Session history</h1>
      <p class="text-on-surface-variant">
        Route stub — per-participant statistics are a Phase 2 feature.
      </p>
    </section>
  `,
})
export class HistoryComponent {}
