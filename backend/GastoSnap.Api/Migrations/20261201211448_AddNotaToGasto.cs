using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace GastoSnap.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddNotaToGasto : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Nota",
                table: "Gastos",
                type: "TEXT",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Nota",
                table: "Gastos");
        }
    }
}
