using Inventario.Core.Permisos;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Inventario.Core.Datos.Configuraciones;

public class SolicitudPermisoConfiguracion : IEntityTypeConfiguration<SolicitudPermiso>
{
    public const string NombreIndicePendienteUnica = "IX_SolicitudesPermiso_UnaPendientePorOperacion";

    public void Configure(EntityTypeBuilder<SolicitudPermiso> b)
    {
        b.ToTable("SolicitudesPermiso");
        b.Property(s => s.Operacion).HasMaxLength(100).IsRequired();
        b.Property(s => s.Justificacion).HasMaxLength(SolicitudPermiso.LongitudMaximaTexto);
        b.Property(s => s.MotivoRechazo).HasMaxLength(SolicitudPermiso.LongitudMaximaTexto);
        // H-08: la resolución se guarda solo si la solicitud sigue en el estado que se validó.
        b.Property(s => s.Estado).HasConversion<string>().HasMaxLength(20).IsRequired().IsConcurrencyToken();
        b.HasIndex(s => s.Estado);
        // H-05: una sola solicitud Pendiente por usuario y operación, garantizado por la base. La comprobación del
        // servicio no basta cuando llegan dos peticiones al mismo tiempo.
        b.HasIndex(s => new { s.SolicitanteId, s.Operacion })
            .IsUnique()
            .HasFilter("[Estado] = 'Pendiente'")
            .HasDatabaseName(NombreIndicePendienteUnica);
        b.HasOne(s => s.Solicitante).WithMany().HasForeignKey(s => s.SolicitanteId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<Dominio.Usuario>().WithMany().HasForeignKey(s => s.AprobadaPorId).OnDelete(DeleteBehavior.Restrict);
        b.HasOne<Dominio.Usuario>().WithMany().HasForeignKey(s => s.RechazadaPorId).OnDelete(DeleteBehavior.Restrict);
    }
}

public class PermisoUsuarioConfiguracion : IEntityTypeConfiguration<PermisoUsuario>
{
    public void Configure(EntityTypeBuilder<PermisoUsuario> b)
    {
        b.ToTable("PermisosUsuario");
        b.Property(p => p.Operacion).HasMaxLength(100).IsRequired();
        b.HasIndex(p => new { p.UsuarioId, p.Operacion }).IsUnique();
        b.HasOne(p => p.Usuario).WithMany().HasForeignKey(p => p.UsuarioId).OnDelete(DeleteBehavior.Cascade);
        b.HasOne<SolicitudPermiso>().WithMany().HasForeignKey(p => p.SolicitudPermisoId).OnDelete(DeleteBehavior.Restrict);
    }
}
