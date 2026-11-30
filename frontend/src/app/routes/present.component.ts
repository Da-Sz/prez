import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-present',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="route-stub">
      <h1>Presenter stage</h1>
      <p>Route stub — the fullscreen presenter stage arrives in I-17.</p>
    </section>
  `,
})
export class PresentComponent {}
