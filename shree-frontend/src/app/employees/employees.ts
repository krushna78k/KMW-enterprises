import { isPlatformBrowser } from '@angular/common';
import { Component, OnInit, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { EmployeePayload, EmployeeRecord, EmployeeService } from '../services/employee.service';

@Component({
  imports: [FormsModule],
  selector: 'app-employees',
  styleUrl: './employees.css',
  templateUrl: './employees.html',
})
export class Employees implements OnInit {
  private readonly employeeService = inject(EmployeeService);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly employees = signal<EmployeeRecord[]>([]);
  protected readonly searchQuery = signal<string>('');
  protected readonly isLoading = signal<boolean>(false);
  protected readonly isSaving = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly isModalOpen = signal<boolean>(false);
  protected readonly editingEmployeeId = signal<number | null>(null);
  protected readonly modalError = signal<string | null>(null);
  protected formData: EmployeePayload = this.createEmptyForm();

  protected readonly filteredEmployees = computed(() => {
    const query = this.searchQuery().trim().toLowerCase();
    if (!query) {
      return this.employees();
    }

    return this.employees().filter(
      (e) =>
        e.employeeName.toLowerCase().includes(query) ||
        e.role.toLowerCase().includes(query) ||
        e.phoneNumber.toLowerCase().includes(query)
    );
  });

  protected readonly activeCount = computed(() =>
    this.employees().filter((e) => e.isActive).length
  );

  protected readonly totalMonthlySalary = computed(() =>
    this.employees()
      .filter((e) => e.isActive)
      .reduce((sum, e) => sum + (e.salary ?? 0), 0)
  );

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadEmployees();
    }
  }

  protected loadEmployees(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.employeeService.getEmployees().subscribe({
      next: (data) => {
        this.employees.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Employees API error:', err);
        this.errorMessage.set(
          'कर्मचारी यादी लोड करता आली नाही. कृपया ASP.NET API (http://localhost:5239) सुरू असल्याची खात्री करा.'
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
    this.editingEmployeeId.set(null);
    this.modalError.set(null);
    this.formData = this.createEmptyForm();
    this.isModalOpen.set(true);
  }

  protected openEditModal(emp: EmployeeRecord): void {
    this.editingEmployeeId.set(emp.employeeId);
    this.modalError.set(null);
    this.formData = {
      employeeName: emp.employeeName,
      role: emp.role,
      phoneNumber: emp.phoneNumber,
      salary: emp.salary,
      joiningDate: emp.joiningDate ? emp.joiningDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
      isActive: emp.isActive,
      notes: emp.notes ?? '',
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

  protected saveEmployee(): void {
    const employeeName = (this.formData.employeeName ?? '').trim();
    const salary = Number(this.formData.salary ?? 0);

    if (!employeeName) {
      this.modalError.set('कृपया कर्मचाऱ्याचे नाव भरा.');
      return;
    }
    if (!Number.isFinite(salary) || salary < 0) {
      this.modalError.set('पगार 0 किंवा त्यापेक्षा जास्त असणे आवश्यक आहे.');
      return;
    }

    const payload: EmployeePayload = {
      employeeName,
      role: (this.formData.role ?? '').trim(),
      phoneNumber: (this.formData.phoneNumber ?? '').trim(),
      salary,
      joiningDate: this.formData.joiningDate || new Date().toISOString().slice(0, 10),
      isActive: Boolean(this.formData.isActive),
      notes: (this.formData.notes ?? '').trim() || null,
    };

    this.isSaving.set(true);
    this.modalError.set(null);
    const editId = this.editingEmployeeId();

    if (editId === null) {
      this.employeeService.addEmployee(payload).subscribe({
        next: () => {
          this.isSaving.set(false);
          this.isModalOpen.set(false);
          this.loadEmployees();
        },
        error: (err) => {
          console.error('Add employee error:', err);
          this.modalError.set(
            err?.status === 0
              ? 'बॅकएंड सर्व्हरशी संपर्क होऊ शकला नाही (http://localhost:5239).'
              : 'कर्मचारी जोडताना त्रुटी आली.'
          );
          this.isSaving.set(false);
        },
      });
    } else {
      this.employeeService.updateEmployee(editId, payload).subscribe({
        next: () => {
          this.isSaving.set(false);
          this.isModalOpen.set(false);
          this.loadEmployees();
        },
        error: (err) => {
          console.error('Update employee error:', err);
          this.modalError.set('कर्मचारी माहिती अद्ययावत करताना त्रुटी आली.');
          this.isSaving.set(false);
        },
      });
    }
  }

  protected deleteEmployee(emp: EmployeeRecord): void {
    this.employeeService.deleteEmployee(emp.employeeId).subscribe({
      next: () => {
        this.employees.update((list) => list.filter((e) => e.employeeId !== emp.employeeId));
      },
      error: (err) => {
        console.error('Delete employee error:', err);
        this.errorMessage.set('कर्मचारी हटवताना त्रुटी आली.');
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

  private createEmptyForm(): EmployeePayload {
    return {
      employeeName: '',
      role: '',
      phoneNumber: '',
      salary: 0,
      joiningDate: new Date().toISOString().slice(0, 10),
      isActive: true,
      notes: '',
    };
  }
}
