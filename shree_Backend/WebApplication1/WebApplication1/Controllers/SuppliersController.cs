using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using shree.Data;
using shree.Models;

namespace shree.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SuppliersController : ControllerBase
    {
        private readonly AppDbContext _context;

        public SuppliersController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public async Task<IActionResult> GetSuppliers()
        {
            var suppliers = await _context.Suppliers
                .AsNoTracking()
                .OrderByDescending(s => s.SupplierId)
                .ToListAsync();

            var purchases = await _context.Purchases
                .AsNoTracking()
                .Select(p => new
                {
                    p.SupplierName,
                    p.Quantity,
                    p.TotalAmount
                })
                .ToListAsync();

            var result = suppliers.Select(s =>
            {
                var matchingPurchases = purchases.Where(p =>
                    string.Equals(p.SupplierName.Trim(), s.SupplierName.Trim(), StringComparison.OrdinalIgnoreCase)
                ).ToList();

                return new
                {
                    s.SupplierId,
                    s.SupplierName,
                    s.PhoneNumber,
                    s.Address,
                    s.GstNumber,
                    s.Notes,
                    s.CreatedAt,
                    totalPurchases = matchingPurchases.Count,
                    totalUnitsSupplied = matchingPurchases.Sum(p => p.Quantity),
                    totalPurchaseAmount = matchingPurchases.Sum(p => p.TotalAmount)
                };
            });

            return Ok(result);
        }

        [HttpPost]
        public async Task<IActionResult> AddSupplier(Supplier supplier)
        {
            supplier.SupplierName = supplier.SupplierName.Trim();
            supplier.PhoneNumber = supplier.PhoneNumber.Trim();
            supplier.CreatedAt = DateTime.UtcNow;

            _context.Suppliers.Add(supplier);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                supplier.SupplierId,
                supplier.SupplierName,
                supplier.PhoneNumber,
                supplier.Address,
                supplier.GstNumber,
                supplier.Notes,
                supplier.CreatedAt,
                totalPurchases = 0,
                totalUnitsSupplied = 0,
                totalPurchaseAmount = 0m
            });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateSupplier(int id, Supplier supplier)
        {
            var existing = await _context.Suppliers.FindAsync(id);
            if (existing == null)
            {
                return NotFound("Supplier not found.");
            }

            existing.SupplierName = supplier.SupplierName.Trim();
            existing.PhoneNumber = supplier.PhoneNumber.Trim();
            existing.Address = string.IsNullOrWhiteSpace(supplier.Address) ? null : supplier.Address.Trim();
            existing.GstNumber = string.IsNullOrWhiteSpace(supplier.GstNumber) ? null : supplier.GstNumber.Trim();
            existing.Notes = string.IsNullOrWhiteSpace(supplier.Notes) ? null : supplier.Notes.Trim();

            await _context.SaveChangesAsync();

            return Ok(existing);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteSupplier(int id)
        {
            var existing = await _context.Suppliers.FindAsync(id);
            if (existing == null)
            {
                return NotFound("Supplier not found.");
            }

            _context.Suppliers.Remove(existing);
            await _context.SaveChangesAsync();

            return Ok("Supplier deleted successfully.");
        }
    }
}
