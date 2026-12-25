using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using shree.Data;

namespace shree.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class DashboardController : ControllerBase
    {
        private readonly AppDbContext _context;
        private const int LowStockThreshold = 10;

        public DashboardController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public async Task<IActionResult> GetDashboardSummary()
        {
            var products = await _context.Products
                .AsNoTracking()
                .ToListAsync();

            var lowStockProducts = products
                .Where(p => p.Quantity < LowStockThreshold)
                .OrderBy(p => p.Quantity)
                .ThenBy(p => p.ProductName)
                .ToList();

            var allProducts = products
                .OrderByDescending(p => p.ProductId)
                .ToList();

            var summary = new
            {
                totalProducts = products.Count,
                totalStockQuantity = products.Sum(p => p.Quantity),
                totalInventoryValue = products.Sum(p => p.SellingPrice * p.Quantity),
                totalPurchaseValue = products.Sum(p => p.PurchasePrice * p.Quantity),
                distinctCategories = products
                    .Select(p => p.AnimalCategory?.Trim())
                    .Where(c => !string.IsNullOrEmpty(c))
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .Count(),
                distinctBrands = products
                    .Select(p => p.BrandName?.Trim())
                    .Where(b => !string.IsNullOrEmpty(b))
                    .Distinct(StringComparer.OrdinalIgnoreCase)
                    .Count(),
                lowStockCount = products.Count(p => p.Quantity < LowStockThreshold),
                outOfStockCount = products.Count(p => p.Quantity == 0),
                lowStockProducts,
                allProducts
            };

            return Ok(summary);
        }
    }
}
