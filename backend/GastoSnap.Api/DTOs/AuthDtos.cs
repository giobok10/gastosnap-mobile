namespace GastoSnap.Api.DTOs;

public record RegistroRequest(string Nombre, string Email, string Password);
public record LoginRequest(string Email, string Password);
public record AuthResponse(string Token, int Id, string Nombre, string Email);