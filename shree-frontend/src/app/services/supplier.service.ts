import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface SupplierRecord {
  supplierId: number;
  supplierName: string;
  phoneNumber: string;
  address?: string | null;
  gstNumber?: string | null;
  notes?: string | null;
  createdAt?: string;
  totalPurchases: number;
  totalUnitsSupplied: number;
  totalPurchaseAmount: number;
}

export interface SupplierPayload {
  supplierName: string;
  phoneNumber: string;
  address?: string | null;
  gstNumber?: string | null;
  notes?: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class SupplierService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5239/api/suppliers';

  getSuppliers(): Observable<SupplierRecord[]> {
    return this.http.get<SupplierRecord[]>(`${this.apiUrl}?_=${Date.now()}`);
  }

  addSupplier(payload: SupplierPayload): Observable<SupplierRecord> {
    return this.http.post<SupplierRecord>(this.apiUrl, payload);
  }

  updateSupplier(id: number, payload: SupplierPayload): Observable<SupplierRecord> {
    return this.http.put<SupplierRecord>(`${this.apiUrl}/${id}`, payload);
  }

  deleteSupplier(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }
}
