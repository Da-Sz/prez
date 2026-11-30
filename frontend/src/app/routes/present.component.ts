import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-present',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './present.component.html',
})
export class PresentComponent {}
