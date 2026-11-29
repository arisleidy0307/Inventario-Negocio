namespace Inventario.Core.Auditoria;

/// <summary>
/// Un registro del historial de auditoría (Pieza 6, RF-AUD-01): quién actuó, qué hizo, sobre qué dato, cuándo y
/// cómo estaba ese dato antes y después. Todos sus campos son obligatorios y no cambian después de crearlo: no
/// tiene métodos para modificarlo (RF-AUD-06).
/// </summary>
public class RegistroAuditoria
{
    public const int LongitudMaximaAccion = 60;
    public const int LongitudMaximaEntidad = 40;

    public int Id { get; private set; }

    /// <summary>Quién hizo el cambio.</summary>
    public int UsuarioId { get; private set; }

    public string Accion { get; private set; } = string.Empty;
    public string Entidad { get; private set; } = string.Empty;
    public int EntidadId { get; private set; }

    /// <summary>En UTC, con IReloj, como el resto del sistema (RD-11).</summary>
    public DateTime Fecha { get; private set; }

    /// <summary>Objeto JSON con los campos que cambiaron, antes del cambio.</summary>
    public string ValorAnterior { get; private set; } = string.Empty;

    /// <summary>Objeto JSON con los mismos campos, después del cambio.</summary>
    public string ValorNuevo { get; private set; } = string.Empty;

    private RegistroAuditoria() { } // EF Core

    public RegistroAuditoria(int usuarioId, string accion, string entidad, int entidadId, DateTime fecha,
        string valorAnterior, string valorNuevo)
    {
        if (usuarioId <= 0) throw new ArgumentOutOfRangeException(nameof(usuarioId));
        if (entidadId <= 0) throw new ArgumentOutOfRangeException(nameof(entidadId));
        if (string.IsNullOrWhiteSpace(accion)) throw new ArgumentException("Falta la acción.", nameof(accion));
        if (string.IsNullOrWhiteSpace(entidad)) throw new ArgumentException("Falta la entidad.", nameof(entidad));
        if (string.IsNullOrWhiteSpace(valorAnterior)) throw new ArgumentException("Falta el valor anterior.", nameof(valorAnterior));
        if (string.IsNullOrWhiteSpace(valorNuevo)) throw new ArgumentException("Falta el valor nuevo.", nameof(valorNuevo));

        UsuarioId = usuarioId;
        Accion = accion;
        Entidad = entidad;
        EntidadId = entidadId;
        Fecha = fecha;
        ValorAnterior = valorAnterior;
        ValorNuevo = valorNuevo;
    }
}

/// <summary>Tipos de dato que se auditan. Son los valores válidos del filtro «entidad».</summary>
public static class EntidadesAuditadas
{
    public const string SolicitudPermiso = "SolicitudPermiso";
    public const string Documento = "Documento";
    public const string Usuario = "Usuario";

    public static IReadOnlyList<string> Todas { get; } = new[] { SolicitudPermiso, Documento, Usuario };
}

/// <summary>Acciones que se auditan (RF-AUD-02 a 05).</summary>
public static class AccionesAuditoria
{
    public const string AprobarSolicitud = "SolicitudPermiso.Aprobar";
    public const string RechazarSolicitud = "SolicitudPermiso.Rechazar";
    public const string SubirDocumento = "Documento.Subir";
    public const string EliminarDocumento = "Documento.Eliminar";
    public const string CambiarRol = "Usuario.CambiarRol";
    public const string Desactivar = "Usuario.Desactivar";
    public const string Reactivar = "Usuario.Reactivar";
    public const string RestablecerContrasena = "Usuario.RestablecerContrasena";
    public const string ForzarRestablecimiento = "Usuario.ForzarRestablecimiento";
    public const string CambiarContrasena = "Usuario.CambiarContrasena";
}

/// <summary>Quién inició un cambio de contraseña (RF-AUD-05). Va en el valor nuevo del registro.</summary>
public static class IniciadoPor
{
    public const string PropioUsuario = "PropioUsuario";
    public const string Administrador = "Administrador";
}
