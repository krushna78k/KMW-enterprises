using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using shree.Data;
using shree.Models;

namespace shree.Controllers
{
    public class CreateBillItemRequest
    {
        [Required]
        public int ProductId { get; set; }

        [Range(1, 1000000)]
        public int Quantity { get; set; }

        public decimal? UnitPrice { get; set; }
    }

    public class CreateBillRequest
    {
        [Required(ErrorMessage = "Customer Name is required")]
        public string CustomerName { get; set; } = string.Empty;

        public string? CustomerPhone { get; set; }

        public string PaymentStatus { get; set; } = "पूर्ण";

        public DateTime? BillDate { get; set; }

        [Required]
        [MinLength(1, ErrorMessage = "At least one item is required")]
        public List<CreateBillItemRequest> Items { get; set; } = new();
    }

    [Route("api/[controller]")]
    [ApiController]
    public class BillsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public BillsController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetBills()
        {
            var bills = await _context.Bills
                .AsNoTracking()
                .Include(b => b.Items)
                    .ThenInclude(i => i.Product)
                .OrderByDescending(b => b.BillDate)
                .ThenByDescending(b => b.BillId)
                .Select(b => new
                {
                    b.BillId,
                    b.BillNumber,
                    b.CustomerName,
                    b.CustomerPhone,
                    b.BillDate,
                    b.TotalAmount,
                    b.PaymentStatus,
                    items = b.Items.Select(i => new
                    {
                        i.BillItemId,
                        i.ProductId,
                        productName = i.Product != null ? i.Product.ProductName : string.Empty,
                        i.Quantity,
                        i.UnitPrice,
                        i.LineTotal
                    }).ToList()
                })
                .ToListAsync();

            return Ok(bills);
        }

        [HttpPost]
        public async Task<IActionResult> CreateBill(CreateBillRequest request)
        {
            if (request.Items == null || request.Items.Count == 0)
            {
                return BadRequest("At least one product item is required.");
            }

            var productIds = request.Items.Select(i => i.ProductId).Distinct().ToList();
            var products = await _context.Products
                .Where(p => productIds.Contains(p.ProductId))
                .ToDictionaryAsync(p => p.ProductId);

            // Aggregate requested quantities per product to validate stock accurately
            var requestedByProduct = request.Items
                .GroupBy(i => i.ProductId)
                .ToDictionary(g => g.Key, g => g.Sum(x => x.Quantity));

            foreach (var kvp in requestedByProduct)
            {
                if (!products.TryGetValue(kvp.Key, out var product))
                {
                    return NotFound($"Product ID {kvp.Key} not found.");
                }

                if (product.Quantity < kvp.Value)
                {
                    return BadRequest(
                        $"Insufficient stock for {product.ProductName}. Available: {product.Quantity}, Requested: {kvp.Value}."
                    );
                }
            }

            var lastBillId = await _context.Bills.MaxAsync(b => (int?)b.BillId) ?? 0;

            var bill = new Bill
            {
                BillNumber = $"INV-{1001 + lastBillId}",
                CustomerName = request.CustomerName.Trim(),
                CustomerPhone = string.IsNullOrWhiteSpace(request.CustomerPhone) ? null : request.CustomerPhone.Trim(),
                PaymentStatus = string.IsNullOrWhiteSpace(request.PaymentStatus) ? "पूर्ण" : request.PaymentStatus.Trim(),
                BillDate = request.BillDate ?? DateTime.UtcNow,
                Items = new List<BillItem>()
            };

            foreach (var itemReq in request.Items)
            {
                var product = products[itemReq.ProductId];
                var unitPrice = itemReq.UnitPrice.HasValue && itemReq.UnitPrice.Value > 0
                    ? itemReq.UnitPrice.Value
                    : product.SellingPrice;
                var lineTotal = unitPrice * itemReq.Quantity;

                // Decrement product stock
                product.Quantity -= itemReq.Quantity;

                bill.Items.Add(new BillItem
                {
                    ProductId = product.ProductId,
                    Quantity = itemReq.Quantity,
                    UnitPrice = unitPrice,
                    LineTotal = lineTotal
                });
            }

            bill.TotalAmount = bill.Items.Sum(i => i.LineTotal);

            _context.Bills.Add(bill);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                bill.BillId,
                bill.BillNumber,
                bill.CustomerName,
                bill.CustomerPhone,
                bill.BillDate,
                bill.TotalAmount,
                bill.PaymentStatus,
                items = bill.Items.Select(i => new
                {
                    i.BillItemId,
                    i.ProductId,
                    productName = products[i.ProductId].ProductName,
                    i.Quantity,
                    i.UnitPrice,
                    i.LineTotal
                }).ToList()
            });
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteBill(int id)
        {
            var bill = await _context.Bills
                .Include(b => b.Items)
                .FirstOrDefaultAsync(b => b.BillId == id);

            if (bill == null)
            {
                return NotFound("Bill not found.");
            }

            var productIds = bill.Items.Select(i => i.ProductId).Distinct().ToList();
            var products = await _context.Products
                .Where(p => productIds.Contains(p.ProductId))
                .ToDictionaryAsync(p => p.ProductId);

            // Restore stock when bill is deleted
            foreach (var item in bill.Items)
            {
                if (products.TryGetValue(item.ProductId, out var product))
                {
                    product.Quantity += item.Quantity;
                }
            }

            _context.Bills.Remove(bill);
            await _context.SaveChangesAsync();

            return Ok("Bill deleted and stock restored.");
        }
    }
}
