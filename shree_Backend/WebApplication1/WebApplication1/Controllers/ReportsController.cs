using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using shree.Data;

namespace shree.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ReportsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ReportsController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public async Task<IActionResult> GetReports()
        {
            var products = await _context.Products.AsNoTracking().ToListAsync();
            var bills = await _context.Bills.AsNoTracking().Include(b => b.Items).ToListAsync();
            var purchases = await _context.Purchases.AsNoTracking().ToListAsync();
            var customersCount = await _context.Customers.AsNoTracking().CountAsync();
            var suppliersCount = await _context.Suppliers.AsNoTracking().CountAsync();

            var totalSalesRevenue = bills.Sum(b => b.TotalAmount);
            var totalPurchaseCost = purchases.Sum(p => p.TotalAmount);
            var pendingBillsAmount = bills
                .Where(b => b.PaymentStatus == "बाकी")
                .Sum(b => b.TotalAmount);

            var productMap = products.ToDictionary(p => p.ProductId);

            var topSellingProducts = bills
                .SelectMany(b => b.Items)
                .GroupBy(i => i.ProductId)
                .Select(g =>
                {
                    productMap.TryGetValue(g.Key, out var product);
                    return new
                    {
                        productId = g.Key,
                        productName = product != null ? product.ProductName : $"Product #{g.Key}",
                        quantitySold = g.Sum(x => x.Quantity),
                        revenue = g.Sum(x => x.LineTotal)
                    };
                })
                .OrderByDescending(x => x.quantitySold)
                .Take(5)
                .ToList();

            var categoryBreakdown = products
                .GroupBy(p => string.IsNullOrWhiteSpace(p.AnimalCategory) ? "इतर" : p.AnimalCategory.Trim())
                .Select(g => new
                {
                    category = g.Key,
                    productCount = g.Count(),
                    totalStock = g.Sum(p => p.Quantity),
                    stockValue = g.Sum(p => p.SellingPrice * p.Quantity)
                })
                .OrderByDescending(x => x.stockValue)
                .ToList();

            var lowStockProducts = products
                .Where(p => p.Quantity < 10)
                .OrderBy(p => p.Quantity)
                .Select(p => new
                {
                    p.ProductId,
                    p.ProductName,
                    p.BrandName,
                    p.Quantity,
                    p.SellingPrice
                })
                .ToList();

            return Ok(new
            {
                totalSalesRevenue,
                totalPurchaseCost,
                estimatedGrossProfit = totalSalesRevenue - totalPurchaseCost,
                pendingBillsAmount,
                totalBillsCount = bills.Count,
                totalPurchasesCount = purchases.Count,
                totalProductsCount = products.Count,
                totalStockUnits = products.Sum(p => p.Quantity),
                lowStockCount = lowStockProducts.Count,
                customersCount,
                suppliersCount,
                topSellingProducts,
                categoryBreakdown,
                lowStockProducts
            });
        }
    }
}
