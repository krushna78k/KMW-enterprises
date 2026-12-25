import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface BillLineItem {
  billItemId: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface BillRecord {
  billId: number;
  billNumber: string;
  customerName: string;
  customerPhone?: string | null;
  billDate: string;
  totalAmount: number;
  paymentStatus: string;
  items: BillLineItem[];
}

export interface CreateBillItemPayload {
  productId: number;
  quantity: number;
  unitPrice?: number;
}

export interface CreateBillPayload {
  customerName: string;
  customerPhone?: string | null;
  paymentStatus: string;
  billDate?: string;
  items: CreateBillItemPayload[];
}

@Injectable({
  providedIn: 'root',
})
export class BillingService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5239/api/bills';

  getBills(): Observable<BillRecord[]> {
    return this.http.get<BillRecord[]>(this.apiUrl);
  }

  createBill(payload: CreateBillPayload): Observable<BillRecord> {
    return this.http.post<BillRecord>(this.apiUrl, payload);
  }

  deleteBill(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }
}
