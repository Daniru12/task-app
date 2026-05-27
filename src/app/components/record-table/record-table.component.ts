import { Component, OnInit } from '@angular/core';
import { FormControl } from '@angular/forms';
import { combineLatest, Observable } from 'rxjs';
import { map, startWith } from 'rxjs/operators';
import { RecordService } from '../../services/record.service';
import { Record } from '../../models/record';

@Component({
  selector: 'app-record-table',
  templateUrl: './record-table.component.html'
})
export class RecordTableComponent implements OnInit {
  records$!: Observable<Record[]>;
  total$!: Observable<number>;
  search = new FormControl('');

  constructor(private svc: RecordService) {}

  ngOnInit(): void {
    const search$ = this.search.valueChanges.pipe(startWith(this.search.value ?? ''));

    this.records$ = combineLatest([
      this.svc.records$,
      search$
    ]).pipe(
      map(([records, search]) => {
        const term = String(search ?? '').trim().toLowerCase();

        return records.filter(record => {
          if (term) {
            const haystack = `${record.name} ${record.email} ${record.phone} ${record.countryDialCode} ${record.countryCode}`.toLowerCase();
            if (!haystack.includes(term)) return false;
          }
          return true;
        });
      })
    );

    this.total$ = this.records$.pipe(
      map(records => records.reduce((sum, r) => sum + r.amount, 0))
    );
  }

  remove(record: Record): void {
    const confirmed = window.confirm('Are you sure you want to delete this record?');
    if (!confirmed) return;

    this.svc.removeRecord(record).subscribe({
      error: () => {}
    });
  }
}