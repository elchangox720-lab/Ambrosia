import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  DeliveryConfig,
  DeliveryOrderSummary,
  DeliverySettings,
  DeliveryZone,
} from './models';

interface ZonesResponse {
  zones: DeliveryZone[];
}

interface AdminConfigResponse {
  settings: DeliverySettings;
  zones: DeliveryZone[];
  service: DeliveryConfig['service'];
}

interface SettingsResponse {
  settings: DeliverySettings;
  service: DeliveryConfig['service'];
  message: string;
}

interface ZoneResponse {
  zone: DeliveryZone;
  message: string;
}

interface OrdersResponse {
  count: number;
  orders: DeliveryOrderSummary[];
}

export type ZonePayload = Omit<DeliveryZone, 'id'>;

@Injectable({ providedIn: 'root' })
export class DeliveryService {
  private readonly http = inject(HttpClient);

  config(): Observable<DeliveryConfig> {
    return this.http.get<DeliveryConfig>(`${environment.apiUrl}/delivery/config`);
  }

  adminConfig(): Observable<AdminConfigResponse> {
    return this.http.get<AdminConfigResponse>(`${environment.apiUrl}/delivery/admin`);
  }

  saveSettings(payload: Partial<DeliverySettings>): Observable<SettingsResponse> {
    return this.http.put<SettingsResponse>(
      `${environment.apiUrl}/delivery/admin/settings`,
      payload,
    );
  }

  pause(ordersPaused: boolean, pauseMessage = ''): Observable<SettingsResponse> {
    return this.http.post<SettingsResponse>(`${environment.apiUrl}/delivery/admin/pause`, {
      ordersPaused,
      pauseMessage,
    });
  }

  increaseDelay(minutes = 10): Observable<SettingsResponse> {
    return this.http.post<SettingsResponse>(`${environment.apiUrl}/delivery/admin/delay`, {
      minutes,
    });
  }

  createZone(payload: ZonePayload): Observable<ZoneResponse> {
    return this.http.post<ZoneResponse>(`${environment.apiUrl}/delivery/admin/zones`, payload);
  }

  updateZone(id: string, payload: Partial<ZonePayload>): Observable<ZoneResponse> {
    return this.http.put<ZoneResponse>(
      `${environment.apiUrl}/delivery/admin/zones/${id}`,
      payload,
    );
  }

  deactivateZone(id: string): Observable<ZoneResponse> {
    return this.http.delete<ZoneResponse>(`${environment.apiUrl}/delivery/admin/zones/${id}`);
  }

  orders(deliveryType = '', q = ''): Observable<DeliveryOrderSummary[]> {
    return this.http
      .get<OrdersResponse>(`${environment.apiUrl}/delivery/admin/orders`, {
        params: { deliveryType, q },
      })
      .pipe(map((response) => response.orders));
  }
}
