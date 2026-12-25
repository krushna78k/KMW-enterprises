import { isPlatformBrowser } from '@angular/common';
import { Component, OnDestroy, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BackendProduct, DashboardService, DashboardSummary } from '../services/dashboard.service';
import { ProductPayload, ProductService } from '../services/product.service';

@Component({
  imports: [RouterLink, FormsModule],
  selector: 'app-dashboard',
  styleUrl: './dashboard.css',
  templateUrl: './dashboard.html',
})
export class Dashboard implements OnInit, OnDestroy {
  private readonly dashboardService = inject(DashboardService);
  private readonly productService = inject(ProductService);
  private readonly platformId = inject(PLATFORM_ID);
  private clockTimer: ReturnType<typeof setInterval> | null = null;
  private refreshTimer: ReturnType<typeof setInterval> | null = null;

  protected readonly liveMarathiDate = signal<string>('');
  protected readonly liveMarathiTime = signal<string>('');

  protected readonly isLoading = signal<boolean>(false);
  protected readonly isSaving = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isAddModalOpen = signal<boolean>(false);
  protected readonly modalError = signal<string | null>(null);
  protected formData: ProductPayload = this.createEmptyForm();

  protected readonly summary = signal<DashboardSummary>({
    totalProducts: 0,
    totalStockQuantity: 0,
    totalInventoryValue: 0,
    totalPurchaseValue: 0,
    distinctCategories: 0,
    distinctBrands: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    lowStockProducts: [],
    allProducts: [],
  });

  protected readonly allProducts = computed(() => this.summary().allProducts);
  protected readonly lowStockProducts = computed(() => this.summary().lowStockProducts);

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.updateClock();
      this.clockTimer = setInterval(() => this.updateClock(), 1000);
      this.loadDashboard();
      this.refreshTimer = setInterval(() => this.loadDashboard(true), 10000);
    }
  }

  ngOnDestroy(): void {
    if (this.clockTimer !== null) {
      clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
    if (this.refreshTimer !== null) {
      clearInterval(this.refreshTimer);
      this.refreshTimer = null;
    }
  }

  private updateClock(): void {
    const now = new Date();
    this.liveMarathiDate.set(
      new Intl.DateTimeFormat('mr-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(now)
    );
    this.liveMarathiTime.set(
      new Intl.DateTimeFormat('mr-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
      }).format(now)
    );
  }

  protected loadDashboard(silent = false): void {
    if (!silent) {
      this.isLoading.set(true);
    }
    this.errorMessage.set(null);

    this.dashboardService.getDashboardSummary().subscribe({
      next: (data) => {
        this.summary.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Dashboard API error:', err);
        this.errorMessage.set(
          'बॅकएंड सर्व्हरशी संपर्क होऊ शकला नाही. कृपया ASP.NET API (http://localhost:5239) रीस्टार्ट करून सुरू असल्याची खात्री करा.'
        );
        this.isLoading.set(false);
      },
    });
  }

  protected openAddModal(): void {
    this.modalError.set(null);
    this.formData = this.createEmptyForm();
    this.isAddModalOpen.set(true);
  }

  protected closeAddModal(): void {
    this.modalError.set(null);
    this.isAddModalOpen.set(false);
  }

  protected onBackdropMouseDown(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.closeAddModal();
    }
  }

  protected saveNewStock(): void {
    const productName = (this.formData.productName ?? '').trim();
    const purchasePrice = Number(this.formData.purchasePrice);
    const sellingPrice = Number(this.formData.sellingPrice);
    const quantity = Math.floor(Number(this.formData.quantity ?? 0));

    if (!productName) {
      this.modalError.set('कृपया उत्पादनाचे नाव भरा.');
      return;
    }
    if (!Number.isFinite(purchasePrice) || purchasePrice <= 0) {
      this.modalError.set('खरेदी किंमत 0 पेक्षा जास्त असणे आवश्यक आहे.');
      return;
    }
    if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) {
      this.modalError.set('विक्री किंमत 0 पेक्षा जास्त असणे आवश्यक आहे.');
      return;
    }
    if (!Number.isFinite(quantity) || quantity < 0) {
      this.modalError.set('स्टॉक संख्या 0 किंवा त्यापेक्षा जास्त असणे आवश्यक आहे.');
      return;
    }

    const payload: ProductPayload = {
      productName,
      animalCategory: (this.formData.animalCategory ?? '').trim(),
      brandName: (this.formData.brandName ?? '').trim(),
      purchasePrice,
      sellingPrice,
      quantity,
      expiryDate: null,
      imagePath: null,
    };

    this.isSaving.set(true);
    this.modalError.set(null);

    this.productService.addProduct(payload).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.isAddModalOpen.set(false);
        this.loadDashboard();
      },
      error: (err) => {
        console.error('Dashboard add stock error:', err);
        if (err?.status === 0) {
          this.modalError.set(
            'बॅकएंड सर्व्हरशी संपर्क होऊ शकला नाही (http://localhost:5239). कृपया ASP.NET API रीस्टार्ट करा.'
          );
        } else if (typeof err?.error === 'string' && err.error.trim()) {
          this.modalError.set(err.error);
        } else {
          this.modalError.set('स्टॉक जोडताना त्रुटी आली.');
        }
        this.isSaving.set(false);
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

  protected getStockStatusLabel(product: BackendProduct): string {
    if (product.quantity <= 0) {
      return 'स्टॉक संपला';
    }
    if (product.quantity < 10) {
      return 'कमी स्टॉक';
    }
    return 'पुरेसा';
  }

  private createEmptyForm(): ProductPayload {
    return {
      productName: '',
      animalCategory: '',
      brandName: '',
      purchasePrice: 0,
      sellingPrice: 0,
      quantity: 0,
      expiryDate: null,
      imagePath: null,
    };
  }
}
