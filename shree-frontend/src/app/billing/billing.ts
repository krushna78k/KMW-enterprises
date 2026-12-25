import { isPlatformBrowser } from '@angular/common';
import { Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BillRecord, BillingService, CreateBillItemPayload, CreateBillPayload } from '../services/billing.service';
import { BackendProduct, ProductService } from '../services/product.service';

interface BillFormLine {
  productId: number;
  quantity: number;
  unitPrice: number;
}

@Component({
  imports: [FormsModule],
  selector: 'app-billing',
  styleUrl: './billing.css',
  templateUrl: './billing.html',
})
export class Billing implements OnInit {
  private readonly billingService = inject(BillingService);
  private readonly productService = inject(ProductService);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly bills = signal<BillRecord[]>([]);
  protected readonly products = signal<BackendProduct[]>([]);
  protected readonly searchQuery = signal<string>('');
  protected readonly isLoading = signal<boolean>(false);
  protected readonly isSaving = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly isModalOpen = signal<boolean>(false);
  protected readonly modalError = signal<string | null>(null);

  protected customerName = '';
  protected customerPhone = '';
  protected paymentStatus = 'पूर्ण';
  protected billDate = new Date().toISOString().slice(0, 10);
  protected lineItems: BillFormLine[] = [];

  protected readonly filteredBills = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) {
      return this.bills();
    }

    return this.bills().filter(
      (b) =>
        b.billNumber.toLowerCase().includes(query) ||
        b.customerName.toLowerCase().includes(query) ||
        (b.customerPhone ?? '').toLowerCase().includes(query) ||
        b.items.some((i) => i.productName.toLowerCase().includes(query))
    );
  });

  protected readonly totalSales = computed(() =>
    this.bills().reduce((sum, b) => sum + b.totalAmount, 0)
  );

  protected readonly pendingBillsCount = computed(() =>
    this.bills().filter((b) => b.paymentStatus === 'बाकी').length
  );

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadAll();
    }
  }

  protected loadAll(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.billingService.getBills().subscribe({
      next: (data) => {
        this.bills.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Bills API error:', err);
        this.errorMessage.set(
          'बिले लोड करता आली नाहीत. कृपया ASP.NET API (http://localhost:5239) सुरू असल्याची खात्री करा.'
        );
        this.isLoading.set(false);
      },
    });

    this.productService.getProducts().subscribe({
      next: (data) => this.products.set(data),
      error: (err) => console.error('Products load error in Billing:', err),
    });
  }

  protected onSearch(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  protected openCreateModal(): void {
    this.modalError.set(null);
    this.customerName = '';
    this.customerPhone = '';
    this.paymentStatus = 'पूर्ण';
    this.billDate = new Date().toISOString().slice(0, 10);

    const firstInStock = this.products().find((p) => p.quantity > 0) ?? this.products()[0];
    this.lineItems = [
      {
        productId: firstInStock ? firstInStock.productId : 0,
        quantity: 1,
        unitPrice: firstInStock ? firstInStock.sellingPrice : 0,
      },
    ];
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

  protected addLineItem(): void {
    const firstInStock = this.products().find((p) => p.quantity > 0) ?? this.products()[0];
    this.lineItems.push({
      productId: firstInStock ? firstInStock.productId : 0,
      quantity: 1,
      unitPrice: firstInStock ? firstInStock.sellingPrice : 0,
    });
  }

  protected removeLineItem(index: number): void {
    if (this.lineItems.length > 1) {
      this.lineItems.splice(index, 1);
    }
  }

  protected onLineProductChange(line: BillFormLine, productId: number): void {
    const selected = this.products().find((p) => p.productId === Number(productId));
    if (selected) {
      line.unitPrice = selected.sellingPrice;
    }
  }

  protected getFormGrandTotal(): number {
    return this.lineItems.reduce((sum, line) => {
      const qty = Number(line.quantity ?? 0);
      const price = Number(line.unitPrice ?? 0);
      return sum + (Number.isFinite(qty * price) ? Math.max(0, qty * price) : 0);
    }, 0);
  }

  protected generateBill(): void {
    const customerName = this.customerName.trim();
    if (!customerName) {
      this.modalError.set('कृपया ग्राहकाचे नाव भरा.');
      return;
    }

    const items: CreateBillItemPayload[] = [];
    for (const line of this.lineItems) {
      const productId = Number(line.productId);
      const quantity = Math.floor(Number(line.quantity));
      const unitPrice = Number(line.unitPrice);

      if (!productId) {
        this.modalError.set('कृपया सर्व ओळींसाठी उत्पादन निवडा.');
        return;
      }
      if (!Number.isFinite(quantity) || quantity < 1) {
        this.modalError.set('प्रत्येक उत्पादनाची संख्या किमान 1 असणे आवश्यक आहे.');
        return;
      }
      if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
        this.modalError.set('विक्री दर 0 पेक्षा जास्त असणे आवश्यक आहे.');
        return;
      }

      const product = this.products().find((p) => p.productId === productId);
      if (product && quantity > product.quantity) {
        this.modalError.set(
          `"${product.productName}" साठी पुरेसा साठा उपलब्ध नाही (उपलब्ध: ${product.quantity} नग).`
        );
        return;
      }

      items.push({ productId, quantity, unitPrice });
    }

    const payload: CreateBillPayload = {
      customerName,
      customerPhone: this.customerPhone.trim() || null,
      paymentStatus: this.paymentStatus,
      billDate: this.billDate || new Date().toISOString().slice(0, 10),
      items,
    };

    this.isSaving.set(true);
    this.modalError.set(null);

    this.billingService.createBill(payload).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.isModalOpen.set(false);
        this.loadAll();
      },
      error: (err) => {
        console.error('Create bill error:', err);
        if (err?.status === 0) {
          this.modalError.set(
            'बॅकएंड सर्व्हरशी संपर्क होऊ शकला नाही (http://localhost:5239). कृपया ASP.NET API रीस्टार्ट करा.'
          );
        } else if (typeof err?.error === 'string' && err.error.trim()) {
          this.modalError.set(err.error);
        } else {
          this.modalError.set('बिल तयार करताना त्रुटी आली.');
        }
        this.isSaving.set(false);
      },
    });
  }

  protected deleteBill(bill: BillRecord): void {
    this.billingService.deleteBill(bill.billId).subscribe({
      next: () => {
        this.loadAll();
      },
      error: (err) => {
        console.error('Delete bill error:', err);
        this.errorMessage.set('बिल हटवताना त्रुटी आली.');
      },
    });
  }

  protected formatItemsSummary(bill: BillRecord): string {
    return bill.items.map((i) => `${i.productName} (${i.quantity})`).join(', ');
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
}
