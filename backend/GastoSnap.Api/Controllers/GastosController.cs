using System.Globalization;
using System.Security.Claims;
using GastoSnap.Api.Data;
using GastoSnap.Api.DTOs;
using GastoSnap.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace GastoSnap.Api.Controllers;

[ApiController]
[Route("gastos")]
[Authorize]
public class GastosController(AppDbContext db, IWebHostEnvironment env) : ControllerBase
{
    private static readonly HashSet<string> CategoriasValidas = new(StringComparer.OrdinalIgnoreCase)
    {
        "Alimentación", "Alimentacion", "Transporte", "Servicios", "Entretenimiento", "Otros"
    };

    private static readonly HashSet<string> ExtensionesPermitidas = new(StringComparer.OrdinalIgnoreCase)
    {
        ".jpg", ".jpeg", ".png", ".webp"
    };

    private int? GetUserId()
    {
        var raw = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return int.TryParse(raw, out var id) ? id : null;
    }

    [HttpPost]
    [Consumes("multipart/form-data", "application/json")]
    public async Task<IActionResult> Crear()
    {
        var userId = GetUserId();
        if (userId is null) return Unauthorized();

        string? descripcion = null;
        decimal monto = 0;
        string? categoria = null;
        DateTime? fecha = null;
        string? nota = null;
        IFormFile? foto = null;

        if (Request.HasFormContentType)
        {
            var form = await Request.ReadFormAsync();
            descripcion = form["descripcion"].FirstOrDefault();
            decimal.TryParse(form["monto"].FirstOrDefault(), NumberStyles.Any, CultureInfo.InvariantCulture, out monto);
            categoria = form["categoria"].FirstOrDefault();
            if (DateTime.TryParse(form["fecha"].FirstOrDefault(), out var f)) fecha = f;
            nota = form["nota"].FirstOrDefault();
            foto = form.Files.GetFile("foto") ?? form.Files.FirstOrDefault();
        }
        else if (Request.HasJsonContentType())
        {
            var body = await Request.ReadFromJsonAsync<GastoJsonInput>();
            if (body is not null)
            {
                descripcion = body.Descripcion;
                monto = body.Monto;
                categoria = body.Categoria;
                fecha = body.Fecha;
                nota = body.Nota;
            }
        }

        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(descripcion) || descripcion.Trim().Length < 3 || descripcion.Trim().Length > 50)
            errors["descripcion"] = ["La descripción debe tener entre 3 y 50 caracteres."];
        if (monto <= 0 || decimal.Round(monto, 2) != monto)
            errors["monto"] = ["El monto debe ser mayor que 0 con máximo 2 decimales."];
        if (string.IsNullOrWhiteSpace(categoria) || !CategoriasValidas.Contains(categoria.Trim()))
            errors["categoria"] = ["Categoría no válida."];
        if (fecha is null)
            errors["fecha"] = ["La fecha es obligatoria."];
        else if (fecha.Value.Date > DateTime.UtcNow.Date)
            errors["fecha"] = ["La fecha no puede ser futura."];

        var cat = categoria?.Trim() ?? "";
        if (cat.Equals("Alimentacion", StringComparison.OrdinalIgnoreCase))
            cat = "Alimentación";

        if (nota is { Length: > 150 })
            errors["nota"] = ["La nota no puede exceder 150 caracteres."];
        if (cat.Equals("Otros", StringComparison.OrdinalIgnoreCase) && string.IsNullOrWhiteSpace(nota))
            errors["nota"] = ["La nota es obligatoria cuando la categoría es Otros."];
        if (monto >= 100m && (foto is null || foto.Length == 0))
            errors["foto"] = ["La fotografía del recibo es obligatoria para montos >= Q100.00."];

        if (errors.Count > 0)
            return UnprocessableEntity(new { message = "Error de validación.", errors });

        string? fotoUrl = null;
        if (foto is not null && foto.Length > 0)
        {
            var ext = Path.GetExtension(foto.FileName);
            if (string.IsNullOrWhiteSpace(ext)) ext = ".jpg";
            if (!ExtensionesPermitidas.Contains(ext))
                return UnprocessableEntity(new { message = "Formato de imagen no permitido." });

            var fileName = $"{userId.Value}_{Guid.NewGuid():N}{ext.ToLowerInvariant()}";
            var webRoot = env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");
            var folder = Path.Combine(webRoot, "uploads");
            Directory.CreateDirectory(folder);

            var fullPath = Path.Combine(folder, fileName);
            await using var stream = System.IO.File.Create(fullPath);
            await foto.CopyToAsync(stream);

            fotoUrl = $"{Request.Scheme}://{Request.Host}/uploads/{fileName}";
        }

        var gasto = new Gasto
        {
            UsuarioId = userId.Value,
            Descripcion = descripcion!.Trim(),
            Monto = decimal.Round(monto, 2),
            Categoria = cat,
            Fecha = fecha!.Value,
            Nota = string.IsNullOrWhiteSpace(nota) ? null : nota.Trim(),
            FotoUrl = fotoUrl
        };

        db.Gastos.Add(gasto);
        await db.SaveChangesAsync();

        return Created($"/gastos/{gasto.Id}", ToDto(gasto));
    }

    [HttpGet]
    public async Task<IActionResult> Listar([FromQuery] string? categoria)
    {
        var userId = GetUserId();
        if (userId is null) return Unauthorized();

        var query = db.Gastos.Where(g => g.UsuarioId == userId.Value);

        if (!string.IsNullOrWhiteSpace(categoria) && !categoria.Equals("Todas", StringComparison.OrdinalIgnoreCase))
        {
            var cat = categoria.Trim().ToLowerInvariant();
            query = query.Where(g => g.Categoria.ToLower() == cat);
        }

        var gastos = await query
            .OrderByDescending(g => g.Fecha)
            .ThenByDescending(g => g.Id)
            .Select(g => ToDto(g))
            .ToListAsync();

        var total = decimal.Round(gastos.Sum(x => x.Monto), 2);
        return Ok(new GastosListResponse(gastos, total));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Eliminar(int id)
    {
        var userId = GetUserId();
        if (userId is null) return Unauthorized();

        var gasto = await db.Gastos.FirstOrDefaultAsync(g => g.Id == id);
        if (gasto is null)
            return NotFound(new { message = "Gasto no encontrado." });

        if (gasto.UsuarioId != userId.Value)
            return Forbid();

        if (!string.IsNullOrWhiteSpace(gasto.FotoUrl))
        {
            var path = Uri.TryCreate(gasto.FotoUrl, UriKind.Absolute, out var u) ? u.AbsolutePath : gasto.FotoUrl;
            var fileName = Path.GetFileName(path);
            if (!string.IsNullOrWhiteSpace(fileName))
            {
                var webRoot = env.WebRootPath ?? Path.Combine(env.ContentRootPath, "wwwroot");
                var fullPath = Path.Combine(webRoot, "uploads", fileName);
                if (System.IO.File.Exists(fullPath))
                    System.IO.File.Delete(fullPath);
            }
        }

        db.Gastos.Remove(gasto);
        await db.SaveChangesAsync();
        return NoContent();
    }

    private static GastoDto ToDto(Gasto g) => new(
        g.Id, g.Descripcion, g.Monto, g.Categoria, g.Fecha, g.Nota, g.FotoUrl
    );

    private record GastoJsonInput(string Descripcion, decimal Monto, string Categoria, DateTime Fecha, string? Nota);
}