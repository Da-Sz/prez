import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="route-stub">
      <h1>Sign in</h1>
      <p>Route stub — presenter auth and the sign-in screen arrive in I-09.</p>
    </section>
  `,
})
export class LoginComponent {}
