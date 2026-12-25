import { isPlatformBrowser } from '@angular/common';
import { Component, OnInit, PLATFORM_ID, inject, signal } from '@angular/core';
import { ReportService, ReportsSummary } from '../services/report.service';

@Component({
  imports: [],
  selector: 'app-reports',
  styleUrl: './reports.css',
  templateUrl: './reports.html',
})
export class Reports implements OnInit {
  private readonly reportService = inject(ReportService);
  private readonly platformId = inject(PLATFORM_ID);

  protected readonly isLoading = signal<boolean>(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly report = signal<ReportsSummary>({
    totalSalesRevenue: 0,
    totalPurchaseCost: 0,
    estimatedGrossProfit: 0,
    pendingBillsAmount: 0,
    totalBillsCount: 0,
    totalPurchasesCount: 0,
    totalProductsCount: 0,
    totalStockUnits: 0,
    lowStockCount: 0,
    customersCount: 0,
    suppliersCount: 0,
    topSellingProducts: [],
    categoryBreakdown: [],
    lowStockProducts: [],
  });

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      this.loadReports();
    }
  }

  protected loadReports(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.reportService.getReports().subscribe({
      next: (data) => {
        this.report.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Reports API error:', err);
        this.errorMessage.set(
          'रिपोर्ट्स लोड करता आले नाहीत. कृपया ASP.NET API (http://localhost:5239) सुरू असल्याची खात्री करा.'
        );
        this.isLoading.set(false);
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
}
