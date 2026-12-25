using System.ComponentModel.DataAnnotations;

namespace shree.Models
{
    public class ShopSetting
    {
        [Key]
        public int SettingId { get; set; }

        [Required]
        public string ShopName { get; set; } = "Kamble Mens Wear (KMW)";

        public string OwnerName { get; set; } = string.Empty;

        public string PhoneNumber { get; set; } = string.Empty;

        public string Address { get; set; } = string.Empty;

        public string? GstNumber { get; set; }

        [Range(1, 10000)]
        public int LowStockThreshold { get; set; } = 10;

        public string InvoicePrefix { get; set; } = "INV-";

        public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    }
}
