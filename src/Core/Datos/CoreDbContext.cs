using Inventario.Core.Auditoria;
using Inventario.Core.Documentos;
using Inventario.Core.Dominio;
using Inventario.Core.Notificaciones;
using Inventario.Core.Permisos;
using Microsoft.EntityFrameworkCore;

namespace Inventario.Core.Datos;

/// <summary>
/// Contexto con las entidades del Core. No conoce el módulo de negocio (RD-03):
/// el proyecto Datos lo extiende con las entidades de Negocio.
/// </summary>
public abstract class CoreDbContext : DbContext
{
    protected CoreDbContext(DbContextOptions options) : base(options) { }

    public DbSet<Usuario> Usuarios => Set<Usuario>();
    public DbSet<CodigoVerificacion> CodigosVerificacion => Set<CodigoVerificacion>();
    public DbSet<CorreoEnCola> CorreosEnCola => Set<CorreoEnCola>();
    public DbSet<Sesion> Sesiones => Set<Sesion>();
    public DbSet<SolicitudPermiso> SolicitudesPermiso => Set<SolicitudPermiso>();
    public DbSet<PermisoUsuario> PermisosUsuario => Set<PermisoUsuario>();
    public DbSet<Documento> Documentos => Set<Documento>();
    public DbSet<Notificacion> Notificaciones => Set<Notificacion>();
    public DbSet<RegistroAuditoria> RegistrosAuditoria => Set<RegistroAuditoria>();

    /// <summary>Registros de auditoría que se guardan con el próximo SaveChanges (ver <see cref="AuditoriaEf"/>).</summary>
    private readonly List<Func<RegistroAuditoria>> _auditoriaPendiente = new();

    internal void AgregarAuditoriaPendiente(Func<RegistroAuditoria> crear) => _auditoriaPendiente.Add(crear);

    /// <summary>
    /// Pieza 6: si hay registros de auditoría pendientes, el cambio y sus registros se guardan en UNA transacción.
    /// Primero el cambio (así la base asigna los Id de los datos nuevos) y después los registros. Si cualquiera de
    /// los dos falla, no se guarda ninguno.
    /// </summary>
    public override async Task<int> SaveChangesAsync(bool acceptAllChangesOnSuccess, CancellationToken cancellationToken = default)
    {
        ImpedirCambiosEnHistorial();
        if (_auditoriaPendiente.Count == 0)
            return await base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);

        await using var transaccion = Database.CurrentTransaction is null
            ? await Database.BeginTransactionAsync(cancellationToken)
            : null;
        try
        {
            var cambios = await base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
            PasarAuditoriaAlContexto();
            cambios += await base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
            if (transaccion is not null)
                await transaccion.CommitAsync(cancellationToken);
            return cambios;
        }
        catch
        {
            DescartarAuditoria();
            throw;
        }
    }

    public override int SaveChanges(bool acceptAllChangesOnSuccess)
    {
        ImpedirCambiosEnHistorial();
        if (_auditoriaPendiente.Count == 0)
            return base.SaveChanges(acceptAllChangesOnSuccess);

        using var transaccion = Database.CurrentTransaction is null ? Database.BeginTransaction() : null;
        try
        {
            var cambios = base.SaveChanges(acceptAllChangesOnSuccess);
            PasarAuditoriaAlContexto();
            cambios += base.SaveChanges(acceptAllChangesOnSuccess);
            transaccion?.Commit();
            return cambios;
        }
        catch
        {
            DescartarAuditoria();
            throw;
        }
    }

    /// <summary>RF-AUD-06: un registro del historial solo se agrega; si algo intenta cambiarlo o borrarlo, no se guarda nada.</summary>
    private void ImpedirCambiosEnHistorial()
    {
        if (ChangeTracker.Entries<RegistroAuditoria>().Any(e => e.State is EntityState.Modified or EntityState.Deleted))
            throw new InvalidOperationException("El historial de auditoría no se modifica ni se borra.");
    }

    private void PasarAuditoriaAlContexto()
    {
        foreach (var crear in _auditoriaPendiente)
            RegistrosAuditoria.Add(crear());
        _auditoriaPendiente.Clear();
    }

    /// <summary>Si el guardado falló, sus registros tampoco deben salir en un guardado posterior.</summary>
    private void DescartarAuditoria()
    {
        _auditoriaPendiente.Clear();
        foreach (var entrada in ChangeTracker.Entries<RegistroAuditoria>().Where(e => e.State == EntityState.Added).ToList())
            entrada.State = EntityState.Detached;
    }

    /// <summary>RD-11: toda fecha leída de la BD vuelve marcada como UTC.</summary>
    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        base.ConfigureConventions(configurationBuilder);
        configurationBuilder.Properties<DateTime>().HaveConversion<ConvertidorFechaUtc>();
        configurationBuilder.Properties<DateTime?>().HaveConversion<ConvertidorFechaUtc>();
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(CoreDbContext).Assembly);
    }
}
