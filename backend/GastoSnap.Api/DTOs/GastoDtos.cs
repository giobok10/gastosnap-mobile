namespace GastoSnap.Api.DTOs;

public record GastoDto(
    int Id,
    string Descripcion,
    decimal Monto,
    string Categoria,
    DateTime Fecha,
    string? Nota,
    string? FotoUrl
);

public record GastosListResponse(List<GastoDto> Gastos, decimal TotalAcumulado);