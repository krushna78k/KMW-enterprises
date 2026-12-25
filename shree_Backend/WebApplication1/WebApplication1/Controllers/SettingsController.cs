using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using shree.Data;
using shree.Models;

namespace shree.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SettingsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public SettingsController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public async Task<IActionResult> GetSettings()
        {
            var setting = await _context.ShopSettings.FirstOrDefaultAsync();
            if (setting == null)
            {
                setting = new ShopSetting
                {
                    ShopName = "Kamble Mens Wear (KMW)",
                    LowStockThreshold = 10,
                    InvoicePrefix = "INV-",
                    UpdatedAt = DateTime.UtcNow
                };
                _context.ShopSettings.Add(setting);
                await _context.SaveChangesAsync();
            }

            return Ok(setting);
        }

        [HttpPut]
        public async Task<IActionResult> UpdateSettings(ShopSetting input)
        {
            var setting = await _context.ShopSettings.FirstOrDefaultAsync();
            if (setting == null)
            {
                setting = new ShopSetting();
                _context.ShopSettings.Add(setting);
            }

            setting.ShopName = string.IsNullOrWhiteSpace(input.ShopName) ? "Kamble Mens Wear (KMW)" : input.ShopName.Trim();
            setting.OwnerName = (input.OwnerName ?? string.Empty).Trim();
            setting.PhoneNumber = (input.PhoneNumber ?? string.Empty).Trim();
            setting.Address = (input.Address ?? string.Empty).Trim();
            setting.GstNumber = string.IsNullOrWhiteSpace(input.GstNumber) ? null : input.GstNumber.Trim();
            setting.LowStockThreshold = input.LowStockThreshold < 1 ? 10 : input.LowStockThreshold;
            setting.InvoicePrefix = string.IsNullOrWhiteSpace(input.InvoicePrefix) ? "INV-" : input.InvoicePrefix.Trim();
            setting.UpdatedAt = DateTime.UtcNow;

            await _context.SaveChangesAsync();

            return Ok(setting);
        }
    }
}
