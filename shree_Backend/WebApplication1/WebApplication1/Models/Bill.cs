using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace shree.Models
{
    public class Bill
    {
        [Key]
        public int BillId { get; set; }

        public string BillNumber { get; set; } = string.Empty;

        [Required(ErrorMessage = "Customer Name is required")]
        public string CustomerName { get; set; } = string.Empty;

        public string? CustomerPhone { get; set; }

        public DateTime BillDate { get; set; } = DateTime.UtcNow;

        [Precision(18, 2)]
        public decimal TotalAmount { get; set; }

        public string PaymentStatus { get; set; } = "पूर्ण";

        public List<BillItem> Items { get; set; } = new();
    }
}
