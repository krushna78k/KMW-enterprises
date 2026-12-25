import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface ShopSettingRecord {
  settingId: number;
  shopName: string;
  ownerName: string;
  phoneNumber: string;
  address: string;
  gstNumber?: string | null;
  lowStockThreshold: number;
  invoicePrefix: string;
  updatedAt?: string;
}

export type ShopSettingPayload = Omit<ShopSettingRecord, 'settingId' | 'updatedAt'>;

@Injectable({
  providedIn: 'root',
})
export class SettingsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5239/api/settings';

  getSettings(): Observable<ShopSettingRecord> {
    return this.http.get<ShopSettingRecord>(`${this.apiUrl}?_=${Date.now()}`);
  }

  updateSettings(payload: ShopSettingPayload): Observable<ShopSettingRecord> {
    return this.http.put<ShopSettingRecord>(this.apiUrl, payload);
  }
}
