import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      class="max-w-2xl rounded-m3 border border-outline-variant bg-surface-container-low p-6 text-on-surface"
    >
      <h1 class="mb-2 text-2xl">Sign in</h1>
      <p class="text-on-surface-variant">
        Route stub — presenter auth and the sign-in screen arrive in I-09.
      </p>
    </section>
  `,
})
export class LoginComponent {}
