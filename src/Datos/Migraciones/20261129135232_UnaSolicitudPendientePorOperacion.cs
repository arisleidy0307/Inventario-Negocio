using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Inventario.Datos.Migraciones
{
    /// <inheritdoc />
    public partial class UnaSolicitudPendientePorOperacion : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // H-05: antes de exigir una sola solicitud Pendiente por usuario y operación, se cierran las duplicadas que
            // ya hubiera (se conserva la más antigua). Así la migración también se aplica sobre una base con datos.
            migrationBuilder.Sql(@"
WITH Duplicadas AS (
    SELECT Id, ROW_NUMBER() OVER (PARTITION BY SolicitanteId, Operacion ORDER BY Id) AS Orden
    FROM SolicitudesPermiso
    WHERE Estado = 'Pendiente'
)
UPDATE s
SET Estado = 'Rechazada',
    MotivoRechazo = N'Solicitud duplicada: se creó al mismo tiempo que otra igual.',
    FechaRechazo = SYSUTCDATETIME()
FROM SolicitudesPermiso s
JOIN Duplicadas d ON d.Id = s.Id
WHERE d.Orden > 1;");

            migrationBuilder.DropIndex(
                name: "IX_SolicitudesPermiso_SolicitanteId",
                table: "SolicitudesPermiso");

            migrationBuilder.CreateIndex(
                name: "IX_SolicitudesPermiso_UnaPendientePorOperacion",
                table: "SolicitudesPermiso",
                columns: new[] { "SolicitanteId", "Operacion" },
                unique: true,
                filter: "[Estado] = 'Pendiente'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_SolicitudesPermiso_UnaPendientePorOperacion",
                table: "SolicitudesPermiso");

            migrationBuilder.CreateIndex(
                name: "IX_SolicitudesPermiso_SolicitanteId",
                table: "SolicitudesPermiso",
                column: "SolicitanteId");
        }
    }
}
