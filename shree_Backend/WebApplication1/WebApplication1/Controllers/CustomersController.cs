using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using shree.Data;
using shree.Models;

namespace shree.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class CustomersController : ControllerBase
    {
        private readonly AppDbContext _context;

        public CustomersController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public async Task<IActionResult> GetCustomers()
        {
            var customers = await _context.Customers
                .AsNoTracking()
                .OrderByDescending(c => c.CustomerId)
                .ToListAsync();

            var bills = await _context.Bills
                .AsNoTracking()
                .Select(b => new
                {
                    b.CustomerName,
                    b.CustomerPhone,
                    b.TotalAmount,
                    b.PaymentStatus
                })
                .ToListAsync();

            var result = customers.Select(c =>
            {
                var matchingBills = bills.Where(b =>
                    (!string.IsNullOrWhiteSpace(c.PhoneNumber) &&
                     !string.IsNullOrWhiteSpace(b.CustomerPhone) &&
                     string.Equals(b.CustomerPhone.Trim(), c.PhoneNumber.Trim(), StringComparison.OrdinalIgnoreCase))
                    || string.Equals(b.CustomerName.Trim(), c.CustomerName.Trim(), StringComparison.OrdinalIgnoreCase)
                ).ToList();

                return new
                {
                    c.CustomerId,
                    c.CustomerName,
                    c.PhoneNumber,
                    c.Address,
                    c.Email,
                    c.Notes,
                    c.CreatedAt,
                    totalBills = matchingBills.Count,
                    totalSpent = matchingBills.Sum(b => b.TotalAmount),
                    pendingAmount = matchingBills
                        .Where(b => b.PaymentStatus == "बाकी")
                        .Sum(b => b.TotalAmount)
                };
            });

            return Ok(result);
        }

        [HttpPost]
        public async Task<IActionResult> AddCustomer(Customer customer)
        {
            customer.CustomerName = customer.CustomerName.Trim();
            customer.PhoneNumber = customer.PhoneNumber.Trim();
            customer.CreatedAt = DateTime.UtcNow;

            _context.Customers.Add(customer);
            await _context.SaveChangesAsync();

            return Ok(new
            {
                customer.CustomerId,
                customer.CustomerName,
                customer.PhoneNumber,
                customer.Address,
                customer.Email,
                customer.Notes,
                customer.CreatedAt,
                totalBills = 0,
                totalSpent = 0m,
                pendingAmount = 0m
            });
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateCustomer(int id, Customer customer)
        {
            var existing = await _context.Customers.FindAsync(id);
            if (existing == null)
            {
                return NotFound("Customer not found.");
            }

            existing.CustomerName = customer.CustomerName.Trim();
            existing.PhoneNumber = customer.PhoneNumber.Trim();
            existing.Address = string.IsNullOrWhiteSpace(customer.Address) ? null : customer.Address.Trim();
            existing.Email = string.IsNullOrWhiteSpace(customer.Email) ? null : customer.Email.Trim();
            existing.Notes = string.IsNullOrWhiteSpace(customer.Notes) ? null : customer.Notes.Trim();

            await _context.SaveChangesAsync();

            return Ok(existing);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteCustomer(int id)
        {
            var existing = await _context.Customers.FindAsync(id);
            if (existing == null)
            {
                return NotFound("Customer not found.");
            }

            _context.Customers.Remove(existing);
            await _context.SaveChangesAsync();

            return Ok("Customer deleted successfully.");
        }
    }
}
