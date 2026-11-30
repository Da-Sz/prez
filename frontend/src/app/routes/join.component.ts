import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-join',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="route-stub">
      <h1>Join a session</h1>
      <p>Route stub — nickname join and the audience page arrive in I-16.</p>
    </section>
  `,
})
export class JoinComponent {}
