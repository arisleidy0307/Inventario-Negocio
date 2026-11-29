using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Inventario.Datos.Migraciones
{
    /// <summary>
    /// H-08: <c>Estado</c> de órdenes y solicitudes y <c>Stock</c> de productos pasan a ser tokens de concurrencia.
    /// No cambia ninguna tabla: EF Core solo agrega esas columnas a la condición WHERE de cada UPDATE. La migración
    /// existe para que la instantánea del modelo quede al día.
    /// </summary>
    public partial class EstadosConControlDeConcurrencia : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {

        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {

        }
    }
}
