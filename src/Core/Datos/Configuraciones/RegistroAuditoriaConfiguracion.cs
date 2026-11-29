using Inventario.Core.Auditoria;
using Inventario.Core.Dominio;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Inventario.Core.Datos.Configuraciones;

public class RegistroAuditoriaConfiguracion : IEntityTypeConfiguration<RegistroAuditoria>
{
    public const string NombreTriggerSoloAgregar = "TR_RegistrosAuditoria_SoloAgregar";

    public void Configure(EntityTypeBuilder<RegistroAuditoria> b)
    {
        // RF-AUD-06: en SQL Server, un trigger rechaza cualquier UPDATE o DELETE sobre la tabla (ver la migración
        // HistorialAuditoria). Se declara aquí para que EF Core sepa que la tabla tiene un trigger.
        b.ToTable("RegistrosAuditoria", t => t.HasTrigger(NombreTriggerSoloAgregar));
        // RF-AUD-01: ningún campo puede faltar; la base tampoco acepta un registro incompleto.
        b.Property(r => r.Accion).HasMaxLength(RegistroAuditoria.LongitudMaximaAccion).IsRequired();
        b.Property(r => r.Entidad).HasMaxLength(RegistroAuditoria.LongitudMaximaEntidad).IsRequired();
        b.Property(r => r.ValorAnterior).IsRequired();
        b.Property(r => r.ValorNuevo).IsRequired();
        b.HasOne<Usuario>().WithMany().HasForeignKey(r => r.UsuarioId).OnDelete(DeleteBehavior.Restrict);

        // Los filtros de la consulta (RF-AUD-07)
        b.HasIndex(r => r.Fecha);
        b.HasIndex(r => new { r.Entidad, r.EntidadId });
    }
}
