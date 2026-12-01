
using GastoSnap.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace GastoSnap.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options)
    : DbContext(options)
{
    public DbSet<Usuario> Usuarios => Set<Usuario>();

    public DbSet<Gasto> Gastos => Set<Gasto>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Usuario>(entity =>
        {
            entity.HasIndex(u => u.Email).IsUnique();

            entity.Property(u => u.Nombre)
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(u => u.Email)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(u => u.PasswordHash)
                .IsRequired();
        });

        modelBuilder.Entity<Gasto>(entity =>
        {
            entity.Property(g => g.Descripcion)
                .HasMaxLength(200)
                .IsRequired();

            entity.Property(g => g.Categoria)
                .HasMaxLength(80)
                .IsRequired();

            entity.Property(g => g.Monto)
                .HasPrecision(12, 2);

            entity.HasOne(g => g.Usuario)
                .WithMany(u => u.Gastos)
                .HasForeignKey(g => g.UsuarioId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
