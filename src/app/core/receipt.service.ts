import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Receipt, ReceiptSummary } from './models';

interface ReceiptResponse {
  receipt: Receipt;
}

interface ReceiptListResponse {
  receipts: ReceiptSummary[];
}

@Injectable({ providedIn: 'root' })
export class ReceiptService {
  private readonly http = inject(HttpClient);

  getByToken(token: string): Observable<Receipt> {
    return this.http
      .get<ReceiptResponse>(`${environment.apiUrl}/receipts/${encodeURIComponent(token)}`)
      .pipe(map((response) => response.receipt));
  }

  mine(): Observable<ReceiptSummary[]> {
    return this.http
      .get<ReceiptListResponse>(`${environment.apiUrl}/receipts`)
      .pipe(map((response) => response.receipts));
  }
}
