import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-join',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="max-w-2xl rounded-m3 border border-outline-variant bg-surface-container-low p-6 text-on-surface"
    >
      <h1 class="mb-2 text-2xl">Join a session</h1>
      <p class="text-on-surface-variant">
        Route stub — nickname join and the audience page arrive in I-16.
      </p>
    </section>
  `,
})
export class JoinComponent {}
