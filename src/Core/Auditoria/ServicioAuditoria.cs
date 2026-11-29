using Inventario.Core.Comun;
using Inventario.Core.Datos;
using Inventario.Core.Reportes;
using Microsoft.EntityFrameworkCore;

namespace Inventario.Core.Auditoria;

/// <summary>Un registro tal como lo ve el Administrador: con el correo de quien actuó.</summary>
public record RegistroAuditoriaVista(int Id, int UsuarioId, string Usuario, string Accion, string Entidad, int EntidadId,
    DateTime Fecha, string ValorAnterior, string ValorNuevo);

public record ConsultaAuditoria(int Total, IReadOnlyList<RegistroAuditoriaVista> Registros);

/// <summary>
/// Consulta del historial (RF-AUD-07). Solo la usa el Administrador (exigido en PoliticasAcceso). Este servicio
/// solo lee: el historial no tiene ninguna operación para editarlo ni borrarlo (RF-AUD-06).
/// </summary>
public class ServicioAuditoria
{
    /// <summary>Máximo de registros por respuesta, los más nuevos. <c>Total</c> dice cuántos cumplen los filtros.</summary>
    public const int MaximoResultados = 500;

    private readonly CoreDbContext _db;

    public ServicioAuditoria(CoreDbContext db)
    {
        _db = db;
    }

    /// <param name="usuarioId">Quién actuó; vacío para todos.</param>
    /// <param name="entidad">SolicitudPermiso, Documento o Usuario; vacío para todas.</param>
    /// <param name="rango">Fechas inclusivas en hora de República Dominicana, como en los reportes.</param>
    public async Task<ConsultaAuditoria> ConsultarAsync(string? usuarioId, string? entidad, RangoFechas rango)
    {
        var usuario = LeerUsuario(usuarioId);
        var tipo = LeerEntidad(entidad);
        var desde = rango.DesdeUtc;
        var hasta = rango.HastaUtcExclusivo;

        var consulta = _db.RegistrosAuditoria.AsNoTracking()
            .Where(r => usuario == null || r.UsuarioId == usuario)
            .Where(r => tipo == null || r.Entidad == tipo)
            .Where(r => desde == null || r.Fecha >= desde)
            .Where(r => hasta == null || r.Fecha < hasta);

        var total = await consulta.CountAsync();
        var registros = await (
                from r in consulta
                join u in _db.Usuarios on r.UsuarioId equals u.Id
                orderby r.Fecha descending, r.Id descending
                select new RegistroAuditoriaVista(r.Id, r.UsuarioId, u.Correo, r.Accion, r.Entidad, r.EntidadId,
                    r.Fecha, r.ValorAnterior, r.ValorNuevo))
            .Take(MaximoResultados)
            .ToListAsync();

        return new ConsultaAuditoria(total, registros);
    }

    private static int? LeerUsuario(string? valor)
    {
        if (string.IsNullOrWhiteSpace(valor))
            return null;
        if (int.TryParse(valor.Trim(), out var id) && id > 0)
            return id;
        throw ExcepcionControlada.Solicitud("El filtro «usuarioId» debe ser un número mayor que cero, por ejemplo 1.");
    }

    private static string? LeerEntidad(string? valor)
    {
        if (string.IsNullOrWhiteSpace(valor))
            return null;
        return EntidadesAuditadas.Todas.FirstOrDefault(e => e.Equals(valor.Trim(), StringComparison.OrdinalIgnoreCase))
               ?? throw ExcepcionControlada.Solicitud(
                   $"El filtro «entidad» debe ser {string.Join(", ", EntidadesAuditadas.Todas)}.");
    }
}
