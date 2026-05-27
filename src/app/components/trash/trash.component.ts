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
      map(records => records.reduce((sum, r) => sum + this.getDiscountedAmount(r), 0))
    );
  }

  getDiscountApplied(record: Record): number {
    const amount = Number(record.amount ?? 0);
    const discount = Number(record.discount ?? 0);
    const type = record.discountType ?? 'Amount';

    if (type === 'Percentage (%)') {
      return (amount * discount) / 100;
    }

    return discount;
  }

  getDiscountedAmount(record: Record): number {
    if (record.discountedAmount !== null && record.discountedAmount !== undefined) {
      return record.discountedAmount;
    }

    return Math.max(0, Number(record.amount ?? 0) - this.getDiscountApplied(record));
  }
}
