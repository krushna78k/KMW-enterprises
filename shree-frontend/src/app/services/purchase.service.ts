import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface PurchaseItem {
  purchaseId: number;
  productId: number;
  productName: string;
  brandName: string;
  supplierName: string;
  invoiceNumber: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  purchaseDate: string;
  notes?: string | null;
}

export interface CreatePurchasePayload {
  productId: number;
  supplierName: string;
  invoiceNumber: string;
  quantity: number;
  unitPrice: number;
  purchaseDate: string;
  notes?: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class PurchaseService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5239/api/purchases';

  getPurchases(): Observable<PurchaseItem[]> {
    return this.http.get<PurchaseItem[]>(this.apiUrl);
  }

  addPurchase(payload: CreatePurchasePayload): Observable<PurchaseItem> {
    return this.http.post<PurchaseItem>(this.apiUrl, payload);
  }

  deletePurchase(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }
}
