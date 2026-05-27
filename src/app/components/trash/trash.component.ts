import { Component } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { RecordService } from '../../services/record.service';
import { Record } from '../../models/record';

@Component({
  selector: 'app-trash',
  templateUrl: './trash.component.html',
  styleUrls: ['./trash.component.css']
})
export class TrashComponent {
  deleted$!: Observable<Record[]>;
  total$!: Observable<number>;

  constructor(private svc: RecordService) {
    this.deleted$ = this.svc.deletedRecords$;
    this.total$ = this.deleted$.pipe(
      map(records => records.reduce((sum, r) => sum + r.amount, 0))
    );
  }
}
