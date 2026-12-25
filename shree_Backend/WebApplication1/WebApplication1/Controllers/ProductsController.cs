
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using shree.Data;
using shree.Models;

namespace shree.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ProductsController : ControllerBase
    {
        private readonly AppDbContext _context;

        public ProductsController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public async Task<IActionResult> GetProducts()
        {
            var products = await _context.Products.ToListAsync();

            return Ok(products);
        }

        [HttpPost]
        public async Task<IActionResult> AddProduct(Product product)
        {
            _context.Products.Add(product);

            await _context.SaveChangesAsync();

            return Ok(product);
        }
        [HttpPut("{id}")]
        public async Task<IActionResult> UpdateProduct(int id, Product product)
        {
            var existingProduct = await _context.Products.FindAsync(id);

            if (existingProduct == null)
            {
                return NotFound("Product not found");
            }

            existingProduct.ProductName = product.ProductName;
            existingProduct.AnimalCategory = product.AnimalCategory;
            existingProduct.BrandName = product.BrandName;
            existingProduct.PurchasePrice = product.PurchasePrice;
            existingProduct.SellingPrice = product.SellingPrice;
            existingProduct.Quantity = product.Quantity;
            existingProduct.ExpiryDate = product.ExpiryDate;
            existingProduct.ImagePath = product.ImagePath;

            await _context.SaveChangesAsync();

            return Ok(existingProduct);
        }
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteProduct(int id)
        {
            var product = await _context.Products.FindAsync(id);

            if (product == null)
            {
                return NotFound("Product not found");
            }

            _context.Products.Remove(product);

            await _context.SaveChangesAsync();

            return Ok("Product deleted successfully");
        }
    }
}
