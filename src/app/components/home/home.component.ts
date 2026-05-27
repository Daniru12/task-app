import { Component } from '@angular/core';
import { map } from 'rxjs/operators';
import { RecordService } from '../../services/record.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html'
})
export class HomeComponent {
  isEditing$ = this.svc.editing$.pipe(map(record => !!record));

  constructor(private svc: RecordService) {}
}