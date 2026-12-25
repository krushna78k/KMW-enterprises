import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

export interface BackendProduct {
  productId: number;
  productName: string;
  animalCategory: string;
  brandName: string;
  purchasePrice: number;
  sellingPrice: number;
  quantity: number;
  expiryDate?: string | null;
  imagePath?: string | null;
}

export type ProductPayload = Omit<BackendProduct, 'productId'>;

@Injectable({
  providedIn: 'root',
})
export class ProductService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = 'http://localhost:5239/api/products';

  getProducts(): Observable<BackendProduct[]> {
    return this.http.get<BackendProduct[]>(`${this.apiUrl}?_=${Date.now()}`);
  }

  addProduct(product: ProductPayload): Observable<BackendProduct> {
    return this.http.post<BackendProduct>(this.apiUrl, product);
  }

  updateProduct(id: number, product: BackendProduct): Observable<BackendProduct> {
    return this.http.put<BackendProduct>(`${this.apiUrl}/${id}`, product);
  }

  deleteProduct(id: number): Observable<string> {
    return this.http.delete(`${this.apiUrl}/${id}`, { responseType: 'text' });
  }
}
