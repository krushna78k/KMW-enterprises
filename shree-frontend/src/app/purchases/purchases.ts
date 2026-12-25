import { isPlatformBrowser } from '@angular/common';
import { Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BackendProduct, ProductService } from '../services/product.service';
import { CreatePurchasePayload, PurchaseItem, PurchaseService } from '../services/purchase.service';

@Component({
  imports: [FormsModule],
  selector: 'app-purchases',
  styleUrl: './purchases.css',
  templateUrl: './purchases.html',
})
export class Purchases implements OnInit {
  private readonly purchaseService = inject(PurchaseService);
  private readonly productService = inject(ProductService);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly purchases = signal<PurchaseItem[]>([]);
  protected readonly products = signal<BackendProduct[]>([]);
  protected readonly searchQuery = signal<string>('');
  protected readonly isLoading = signal<boolean>(false);
  protected readonly isSaving = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly isModalOpen = signal<boolean>(false);
  protected readonly modalError = signal<string | null>(null);
  protected formData: CreatePurchasePayload = this.createEmptyForm();

  protected readonly filteredPurchases = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) {
      return this.purchases();
    }

    return this.purchases().filter(
      (item) =>
        item.supplierName.toLowerCase().includes(query) ||
        item.invoiceNumber.toLowerCase().includes(query) ||
        item.productName.toLowerCase().includes(query) ||
        item.brandName.toLowerCase().includes(query)
    );
  });

  protected readonly totalSpend = computed(() =>
    this.purchases().reduce((sum, item) => sum + item.totalAmount, 0)
  );

  protected readonly totalUnits = computed(() =>
    this.purchases().reduce((sum, item) => sum + item.quantity, 0)
  );

  protected readonly computedTotal = computed(() => {
    const qty = Number(this.formData.quantity ?? 0);
    const price = Number(this.formData.unitPrice ?? 0);
    return Number.isFinite(qty * price) ? Math.max(0, qty * price) : 0;
  });

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadAll();
    }
  }

  protected loadAll(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.purchaseService.getPurchases().subscribe({
      next: (data) => {
        this.purchases.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Purchases API error:', err);
        this.errorMessage.set(
          'खरेदी नोंदी लोड करता आल्या नाहीत. कृपया ASP.NET API (http://localhost:5239) सुरू असल्याची खात्री करा.'
        );
        this.isLoading.set(false);
      },
    });

    this.productService.getProducts().subscribe({
      next: (data) => this.products.set(data),
      error: (err) => console.error('Products load error in Purchases:', err),
    });
  }

  protected onSearch(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  protected openAddModal(): void {
    this.modalError.set(null);
    this.formData = this.createEmptyForm();
    const firstProduct = this.products()[0];
    if (firstProduct) {
      this.formData.productId = firstProduct.productId;
      this.formData.unitPrice = firstProduct.purchasePrice;
    }
    this.isModalOpen.set(true);
  }

  protected closeModal(): void {
    this.modalError.set(null);
    this.isModalOpen.set(false);
  }

  protected onBackdropMouseDown(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeModal();
    }
  }

  protected onProductChange(productId: number): void {
    const selected = this.products().find((p) => p.productId === Number(productId));
    if (selected) {
      this.formData.unitPrice = selected.purchasePrice;
    }
  }

  protected savePurchase(): void {
    const productId = Number(this.formData.productId);
    const supplierName = (this.formData.supplierName ?? '').trim();
    const invoiceNumber = (this.formData.invoiceNumber ?? '').trim();
    const quantity = Math.floor(Number(this.formData.quantity));
    const unitPrice = Number(this.formData.unitPrice);

    if (!productId) {
      this.modalError.set('कृपया उत्पादन निवडा.');
      return;
    }
    if (!supplierName) {
      this.modalError.set('कृपया पुरवठादाराचे नाव भरा.');
      return;
    }
    if (!Number.isFinite(quantity) || quantity < 1) {
      this.modalError.set('खरेदी संख्या किमान 1 असणे आवश्यक आहे.');
      return;
    }
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      this.modalError.set('खरेदी दर 0 पेक्षा जास्त असणे आवश्यक आहे.');
      return;
    }

    const payload: CreatePurchasePayload = {
      productId,
      supplierName,
      invoiceNumber,
      quantity,
      unitPrice,
      purchaseDate: this.formData.purchaseDate || new Date().toISOString().slice(0, 10),
      notes: (this.formData.notes ?? '').trim() || null,
    };

    this.isSaving.set(true);
    this.modalError.set(null);

    this.purchaseService.addPurchase(payload).subscribe({
      next: (created) => {
        this.purchases.update((list) => [created, ...list]);
        this.isSaving.set(false);
        this.isModalOpen.set(false);
        this.loadAll();
      },
      error: (err) => {
        console.error('Add purchase error:', err);
        if (err?.status === 0) {
          this.modalError.set(
            'बॅकएंड सर्व्हरशी संपर्क होऊ शकला नाही (http://localhost:5239). कृपया ASP.NET API रीस्टार्ट करा.'
          );
        } else if (typeof err?.error === 'string' && err.error.trim()) {
          this.modalError.set(err.error);
        } else {
          this.modalError.set('खरेदी नोंदवताना त्रुटी आली.');
        }
        this.isSaving.set(false);
      },
    });
  }

  protected deletePurchase(item: PurchaseItem): void {
    this.purchaseService.deletePurchase(item.purchaseId).subscribe({
      next: () => {
        this.purchases.update((list) => list.filter((p) => p.purchaseId !== item.purchaseId));
      },
      error: (err) => {
        console.error('Delete purchase error:', err);
        this.errorMessage.set('खरेदी नोंद हटवताना त्रुटी आली.');
      },
    });
  }

  protected formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  }

  protected formatDate(value: string): string {
    if (!value) {
      return '—';
    }
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-IN');
  }

  private createEmptyForm(): CreatePurchasePayload {
    return {
      productId: 0,
      supplierName: '',
      invoiceNumber: '',
      quantity: 1,
      unitPrice: 0,
      purchaseDate: new Date().toISOString().slice(0, 10),
      notes: null,
    };
  }
}
