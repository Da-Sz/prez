import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-history',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="route-stub">
      <h1>Session history</h1>
      <p>Route stub — per-participant statistics are a Phase 2 feature.</p>
    </section>
  `,
})
export class HistoryComponent {}
