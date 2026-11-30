import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="max-w-2xl rounded-m3 border border-outline-variant bg-surface-container-low p-6 text-on-surface"
    >
      <h1 class="mb-2 text-2xl">Editor</h1>
      <p class="text-on-surface-variant">
        Route stub — the blank-canvas editor shell arrives in I-11.
      </p>
    </section>
  `,
})
export class EditorComponent {}
