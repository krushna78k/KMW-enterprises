using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using shree.Data;
using shree.Models;

namespace shree.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class PurchasesController : ControllerBase
    {
        private readonly AppDbContext _context;

        public PurchasesController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetPurchases()
        {
            var purchases = await _context.Purchases
                .AsNoTracking()
                .Include(p => p.Product)
                .OrderByDescending(p => p.PurchaseDate)
                .ThenByDescending(p => p.PurchaseId)
                .Select(p => new
                {
                    p.PurchaseId,
                    p.ProductId,
                    productName = p.Product != null ? p.Product.ProductName : string.Empty,
                    brandName = p.Product != null ? p.Product.BrandName : string.Empty,
                    p.SupplierName,
                    p.InvoiceNumber,
                    p.Quantity,
                    p.UnitPrice,
                    p.TotalAmount,
                    p.PurchaseDate,
                    p.Notes
                })
                .ToListAsync();

            return Ok(purchases);
        }

        [HttpPost]
        public async Task<IActionResult> AddPurchase(Purchase purchase)
        {
            var product = await _context.Products.FindAsync(purchase.ProductId);
            if (product == null)
            {
                return NotFound("Selected product not found.");
            }

            purchase.TotalAmount = purchase.Quantity * purchase.UnitPrice;
            if (purchase.PurchaseDate == default)
            {
                purchase.PurchaseDate = DateTime.UtcNow;
            }

            // Update product stock and latest purchase price
            product.Quantity += purchase.Quantity;
            product.PurchasePrice = purchase.UnitPrice;

            _context.Purchases.Add(purchase);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                purchase.PurchaseId,
                purchase.ProductId,
                productName = product.ProductName,
                brandName = product.BrandName,
                purchase.SupplierName,
                purchase.InvoiceNumber,
                purchase.Quantity,
                purchase.UnitPrice,
                purchase.TotalAmount,
                purchase.PurchaseDate,
                purchase.Notes
            });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeletePurchase(int id)
        {
            var purchase = await _context.Purchases.FindAsync(id);
            if (purchase == null)
            {
                return NotFound("Purchase record not found.");
            }

            var product = await _context.Products.FindAsync(purchase.ProductId);
            if (product != null)
            {
                product.Quantity = Math.Max(0, product.Quantity - purchase.Quantity);
            }

            _context.Purchases.Remove(purchase);
            await _context.SaveChangesAsync();

            return Ok("Purchase deleted successfully");
        }
    }
}
