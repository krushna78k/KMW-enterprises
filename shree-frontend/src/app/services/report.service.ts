import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface TopSellingProduct {
  productId: number;
  productName: string;
  quantitySold: number;
  revenue: number;
}

export interface CategoryBreakdown {
  category: string;
  productCount: number;
  totalStock: number;
  stockValue: number;
}

export interface LowStockReportItem {
  productId: number;
  productName: string;
  brandName: string;
  quantity: number;
  sellingPrice: number;
}

export interface ReportsSummary {
  totalSalesRevenue: number;
  totalPurchaseCost: number;
  estimatedGrossProfit: number;
  pendingBillsAmount: number;
  totalBillsCount: number;
  totalPurchasesCount: number;
  totalProductsCount: number;
  totalStockUnits: number;
  lowStockCount: number;
  customersCount: number;
  suppliersCount: number;
  topSellingProducts: TopSellingProduct[];
  categoryBreakdown: CategoryBreakdown[];
  lowStockProducts: LowStockReportItem[];
}

@Injectable({
  providedIn: 'root',
})
export class ReportService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5239/api/reports';

  getReports(): Observable<ReportsSummary> {
    return this.http.get<ReportsSummary>(`${this.apiUrl}?_=${Date.now()}`);
  }
}
