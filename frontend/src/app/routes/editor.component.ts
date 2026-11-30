import { ChangeDetectionStrategy, Component } from '@angular/core';

@Component({
  selector: 'app-editor',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './editor.component.html',
})
export class EditorComponent {}
