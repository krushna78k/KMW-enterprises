import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { BackendProduct } from './product.service';

export type { BackendProduct };

export interface DashboardSummary {
  totalProducts: number;
  totalStockQuantity: number;
  totalInventoryValue: number;
  totalPurchaseValue: number;
  distinctCategories: number;
  distinctBrands: number;
  lowStockCount: number;
  outOfStockCount: number;
  lowStockProducts: BackendProduct[];
  allProducts: BackendProduct[];
}

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5239/api/dashboard';

  getDashboardSummary(): Observable<DashboardSummary> {
    return this.http.get<DashboardSummary>(`${this.apiUrl}?_=${Date.now()}`);
  }
}
