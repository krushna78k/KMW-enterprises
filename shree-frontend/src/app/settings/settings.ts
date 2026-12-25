import { isPlatformBrowser } from '@angular/common';
import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SettingsService, ShopSettingPayload } from '../services/settings.service';

@Component({
  imports: [FormsModule],
  selector: 'app-settings',
  styleUrl: './settings.css',
  templateUrl: './settings.html',
})
export class Settings implements OnInit {
  private readonly settingsService = inject(SettingsService);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly isLoading = signal<boolean>(false);
  protected readonly isSaving = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successMessage = signal<string | null>(null);

  protected formData: ShopSettingPayload = {
    shopName: 'Kamble Mens Wear (KMW)',
    ownerName: '',
    phoneNumber: '',
    address: '',
    gstNumber: '',
    lowStockThreshold: 10,
    invoicePrefix: 'INV-',
  };

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadSettings();
    }
  }

  protected loadSettings(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.settingsService.getSettings().subscribe({
      next: (data) => {
        this.formData = {
          shopName: data.shopName,
          ownerName: data.ownerName,
          phoneNumber: data.phoneNumber,
          address: data.address,
          gstNumber: data.gstNumber ?? '',
          lowStockThreshold: data.lowStockThreshold,
          invoicePrefix: data.invoicePrefix,
        };
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Settings load error:', err);
        this.errorMessage.set(
          'सेटिंग्स लोड करता आल्या नाहीत. कृपया ASP.NET API (http://localhost:5239) सुरू असल्याची खात्री करा.'
        );
        this.isLoading.set(false);
      },
    });
  }

  protected saveSettings(): void {
    this.isSaving.set(true);
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const payload: ShopSettingPayload = {
      shopName: (this.formData.shopName ?? '').trim() || 'Kamble Mens Wear (KMW)',
      ownerName: (this.formData.ownerName ?? '').trim(),
      phoneNumber: (this.formData.phoneNumber ?? '').trim(),
      address: (this.formData.address ?? '').trim(),
      gstNumber: (this.formData.gstNumber ?? '').trim() || null,
      lowStockThreshold: Math.max(1, Math.floor(Number(this.formData.lowStockThreshold ?? 10))),
      invoicePrefix: (this.formData.invoicePrefix ?? '').trim() || 'INV-',
    };

    this.settingsService.updateSettings(payload).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.successMessage.set('सेटिंग्स यशस्वीरित्या जतन केल्या गेल्या आहेत.');
      },
      error: (err) => {
        console.error('Settings save error:', err);
        this.errorMessage.set('सेटिंग्स जतन करताना त्रुटी आली.');
        this.isSaving.set(false);
      },
    });
  }
}
