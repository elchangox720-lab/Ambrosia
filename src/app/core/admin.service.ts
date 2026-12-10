import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

export interface AdminMetrics {
  salesToday: number;
  salesTodayCount: number;
  salesMonth: number;
  salesMonthCount: number;
  ordersToday: number;
  receiptsToday: number;
  averageTicket: number;
  customersTotal: number;
  registeredCustomers: number;
  activeProducts: number;
  lowStock: number;
  pendingOrders: number;
  preparingOrders: number;
}

export interface AdminRecentOrder {
  _id: string;
  receiptNumber: string;
  customerName: string;
  phone: string;
  items: { name: string; qty: number }[];
  total: number;
  deliveryType: string;
  status: string;
  createdAt: string;
}

export interface AdminLowStockItem {
  id: string;
  name: string;
  category: string;
  stock: number;
  lowStockThreshold: number;
}

export interface AdminOrder {
  _id: string;
  receiptNumber: string;
  pickupCode: string;
  customerName: string;
  phone: string;
  items: { name: string; qty: number }[];
  deliveryType: string;
  neighborhood: string;
  address: string;
  status: string;
  total: number;
  createdAt: string;
}

export interface AdminOrdersResponse {
  count: number;
  orders: AdminOrder[];
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  active: boolean;
  createdAt: string;
}

export interface AdminUsersResponse {
  count: number;
  users: AdminUser[];
}

export interface AdminSeriesPoint {
  date: string;
  total: number;
  orders: number;
}

export interface AdminOverview {
  metrics: AdminMetrics;
  recentOrders: AdminRecentOrder[];
  lowStock: AdminLowStockItem[];
  series: AdminSeriesPoint[];
}

export interface AdminCustomer {
  phone: string;
  phoneNormalized: string;
  name: string;
  orders: number;
  totalSpent: number;
  lastOrderAt: string;
  lastDeliveryType: string;
  lastNeighborhood: string;
}

export interface AdminCustomersResponse {
  count: number;
  registeredCustomers: number;
  customers: AdminCustomer[];
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  stockEnabled: boolean;
  stock: number;
  lowStockThreshold: number;
  status: 'Sin control' | 'Agotado' | 'Bajo' | 'Disponible';
}

export interface InventoryResponse {
  count: number;
  lowStock: number;
  items: InventoryItem[];
}

export interface AdminSale {
  _id: string;
  number: string;
  customerName: string;
  phone: string;
  deliveryType: string;
  pickupCode: string;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  issuedAt: string;
}

export interface AdminSalesResponse {
  from: string;
  to: string;
  totals: {
    total: number;
    count: number;
    average: number;
    paid: number;
    pending: number;
  };
  sales: AdminSale[];
}

export interface AdminReportItem {
  name: string;
  total: number;
  count?: number;
}

export interface AdminTopProduct {
  name: string;
  qty: number;
  total: number;
}

export interface AdminReport {
  days: number;
  from: string;
  to: string;
  totals: {
    total: number;
    count: number;
    average: number;
  };
  series: AdminSeriesPoint[];
  topProducts: AdminTopProduct[];
  paymentMethods: AdminReportItem[];
  deliveryTypes: AdminReportItem[];
}

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly http = inject(HttpClient);

  overview(): Observable<AdminOverview> {
    return this.http.get<AdminOverview>(`${environment.apiUrl}/admin/overview`);
  }

  orders(status = '', search = ''): Observable<AdminOrdersResponse> {
    let params = new HttpParams();

    if (status) params = params.set('status', status);
    if (search) params = params.set('q', search);

    return this.http.get<AdminOrdersResponse>(`${environment.apiUrl}/admin/orders`, { params });
  }

  updateOrderStatus(id: string, status: string): Observable<{ message: string }> {
    return this.http.patch<{ message: string }>(
      `${environment.apiUrl}/admin/orders/${id}/status`,
      { status },
    );
  }

  users(): Observable<AdminUsersResponse> {
    return this.http.get<AdminUsersResponse>(`${environment.apiUrl}/admin/users`);
  }

  updateUserRole(
    id: string,
    role: 'admin' | 'customer',
  ): Observable<{ message: string; user: AdminUser }> {
    return this.http.patch<{ message: string; user: AdminUser }>(
      `${environment.apiUrl}/admin/users/${id}/role`,
      { role },
    );
  }

  customers(search = ''): Observable<AdminCustomersResponse> {
    const params = search ? new HttpParams().set('q', search) : undefined;
    return this.http.get<AdminCustomersResponse>(`${environment.apiUrl}/admin/customers`, {
      params,
    });
  }

  inventory(): Observable<InventoryResponse> {
    return this.http.get<InventoryResponse>(`${environment.apiUrl}/admin/inventory`);
  }

  updateInventory(
    id: string,
    payload: Pick<InventoryItem, 'stockEnabled' | 'stock' | 'lowStockThreshold'>,
  ): Observable<{ item: InventoryItem; message: string }> {
    return this.http.put<{ item: InventoryItem; message: string }>(
      `${environment.apiUrl}/admin/inventory/${id}`,
      payload,
    );
  }

  sales(from = '', to = '', search = ''): Observable<AdminSalesResponse> {
    let params = new HttpParams();

    if (from) params = params.set('from', from);
    if (to) params = params.set('to', to);
    if (search) params = params.set('q', search);

    return this.http.get<AdminSalesResponse>(`${environment.apiUrl}/admin/sales`, { params });
  }

  reports(days = 30): Observable<AdminReport> {
    return this.http.get<AdminReport>(`${environment.apiUrl}/admin/reports`, {
      params: new HttpParams().set('days', String(days)),
    });
  }
}
