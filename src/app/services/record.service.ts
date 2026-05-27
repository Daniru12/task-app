import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { map, switchMap, tap } from 'rxjs/operators';
import { Record } from '../models/record';

@Injectable({ providedIn: 'root' })
export class RecordService {
  private apiUrl = 'http://localhost:3000/records';
  private deletedApiUrl = 'http://localhost:3000/deletedRecords';
  records$ = new BehaviorSubject<Record[]>([]);
  deletedRecords$ = new BehaviorSubject<Record[]>([]);
  editing$ = new BehaviorSubject<Record | null>(null);

  constructor(private http: HttpClient) {
    this.loadAll();
    this.loadDeleted();
  }

  private loadAll(): void {
    this.http.get<Record[]>(this.apiUrl).subscribe(data => {
      this.records$.next(this.sortRecords(data));
    });
  }

  private loadDeleted(): void {
    this.http.get<Record[]>(this.deletedApiUrl).subscribe(data => {
      this.deletedRecords$.next(data);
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

  updateRecord(id: number, data: Omit<Record, 'id'>): Observable<Record> {
    return this.http.put<Record>(`${this.apiUrl}/${id}`, data).pipe(
      tap(updated => {
        const next = this.sortRecords(
          this.records$.value.map(record => record.id === id ? updated : record)
        );
        this.records$.next(next);
      })
    );
  }

  removeRecord(record: Record): Observable<void> {
    const deleted = {
      ...record,
      isDeleted: true,
      deletedAt: new Date().toISOString()
    };

    return this.http.post<Record>(this.deletedApiUrl, deleted).pipe(
      switchMap(() => this.http.delete<void>(`${this.apiUrl}/${record.id}`)),
      tap(() => {
        const next = this.sortRecords(this.records$.value.filter(r => r.id !== record.id));
        this.records$.next(next);
        this.deletedRecords$.next([deleted, ...this.deletedRecords$.value]);
      })
    );
  }

  private sortRecords(records: Record[]): Record[] {
    return [...records].sort((a, b) => b.amount - a.amount);
  }

  setEditingRecord(record: Record): void {
    this.editing$.next(record);
  }

  clearEditingRecord(): void {
    this.editing$.next(null);
  }
}