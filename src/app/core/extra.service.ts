import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Extra, ExtraKind } from './models';

export interface ExtraPayload {
  name: string;
  price: number;
  kind: ExtraKind;
  active?: boolean;
  soldOut?: boolean;
}

interface ApiExtra extends Omit<Extra, 'id'> {
  _id: string;
  id?: string;
}

interface ExtraListResponse {
  count: number;
  items: ApiExtra[];
}

interface ExtraResponse {
  extra: ApiExtra;
  message: string;
}

function toExtra(item: ApiExtra): Extra {
  const { _id, ...rest } = item;
  return { ...rest, id: item.id ?? _id };
}

@Injectable({ providedIn: 'root' })
export class ExtraService {
  private readonly http = inject(HttpClient);

  listAdmin() {
    return this.http
      .get<ExtraListResponse>(`${environment.apiUrl}/extras/admin`)
      .pipe(map((response) => response.items.map(toExtra)));
  }

  create(payload: ExtraPayload) {
    return this.http.post<ExtraResponse>(`${environment.apiUrl}/extras`, payload);
  }

  update(id: string, payload: Partial<ExtraPayload>) {
    return this.http.put<ExtraResponse>(`${environment.apiUrl}/extras/${id}`, payload);
  }
}
