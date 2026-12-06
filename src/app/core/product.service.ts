import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Category, Product, ProductCustomizationGroup } from './models';

export interface ProductPayload {
  name: string;
  category: Category;
  description: string;
  price: number;
  oldPrice?: number | null;
  image?: string;
  emoji?: string;
  featured?: boolean;
  offer?: boolean;
  promoTag?: string;
  rating?: number;
  allergens?: string[];
  dietary?: string[];
  customizationGroups?: ProductCustomizationGroup[];
}

interface ApiProduct extends Omit<Product, 'id'> {
  _id: string;
  id?: string;
}

interface ProductListResponse {
  count: number;
  items: ApiProduct[];
}

interface ProductResponse {
  product: ApiProduct;
  message: string;
}

function toProduct(item: ApiProduct): Product {
  const { _id, ...rest } = item;

  return { ...rest, id: item.id ?? _id };
}

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);

  list() {
    return this.http
      .get<ProductListResponse>(`${environment.apiUrl}/products`)
      .pipe(map((response) => response.items.map(toProduct)));
  }

  create(payload: ProductPayload) {
    return this.http.post<ProductResponse>(`${environment.apiUrl}/products`, payload);
  }

  update(id: string, payload: ProductPayload) {
    return this.http.put<ProductResponse>(`${environment.apiUrl}/products/${id}`, payload);
  }

  delete(id: string) {
    return this.http.delete<{ message: string }>(`${environment.apiUrl}/products/${id}`);
  }
}
