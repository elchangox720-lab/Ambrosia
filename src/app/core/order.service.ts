import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { OrderPayload, Receipt } from './models';

interface OrderResponse {
  ok: boolean;
  id: string;
  subtotal: number;
  deliveryFee: number;
  total: number;
  whatsappSent: boolean;
  whatsappFallback?: boolean;
  duplicate?: boolean;
  whatsappMessageId?: string;
  whatsappMode?: 'template' | 'text' | 'redirect';
  whatsappMessage?: string;
  delivery?: {
    deliveryType: 'domicilio' | 'recoger';
    neighborhood: string;
    deliveryFee: number;
    estimatedMin: number;
    estimatedMax: number;
    estimatedLabel: string;
    scheduledFor: string | null;
    pickupCode: string;
    qrUrl: string;
  };
  receipt?: Receipt;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly http = inject(HttpClient);

  create(payload: OrderPayload): Observable<OrderResponse> {
    return this.http.post<OrderResponse>(`${environment.apiUrl}/orders`, payload);
  }
}
