import { isPlatformBrowser } from '@angular/common';
import { Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SupplierPayload, SupplierRecord, SupplierService } from '../services/supplier.service';

@Component({
  imports: [FormsModule],
  selector: 'app-suppliers',
  styleUrl: './suppliers.css',
  templateUrl: './suppliers.html',
})
export class Suppliers implements OnInit {
  private readonly supplierService = inject(SupplierService);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly suppliers = signal<SupplierRecord[]>([]);
  protected readonly searchQuery = signal<string>('');
  protected readonly isLoading = signal<boolean>(false);
  protected readonly isSaving = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly isModalOpen = signal<boolean>(false);
  protected readonly editingSupplierId = signal<number | null>(null);
  protected readonly modalError = signal<string | null>(null);
  protected formData: SupplierPayload = this.createEmptyForm();

  protected readonly filteredSuppliers = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) {
      return this.suppliers();
    }

    return this.suppliers().filter(
      (s) =>
        s.supplierName.toLowerCase().includes(query) ||
        s.phoneNumber.toLowerCase().includes(query) ||
        (s.address ?? '').toLowerCase().includes(query) ||
        (s.gstNumber ?? '').toLowerCase().includes(query)
    );
  });

  protected readonly totalPurchaseSpend = computed(() =>
    this.suppliers().reduce((sum, s) => sum + (s.totalPurchaseAmount ?? 0), 0)
  );

  protected readonly totalUnitsSupplied = computed(() =>
    this.suppliers().reduce((sum, s) => sum + (s.totalUnitsSupplied ?? 0), 0)
  );

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadSuppliers();
    }
  }

  protected loadSuppliers(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.supplierService.getSuppliers().subscribe({
      next: (data) => {
        this.suppliers.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Suppliers API error:', err);
        this.errorMessage.set(
          'पुरवठादार यादी लोड करता आली नाही. कृपया ASP.NET API (http://localhost:5239) सुरू असल्याची खात्री करा.'
        );
        this.isLoading.set(false);
      },
    });
  }

  protected onSearch(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.searchQuery.set(target.value);
  }

  protected openAddModal(): void {
    this.editingSupplierId.set(null);
    this.modalError.set(null);
    this.formData = this.createEmptyForm();
    this.isModalOpen.set(true);
  }

  protected openEditModal(supplier: SupplierRecord): void {
    this.editingSupplierId.set(supplier.supplierId);
    this.modalError.set(null);
    this.formData = {
      supplierName: supplier.supplierName,
      phoneNumber: supplier.phoneNumber,
      address: supplier.address ?? '',
      gstNumber: supplier.gstNumber ?? '',
      notes: supplier.notes ?? '',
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

  protected saveSupplier(): void {
    const supplierName = (this.formData.supplierName ?? '').trim();
    if (!supplierName) {
      this.modalError.set('कृपया पुरवठादाराचे नाव भरा.');
      return;
    }

    const payload: SupplierPayload = {
      supplierName,
      phoneNumber: (this.formData.phoneNumber ?? '').trim(),
      address: (this.formData.address ?? '').trim() || null,
      gstNumber: (this.formData.gstNumber ?? '').trim() || null,
      notes: (this.formData.notes ?? '').trim() || null,
    };

    this.isSaving.set(true);
    this.modalError.set(null);
    const editId = this.editingSupplierId();

    if (editId === null) {
      this.supplierService.addSupplier(payload).subscribe({
        next: () => {
          this.isSaving.set(false);
          this.isModalOpen.set(false);
          this.loadSuppliers();
        },
        error: (err) => {
          console.error('Add supplier error:', err);
          this.modalError.set(
            err?.status === 0
              ? 'बॅकएंड सर्व्हरशी संपर्क होऊ शकला नाही (http://localhost:5239).'
              : 'पुरवठादार जोडताना त्रुटी आली.'
          );
          this.isSaving.set(false);
        },
      });
    } else {
      this.supplierService.updateSupplier(editId, payload).subscribe({
        next: () => {
          this.isSaving.set(false);
          this.isModalOpen.set(false);
          this.loadSuppliers();
        },
        error: (err) => {
          console.error('Update supplier error:', err);
          this.modalError.set('पुरवठादार माहिती अद्ययावत करताना त्रुटी आली.');
          this.isSaving.set(false);
        },
      });
    }
  }

  protected deleteSupplier(supplier: SupplierRecord): void {
    this.supplierService.deleteSupplier(supplier.supplierId).subscribe({
      next: () => {
        this.suppliers.update((list) => list.filter((s) => s.supplierId !== supplier.supplierId));
      },
      error: (err) => {
        console.error('Delete supplier error:', err);
        this.errorMessage.set('पुरवठादार हटवताना त्रुटी आली.');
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

  private createEmptyForm(): SupplierPayload {
    return {
      supplierName: '',
      phoneNumber: '',
      address: '',
      gstNumber: '',
      notes: '',
    };
  }
}
