import { isPlatformBrowser } from '@angular/common';
import { Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { CustomerPayload, CustomerRecord, CustomerService } from '../services/customer.service';

@Component({
  imports: [FormsModule],
  selector: 'app-customers',
  styleUrl: './customers.css',
  templateUrl: './customers.html',
})
export class Customers implements OnInit {
  private readonly customerService = inject(CustomerService);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly customers = signal<CustomerRecord[]>([]);
  protected readonly searchQuery = signal<string>('');
  protected readonly isLoading = signal<boolean>(false);
  protected readonly isSaving = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly isModalOpen = signal<boolean>(false);
  protected readonly editingCustomerId = signal<number | null>(null);
  protected readonly modalError = signal<string | null>(null);
  protected formData: CustomerPayload = this.createEmptyForm();

  protected readonly filteredCustomers = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) {
      return this.customers();
    }

    return this.customers().filter(
      (c) =>
        c.customerName.toLowerCase().includes(query) ||
        c.phoneNumber.toLowerCase().includes(query) ||
        (c.address ?? '').toLowerCase().includes(query)
    );
  });

  protected readonly totalCustomerSpend = computed(() =>
    this.customers().reduce((sum, c) => sum + (c.totalSpent ?? 0), 0)
  );

  protected readonly totalPendingAmount = computed(() =>
    this.customers().reduce((sum, c) => sum + (c.pendingAmount ?? 0), 0)
  );

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadCustomers();
    }
  }

  protected loadCustomers(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.customerService.getCustomers().subscribe({
      next: (data) => {
        this.customers.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Customers API error:', err);
        this.errorMessage.set(
          'ग्राहक यादी लोड करता आली नाही. कृपया ASP.NET API (http://localhost:5239) सुरू असल्याची खात्री करा.'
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
    this.editingCustomerId.set(null);
    this.modalError.set(null);
    this.formData = this.createEmptyForm();
    this.isModalOpen.set(true);
  }

  protected openEditModal(customer: CustomerRecord): void {
    this.editingCustomerId.set(customer.customerId);
    this.modalError.set(null);
    this.formData = {
      customerName: customer.customerName,
      phoneNumber: customer.phoneNumber,
      address: customer.address ?? '',
      email: customer.email ?? '',
      notes: customer.notes ?? '',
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

  protected saveCustomer(): void {
    const customerName = (this.formData.customerName ?? '').trim();
    if (!customerName) {
      this.modalError.set('कृपया ग्राहकाचे नाव भरा.');
      return;
    }

    const payload: CustomerPayload = {
      customerName,
      phoneNumber: (this.formData.phoneNumber ?? '').trim(),
      address: (this.formData.address ?? '').trim() || null,
      email: (this.formData.email ?? '').trim() || null,
      notes: (this.formData.notes ?? '').trim() || null,
    };

    this.isSaving.set(true);
    this.modalError.set(null);
    const editId = this.editingCustomerId();

    if (editId === null) {
      this.customerService.addCustomer(payload).subscribe({
        next: () => {
          this.isSaving.set(false);
          this.isModalOpen.set(false);
          this.loadCustomers();
        },
        error: (err) => {
          console.error('Add customer error:', err);
          this.modalError.set(
            err?.status === 0
              ? 'बॅकएंड सर्व्हरशी संपर्क होऊ शकला नाही (http://localhost:5239).'
              : 'ग्राहक जोडताना त्रुटी आली.'
          );
          this.isSaving.set(false);
        },
      });
    } else {
      this.customerService.updateCustomer(editId, payload).subscribe({
        next: () => {
          this.isSaving.set(false);
          this.isModalOpen.set(false);
          this.loadCustomers();
        },
        error: (err) => {
          console.error('Update customer error:', err);
          this.modalError.set('ग्राहक माहिती अद्ययावत करताना त्रुटी आली.');
          this.isSaving.set(false);
        },
      });
    }
  }

  protected deleteCustomer(customer: CustomerRecord): void {
    this.customerService.deleteCustomer(customer.customerId).subscribe({
      next: () => {
        this.customers.update((list) => list.filter((c) => c.customerId !== customer.customerId));
      },
      error: (err) => {
        console.error('Delete customer error:', err);
        this.errorMessage.set('ग्राहक हटवताना त्रुटी आली.');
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

  private createEmptyForm(): CustomerPayload {
    return {
      customerName: '',
      phoneNumber: '',
      address: '',
      email: '',
      notes: '',
    };
  }
}
