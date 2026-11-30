import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="route-stub">
      <h1>Editor</h1>
      <p>Route stub — the blank-canvas editor shell arrives in I-11.</p>
    </section>
  `,
})
export class EditorComponent {}
