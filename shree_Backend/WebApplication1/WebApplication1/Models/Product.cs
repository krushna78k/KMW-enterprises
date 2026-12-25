
using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace shree.Models
{
    public class Product
    {
        [Key]
        public int ProductId { get; set; }
        [Required(ErrorMessage = "Product Name is required")]
        public string ProductName { get; set; } = string.Empty;

        public string AnimalCategory { get; set; } = string.Empty;

        public string BrandName { get; set; } = string.Empty;
        [Range(0.01, 99999999, ErrorMessage = "Purchase Price must be greater than 0")]
        [Precision(18, 2)]
        public decimal PurchasePrice { get; set; }
        [Range(0.01, 99999999, ErrorMessage = "Selling Price must be greater than 0")]
        [Precision(18, 2)]
        public decimal SellingPrice { get; set; }
        [Range(0, 1000000, ErrorMessage = "Quantity cannot be negative")]
        public int Quantity { get; set; }

        public DateTime? ExpiryDate { get; set; }

        public string? ImagePath { get; set; }
    }
}
