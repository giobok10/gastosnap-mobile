using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using GastoSnap.Api.Data;
using GastoSnap.Api.DTOs;
using GastoSnap.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;

namespace GastoSnap.Api.Controllers;

[ApiController]
[Route("auth")]
public class AuthController(
    AppDbContext db,
    IPasswordHasher<Usuario> hasher,
    IConfiguration config) : ControllerBase
{
    [HttpPost("registro")]
    public async Task<IActionResult> Registro([FromBody] RegistroRequest req)
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(req.Nombre))
            errors["nombre"] = ["El nombre es obligatorio."];

        if (string.IsNullOrWhiteSpace(req.Email) || !req.Email.Contains('@') || !req.Email.Contains('.'))
            errors["email"] = ["Debe ingresar un correo válido."];

        if (string.IsNullOrWhiteSpace(req.Password) || req.Password.Length < 6)
            errors["password"] = ["La contraseña debe tener al menos 6 caracteres."];

        if (errors.Count > 0)
            return UnprocessableEntity(new { message = "Datos de registro inválidos.", errors });

        var emailNormalized = req.Email.Trim().ToLowerInvariant();
        var exists = await db.Usuarios.AnyAsync(u => u.Email == emailNormalized);
        if (exists)
            return Conflict(new { message = "El correo ya está registrado." });

        var usuario = new Usuario
        {
            Nombre = req.Nombre.Trim(),
            Email = emailNormalized,
            FechaRegistro = DateTime.UtcNow
        };
        usuario.PasswordHash = hasher.HashPassword(usuario, req.Password);

        db.Usuarios.Add(usuario);
        await db.SaveChangesAsync();

        var token = GenerarJwt(usuario);
        return Created("/auth/registro", new AuthResponse(token, usuario.Id, usuario.Nombre, usuario.Email));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest req)
    {
        if (string.IsNullOrWhiteSpace(req.Email) || string.IsNullOrWhiteSpace(req.Password))
            return UnprocessableEntity(new { message = "Correo y contraseña obligatorios." });

        var emailNormalized = req.Email.Trim().ToLowerInvariant();
        var usuario = await db.Usuarios.FirstOrDefaultAsync(u => u.Email == emailNormalized);
        if (usuario is null)
            return Unauthorized(new { message = "Credenciales inválidas." });

        var verification = hasher.VerifyHashedPassword(usuario, usuario.PasswordHash, req.Password);
        if (verification == PasswordVerificationResult.Failed)
            return Unauthorized(new { message = "Credenciales inválidas." });

        var token = GenerarJwt(usuario);
        return Ok(new AuthResponse(token, usuario.Id, usuario.Nombre, usuario.Email));
    }

    private string GenerarJwt(Usuario usuario)
    {
        var secretKey = config["Jwt:Key"] ?? "GastoSnapClaveSecretaSuperSegura2026_1234567890!";
        var issuer = config["Jwt:Issuer"] ?? "GastoSnap.Api";
        var audience = config["Jwt:Audience"] ?? "GastoSnap.Mobile";

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, usuario.Id.ToString()),
            new Claim(JwtRegisteredClaimNames.Sub, usuario.Id.ToString()),
            new Claim(ClaimTypes.Name, usuario.Nombre),
            new Claim(JwtRegisteredClaimNames.Email, usuario.Email)
        };

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            expires: DateTime.UtcNow.AddDays(7),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}