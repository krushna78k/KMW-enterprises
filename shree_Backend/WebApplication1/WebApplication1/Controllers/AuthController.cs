using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;

namespace shree.Controllers
{
    public class LoginRequest
    {
        [Required]
        public string Role { get; set; } = "Admin";

        [Required]
        public string Username { get; set; } = string.Empty;

        [Required]
        public string Password { get; set; } = string.Empty;
    }

    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        [HttpPost("login")]
        public IActionResult Login(LoginRequest request)
        {
            var role = (request.Role ?? string.Empty).Trim();
            var username = (request.Username ?? string.Empty).Trim();
            var password = request.Password ?? string.Empty;

            if (string.Equals(role, "Admin", StringComparison.OrdinalIgnoreCase) &&
                string.Equals(username, "admin", StringComparison.OrdinalIgnoreCase) &&
                password == "admin123")
            {
                return Ok(new
                {
                    role = "Admin",
                    username = "admin",
                    displayName = "अ‍ॅडमिन (Admin)",
                    loggedInAt = DateTime.UtcNow
                });
            }

            if (string.Equals(role, "Manager", StringComparison.OrdinalIgnoreCase) &&
                string.Equals(username, "manager", StringComparison.OrdinalIgnoreCase) &&
                password == "manager123")
            {
                return Ok(new
                {
                    role = "Manager",
                    username = "manager",
                    displayName = "मॅनेजर (Manager)",
                    loggedInAt = DateTime.UtcNow
                });
            }

            return Unauthorized("अवैध युजरनेम किंवा पासवर्ड.");
        }
    }
}
