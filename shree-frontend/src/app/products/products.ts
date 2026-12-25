import { isPlatformBrowser } from '@angular/common';
import { Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BackendProduct, ProductPayload, ProductService } from '../services/product.service';

@Component({
  imports: [FormsModule],
  selector: 'app-products',
  styleUrl: './products.css',
  templateUrl: './products.html',
})
export class Products implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly selectedCategory = signal<string>('सर्व');
  protected readonly searchQuery = signal<string>('');
  protected readonly items = signal<BackendProduct[]>([]);
  protected readonly isLoading = signal<boolean>(false);
  protected readonly isSaving = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly isModalOpen = signal<boolean>(false);
  protected readonly editingProductId = signal<number | null>(null);
  protected readonly modalError = signal<string | null>(null);
  protected formData: ProductPayload = this.createEmptyForm();

  protected readonly categories = computed(() => {
    const unique = Array.from(
      new Set(
        this.items()
          .map((item) => item.animalCategory?.trim())
          .filter((cat): cat is string => Boolean(cat))
      )
    );
    return ['सर्व', ...unique];
  });

  protected readonly filteredItems = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    const category = this.selectedCategory();

    return this.items().filter((item) => {
      const matchesCategory =
        category === 'सर्व' || (item.animalCategory?.trim() || '') === category;
      const matchesQuery =
        !query ||
        item.productName.toLowerCase().includes(query) ||
        item.brandName.toLowerCase().includes(query) ||
        item.animalCategory.toLowerCase().includes(query) ||
        String(item.productId).includes(query);

      return matchesCategory && matchesQuery;
    });
  });

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadProducts();
    }
  }

  protected loadProducts(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.productService.getProducts().subscribe({
      next: (data) => {
        this.items.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Products API error:', err);
        this.errorMessage.set(
          'उत्पादने लोड करता आली नाहीत. कृपया ASP.NET API (http://localhost:5239) सुरू असल्याची खात्री करा.'
        );
        this.isLoading.set(false);
      },
    });
  }

  protected setCategory(category: string): void {
    this.selectedCategory.set(category);
  }

  protected onSearch(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  protected openAddModal(): void {
    this.editingProductId.set(null);
    this.modalError.set(null);
    this.formData = this.createEmptyForm();
    this.isModalOpen.set(true);
  }

  protected openEditModal(item: BackendProduct): void {
    this.editingProductId.set(item.productId);
    this.modalError.set(null);
    this.formData = {
      productName: item.productName,
      animalCategory: item.animalCategory,
      brandName: item.brandName,
      purchasePrice: item.purchasePrice,
      sellingPrice: item.sellingPrice,
      quantity: item.quantity,
      expiryDate: item.expiryDate ?? null,
      imagePath: item.imagePath ?? null,
    };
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

  protected saveProduct(): void {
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

    const cleanPayload: ProductPayload = {
      productName,
      animalCategory: (this.formData.animalCategory ?? '').trim(),
      brandName: (this.formData.brandName ?? '').trim(),
      purchasePrice,
      sellingPrice,
      quantity,
      expiryDate: this.formData.expiryDate ?? null,
      imagePath: this.formData.imagePath ?? null,
    };

    this.isSaving.set(true);
    this.modalError.set(null);
    const editId = this.editingProductId();

    if (editId === null) {
      this.productService.addProduct(cleanPayload).subscribe({
        next: (created) => {
          this.items.update((list) => [created, ...list]);
          this.isSaving.set(false);
          this.isModalOpen.set(false);
        },
        error: (err) => {
          console.error('Add product error:', err);
          this.modalError.set(this.formatApiError(err, 'उत्पादन जोडताना त्रुटी आली.'));
          this.isSaving.set(false);
        },
      });
    } else {
      const payload: BackendProduct = {
        productId: editId,
        ...cleanPayload,
      };
      this.productService.updateProduct(editId, payload).subscribe({
        next: (updated) => {
          this.items.update((list) =>
            list.map((p) => (p.productId === editId ? updated : p))
          );
          this.isSaving.set(false);
          this.isModalOpen.set(false);
        },
        error: (err) => {
          console.error('Update product error:', err);
          this.modalError.set(this.formatApiError(err, 'उत्पादन अद्ययावत करताना त्रुटी आली.'));
          this.isSaving.set(false);
        },
      });
    }
  }

  private formatApiError(err: { status?: number; error?: unknown }, fallback: string): string {
    if (err?.status === 0) {
      return 'बॅकएंड सर्व्हरशी संपर्क होऊ शकला नाही (http://localhost:5239). कृपया ASP.NET API रीस्टार्ट करून पुन्हा प्रयत्न करा.';
    }
    if (typeof err?.error === 'string' && err.error.trim()) {
      return err.error;
    }
    return fallback;
  }

  protected deleteProduct(item: BackendProduct): void {
    this.productService.deleteProduct(item.productId).subscribe({
      next: () => {
        this.items.update((list) => list.filter((p) => p.productId !== item.productId));
      },
      error: (err) => {
        console.error('Delete product error:', err);
        this.errorMessage.set('उत्पादन हटवताना त्रुटी आली.');
      },
    });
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
