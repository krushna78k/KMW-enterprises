using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using shree.Data;
using shree.Models;

namespace shree.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class EmployeesController : ControllerBase
    {
        private readonly AppDbContext _context;

        public EmployeesController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        [ResponseCache(Duration = 0, Location = ResponseCacheLocation.None, NoStore = true)]
        public async Task<IActionResult> GetEmployees()
        {
            var employees = await _context.Employees
                .AsNoTracking()
                .OrderByDescending(e => e.EmployeeId)
                .ToListAsync();

            return Ok(employees);
        }

        [HttpPost]
        public async Task<IActionResult> AddEmployee(Employee employee)
        {
            employee.EmployeeName = employee.EmployeeName.Trim();
            employee.Role = employee.Role.Trim();
            employee.PhoneNumber = employee.PhoneNumber.Trim();
            if (employee.JoiningDate == default)
            {
                employee.JoiningDate = DateTime.UtcNow;
            }

            _context.Employees.Add(employee);
            await _context.SaveChangesAsync();

            return Ok(employee);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateEmployee(int id, Employee employee)
        {
            var existing = await _context.Employees.FindAsync(id);
            if (existing == null)
            {
                return NotFound("Employee not found.");
            }

            existing.EmployeeName = employee.EmployeeName.Trim();
            existing.Role = employee.Role.Trim();
            existing.PhoneNumber = employee.PhoneNumber.Trim();
            existing.Salary = employee.Salary;
            existing.JoiningDate = employee.JoiningDate == default ? existing.JoiningDate : employee.JoiningDate;
            existing.IsActive = employee.IsActive;
            existing.Notes = string.IsNullOrWhiteSpace(employee.Notes) ? null : employee.Notes.Trim();

            await _context.SaveChangesAsync();

            return Ok(existing);
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteEmployee(int id)
        {
            var existing = await _context.Employees.FindAsync(id);
            if (existing == null)
            {
                return NotFound("Employee not found.");
            }

            _context.Employees.Remove(existing);
            await _context.SaveChangesAsync();

            return Ok("Employee deleted successfully.");
        }
    }
}
