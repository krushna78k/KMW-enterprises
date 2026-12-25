using System.ComponentModel.DataAnnotations;
using Microsoft.EntityFrameworkCore;

namespace shree.Models
{
    public class Employee
    {
        [Key]
        public int EmployeeId { get; set; }

        [Required(ErrorMessage = "Employee Name is required")]
        public string EmployeeName { get; set; } = string.Empty;

        public string Role { get; set; } = string.Empty;

        public string PhoneNumber { get; set; } = string.Empty;

        [Precision(18, 2)]
        [Range(0, 99999999, ErrorMessage = "Salary cannot be negative")]
        public decimal Salary { get; set; }

        public DateTime JoiningDate { get; set; } = DateTime.UtcNow;

        public bool IsActive { get; set; } = true;

        public string? Notes { get; set; }
    }
}
