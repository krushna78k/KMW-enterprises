import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface CustomerRecord {
  customerId: number;
  customerName: string;
  phoneNumber: string;
  address?: string | null;
  email?: string | null;
  notes?: string | null;
  createdAt?: string;
  totalBills: number;
  totalSpent: number;
  pendingAmount: number;
}

export interface CustomerPayload {
  customerName: string;
  phoneNumber: string;
  address?: string | null;
  email?: string | null;
  notes?: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class CustomerService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5239/api/customers';

  getCustomers(): Observable<CustomerRecord[]> {
    return this.http.get<CustomerRecord[]>(`${this.apiUrl}?_=${Date.now()}`);
  }

  addCustomer(payload: CustomerPayload): Observable<CustomerRecord> {
    return this.http.post<CustomerRecord>(this.apiUrl, payload);
  }

  updateCustomer(id: number, payload: CustomerPayload): Observable<CustomerRecord> {
    return this.http.put<CustomerRecord>(`${this.apiUrl}/${id}`, payload);
  }

  deleteCustomer(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }
}
