import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { Record } from '../models/record';

@Injectable({ providedIn: 'root' })
export class RecordService {
  private apiUrl = 'http://localhost:3000/records';
  records$ = new BehaviorSubject<Record[]>([]);
  deletedRecords$ = new BehaviorSubject<Record[]>([]);

  constructor(private http: HttpClient) {
    this.loadAll();
  }

  private loadAll(): void {
    this.http.get<Record[]>(this.apiUrl).subscribe(data => {
      this.records$.next(this.sortRecords(data));
    });
  }

  isEmailTaken(email: string, excludeId?: number): Observable<boolean> {
    return this.http.get<Record[]>(`${this.apiUrl}?email=${email}`).pipe(
      map(results => results.some(r => r.id !== excludeId))
    );
  }

  addRecord(data: Omit<Record, 'id'>): Observable<Record> {
    return this.http.post<Record>(this.apiUrl, data).pipe(
      tap(record => {
        const next = this.sortRecords([...this.records$.value, record]);
        this.records$.next(next);
      })
    );
  }

  removeRecord(record: Record): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${record.id}`).pipe(
      tap(() => {
        const next = this.sortRecords(this.records$.value.filter(r => r.id !== record.id));
        this.records$.next(next);

        const deleted = {
          ...record,
          isDeleted: true,
          deletedAt: new Date().toISOString()
        };
        this.deletedRecords$.next([deleted, ...this.deletedRecords$.value]);
      })
    );
  }

  private sortRecords(records: Record[]): Record[] {
    return [...records].sort((a, b) => b.amount - a.amount);
  }
}